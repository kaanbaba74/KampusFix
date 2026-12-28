import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

// Upstash REST API'sinin /multi-exec ucunun bellekte çalışan taklidi; yalnızca INCR ve EXPIRE bilir.
export async function startFakeUpstash(token: string, port = 0) {
  const counters = new Map<string, number>();
  const state = { mode: "ok" as "ok" | "error" | "hang" | "garbage", expiries: [] as number[], requests: 0 };
  const server = createServer(async (request, response) => {
    let text = "";
    for await (const chunk of request) text += chunk;
    state.requests++;
    const send = (status: number, body: unknown) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    };
    if (state.mode === "hang") return;
    if (state.mode === "error") return send(500, { error: "ERR sahte hata" });
    if (state.mode === "garbage") return send(200, [{ error: "ERR sahte hata" }]);
    if (request.url !== "/multi-exec" || request.method !== "POST") return send(404, { error: "ERR yok" });
    if (request.headers.authorization !== `Bearer ${token}`) return send(401, { error: "WRONGPASS" });
    const commands: [string, string, number?][] = JSON.parse(text);
    send(
      200,
      commands.map(([command, key, seconds]) => {
        if (command === "EXPIRE") {
          state.expiries.push(seconds!);
          return { result: 1 };
        }
        counters.set(key, (counters.get(key) ?? 0) + 1);
        return { result: counters.get(key) };
      }),
    );
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    counters,
    state,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}
