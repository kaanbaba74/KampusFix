import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { appUrl, password } from "./app";

// Tarayıcıyı ve arayüzü atlayan istemci: saldırganın elle göndereceği istekleri sunucuya olduğu gibi yollar.
type ManifestEntry = { exportedName: string; workers: Record<string, unknown> };

function readActions() {
  const manifest = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8"));
  return new Map(Object.entries<ManifestEntry>(manifest.node).map(([id, { exportedName }]) => [exportedName, id]));
}

/** Derlemedeki bütün Server Action'ların adları */
export const actionNames = () => [...readActions().keys()].sort();

/** Derlemedeki bütün sayfa ve Route Handler adresleri, örneğin "/panel/talepler/[id]" */
export function routePaths(): string[] {
  const manifest = JSON.parse(readFileSync(".next/app-path-routes-manifest.json", "utf8"));
  return Object.values<string>(manifest).filter((path) => !path.startsWith("/_")).sort();
}

export const get = (path: string, cookie = "", headers: Record<string, string> = {}) =>
  fetch(appUrl() + path, { redirect: "manual", headers: { cookie, ...headers } });

type ActionOptions = { cookie?: string; path?: string; headers?: Record<string, string> };

/** Server Action'ı form olmadan, kimliğiyle çağırır. Sunucu bunu formdan gelen istekten ayırt etmez. */
export async function callAction(
  name: string,
  fields: Record<string, string | File>,
  { cookie = "", path = "/", headers = {} }: ActionOptions = {},
) {
  const id = readActions().get(name);
  if (!id) throw new Error(`Derlemede ${name} yok`);
  const body = new FormData();
  for (const [field, value] of Object.entries(fields)) body.append(`_1_${field}`, value);
  body.append("0", '[{},"$K1"]');
  return fetch(appUrl() + path, {
    method: "POST",
    redirect: "manual",
    body,
    headers: { cookie, origin: appUrl(), "next-action": id, accept: "text/x-component", ...headers },
  });
}

export const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((line) => line.split(";")[0])
    .filter((pair) => !pair.endsWith("="))
    .join("; ");

export async function sessionOf({ email }: { email: string }) {
  const response = await callAction("signIn", { email, password }, { path: "/giris" });
  // Yanıt panel sayfasını da taşır; okunup bitirilmezse arkada süren istekler sonraki adıma karışır.
  await response.text();
  const cookie = cookiesOf(response);
  if (!cookie) throw new Error("Giriş yapılamadı");
  return cookie;
}

/** fetch, Host başlığını değiştirmeye izin vermez. */
export function getWithHost(path: string, headers: Record<string, string>) {
  return new Promise<{ status: number; headers: Record<string, string | string[] | undefined> }>((resolve, reject) => {
    const { hostname, port } = new URL(appUrl());
    httpRequest({ hostname, port, path, headers }, (response) => {
      response.resume();
      resolve({ status: response.statusCode!, headers: response.headers });
    })
      .on("error", reject)
      .end();
  });
}
