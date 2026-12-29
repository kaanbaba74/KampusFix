import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";

// Supabase Auth'un bu projede kullanılan uçlarının bellekte çalışan taklidi. Gerçek e-posta göndermez.
// Gerçek servisin davranışını kanıtlamaz; uygulama kodunun yanıtlara tepkisini sınar.
type User = { id: string; email: string; password: string; confirmed: boolean };
type Session = { userId: string; id: string };
type Mail = { kind: "signup" | "recovery"; email: string; link: string };

export type FakeRequest = {
  id: string;
  title: string;
  description: string;
  location: string;
  category: string;
  priority: string;
  status: string;
  submission_id: string | null;
  photo_id: string | null;
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type FakeComment = {
  id: string;
  request_id: string;
  author_id: string;
  body: string;
  submission_id: string | null;
  created_at: string;
};
/** request_id: değişen kaydın kimliği; rol değişikliğinde kişinin kimliği */
type FakeChange = { request_id: string; actor_id: string | null; action: string; from: string | null; to: string | null; created_at: string };

export type FakeNotification = {
  id: string;
  recipient_id: string;
  kind: "request_status_changed" | "request_assigned";
  request_id: string;
  new_status: string | null;
  is_read: boolean;
  created_at: string;
};

export const fakeSecretKey = "sb_secret_test";

const pick = (row: object, columns: string | null) =>
  Object.fromEntries(Object.entries(row).filter(([name]) => columns?.split(",").includes(name)));

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const kid = "test";
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);
  const content = Buffer.concat(chunks);
  const isJson = !request.headers["content-type"]?.startsWith("image/") && content.length > 0;
  return { content, body: isJson ? JSON.parse(content.toString()) : {} };
}

export async function startFakeSupabase(port = 0) {
  const users = new Map<string, User>();
  const refreshTokens = new Map<string, Session>();
  const sessions = new Map<string, Session>();
  const links = new Map<string, { kind: Mail["kind"]; userId: string; challenge?: string; redirectTo: string }>();
  const codes = new Map<string, { userId: string; challenge?: string }>();
  const roles = new Map<string, string>();
  const names = new Map<string, string | null>();
  const requests: FakeRequest[] = [];
  const comments: FakeComment[] = [];
  const history: FakeChange[] = [];
  const notifications: FakeNotification[] = [];
  const photos: { id: string; owner_id: string; source_hash: string; created_at: string }[] = [];
  /** Dosya adı -> içerik */
  const files = new Map<string, Buffer>();
  const signedUrls = new Map<string, { name: string; expires: number }>();
  const state = {
    tokenLifetime: 3600,
    /** Dolu ise bir sonraki eşleşen istek bu hatayı alır. */
    failNext: null as null | { path: string; status: number; code: string },
    /** Dolu ise bu yolla başlayan istekler hiç yanıt almaz. */
    hang: null as null | string,
    /** true ise sonraki talep kaydedilir ama yanıtı kaybolur. */
    loseNextInsertReply: false,
    signedLifetimes: [] as number[],
    calls: [] as { path: string; body: Record<string, unknown> }[],
    mails: [] as Mail[],
    /** Sunucu anahtarıyla yapılan veritabanı fonksiyonu çağrıları */
    rpcCalls: [] as { path: string; body: Record<string, unknown>; apikey: unknown }[],
  };
  const byId = (id: string) => [...users.values()].find((user) => user.id === id)!;
  const isTeam = (role?: string) => role === "staff" || role === "admin";
  const publicUser = (user: User) => ({
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    app_metadata: {},
    user_metadata: {},
    created_at: "2026-01-01T00:00:00Z",
  });

  function issue(session: Session) {
    const now = Math.floor(Date.now() / 1000);
    const unsigned = `${encode({ alg: "ES256", typ: "JWT", kid })}.${encode({
      sub: session.userId,
      session_id: session.id,
      role: "authenticated",
      aud: "authenticated",
      iat: now,
      exp: now + state.tokenLifetime,
    })}`;
    const signature = sign("sha256", Buffer.from(unsigned), { key: privateKey, dsaEncoding: "ieee-p1363" });
    const refresh_token = randomUUID();
    refreshTokens.set(refresh_token, session);
    sessions.set(session.id, session);
    return {
      access_token: `${unsigned}.${signature.toString("base64url")}`,
      token_type: "bearer",
      expires_in: state.tokenLifetime,
      expires_at: now + state.tokenLifetime,
      refresh_token,
      user: publicUser(byId(session.userId)),
    };
  }
  const newSession = (userId: string) => issue({ userId, id: randomUUID() });
  const endSessions = (match: (session: Session) => boolean) => {
    for (const [token, session] of refreshTokens) if (match(session)) refreshTokens.delete(token);
    for (const [id, session] of sessions) if (match(session)) sessions.delete(id);
  };

  const server = createServer(async (request, response) => {
    const url = new URL(request.url!, `http://${request.headers.host}`);
    const path = url.pathname.replace("/auth/v1", "");
    const send = (status: number, body: unknown) => {
      response.writeHead(status, { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" });
      response.end(JSON.stringify(body));
    };
    const fail = (status: number, code: string) => send(status, { code, message: `sahte ${code}` });
    const { body, content } = await readBody(request);
    const isServer = request.headers.apikey === fakeSecretKey;
    state.calls.push({ path, body });
    if (state.hang && path.startsWith(state.hang)) return;

    if (state.failNext && path.startsWith(state.failNext.path)) {
      const { status, code } = state.failNext;
      state.failNext = null;
      return fail(status, code);
    }
    const sendMail = (kind: Mail["kind"], user: User) => {
      const token = randomUUID();
      const redirectTo = url.searchParams.get("redirect_to") ?? "";
      links.set(token, { kind, userId: user.id, challenge: body.code_challenge, redirectTo });
      state.mails.push({ kind, email: user.email, link: `${url.origin}/auth/v1/verify?token=${token}` });
    };
    const current = () => {
      try {
        const claims = JSON.parse(
          Buffer.from(request.headers.authorization!.split(".")[1], "base64url").toString(),
        );
        return sessions.get(claims.session_id);
      } catch {
        return undefined;
      }
    };

    // RLS'nin ve kolon yetkisinin taklidi: yalnızca oturum sahibinin satırı, yalnızca full_name yazılabilir.
    if (path === "/rest/v1/profiles" && url.searchParams.has("role")) {
      const role = roles.get(current()?.userId ?? "");
      const team = [...roles].filter(([, other]) => isTeam(role) && isTeam(other));
      return send(200, team.map(([id]) => ({ id, full_name: names.get(id) ?? null })));
    }
    if (path === "/rest/v1/profiles") {
      const id = current()?.userId;
      const role = id && url.searchParams.get("id") === `eq.${id}` ? roles.get(id) : undefined;
      if (request.method === "PATCH") {
        if (Object.keys(body).some((column) => column !== "full_name")) return fail(403, "42501");
        if (id && role) names.set(id, body.full_name);
      }
      const row = { id, role, full_name: names.get(id ?? "") ?? null, created_at: "2026-09-14T09:00:00Z" };
      const rows = role ? [pick(row, url.searchParams.get("select"))] : [];
      // single() dizi değil tek nesne ister; satır yoksa hata alır.
      if (!request.headers.accept?.includes("vnd.pgrst.object")) return send(200, rows);
      return rows[0] ? send(200, rows[0]) : fail(406, "PGRST116");
    }
    // RLS bilerek taklit edilmez: uygulama sahip filtresini unutursa başkasının satırı döner ve test düşer.
    if (path === "/rest/v1/requests") {
      const session = current();
      if (!session && !isServer) return fail(401, "42501");
      if (request.method === "POST" && session) {
        // Kolon yetkisinin, ekleme politikasının ve benzersiz indeksin taklidi
        const { title, description, location, category, priority, submission_id = null, photo_id = null, ...forbidden } = body;
        if (Object.keys(forbidden).length > 0 || roles.get(session.userId) !== "student") return fail(403, "42501");
        const created_by = session.userId;
        if (photo_id && photos.find((photo) => photo.id === photo_id)?.owner_id !== created_by) return fail(403, "42501");
        if (submission_id && requests.some((row) => row.created_by === created_by && row.submission_id === submission_id)) {
          return fail(409, "23505");
        }
        const time = new Date().toISOString();
        const content = { title, description, location, category, priority, submission_id, photo_id };
        requests.push({ ...content, id: randomUUID(), status: "new", assigned_to: null, created_by, created_at: time, updated_at: time });
        if (state.loseNextInsertReply) {
          state.loseNextInsertReply = false;
          return response.destroy();
        }
        response.writeHead(201);
        return response.end();
      }
      if (request.method === "PATCH" && (!session || roles.get(session.userId) === "student")) return send(200, []);
      const query = url.searchParams;
      if (query.has("assigned_to") || query.get("select")?.includes("assigned_to")) return fail(403, "42501");
      const rows = requests.filter((row) =>
        Object.entries(row).every(([column, value]) => {
          const [, operator, wanted] = /^(eq|in)\.\(?(.*?)\)?$/.exec(query.get(column) ?? "") ?? [];
          return !operator || (operator === "in" ? wanted.split(",").includes(String(value)) : wanted === value);
        }),
      );
      if (request.method === "PATCH") {
        if (Object.keys(body).some((column) => !["status", "priority", "assigned_to"].includes(column))) return fail(403, "42501");
        if (body.assigned_to && !isTeam(roles.get(body.assigned_to))) return fail(400, "23514");
        for (const row of rows) {
          const time = new Date().toISOString();
          const shown = (column: string, value: string | null) => (column === "assigned_to" && value ? (names.get(value) ?? "") : value);
          for (const column of ["status", "priority", "assigned_to"] as const) {
            if (!(column in body) || body[column] === row[column]) continue;
            const action = `request.${column === "assigned_to" ? "assignee" : column}_changed`;
            const change = { from: shown(column, row[column]), to: shown(column, body[column]), created_at: time };
            history.push({ request_id: row.id, actor_id: session!.userId, action, ...change });
            // Bildirim trigger'ının taklidi
            const recipient_id = column === "status" ? row.created_by : column === "assigned_to" ? body.assigned_to : null;
            if (!recipient_id || recipient_id === session!.userId) continue;
            notifications.push({
              id: randomUUID(),
              recipient_id,
              kind: column === "status" ? "request_status_changed" : "request_assigned",
              request_id: row.id,
              new_status: column === "status" ? body.status : null,
              is_read: false,
              created_at: time,
            });
          }
          Object.assign(row, body, { updated_at: time });
        }
        return send(200, rows.map((row) => pick(row, query.get("select"))));
      }
      const order = (query.get("order") ?? "").split(",").map((part) => part.split("."));
      rows.sort((a, b) => {
        for (const [column, direction] of order) {
          const [x, y] = [String(a[column as keyof FakeRequest]), String(b[column as keyof FakeRequest])];
          if (x !== y) return (x < y ? -1 : 1) * (direction === "desc" ? -1 : 1);
        }
        return 0;
      });
      const offset = Number(query.get("offset") ?? 0);
      const page = rows.slice(offset, offset + Number(query.get("limit") ?? 1000));
      response.setHeader("content-range", `${offset}-${offset + page.length}/${rows.length}`);
      return send(200, page.map((row) => pick(row, query.get("select"))));
    }
    // RLS bilerek taklit edilmez: uygulama alıcı süzgecini unutursa başkasının bildirimi döner ve test düşer.
    if (path === "/rest/v1/notifications") {
      if (!current()) return fail(401, "42501");
      const query = url.searchParams;
      const rows = notifications
        .filter((row) => ["id", "recipient_id", "is_read"].every((name) => {
          const wanted = query.get(name);
          return !wanted || wanted === `eq.${row[name as keyof FakeNotification]}`;
        }))
        .filter(({ created_at }) => !query.has("created_at") || created_at <= query.get("created_at")!.replace("lte.", ""));
      if (request.method === "PATCH") {
        if (Object.keys(body).some((column) => column !== "is_read")) return fail(403, "42501");
        for (const row of rows) row.is_read = body.is_read;
        return send(200, rows.map((row) => pick(row, query.get("select"))));
      }
      if (request.method === "HEAD") {
        response.writeHead(200, { "content-range": `*/${rows.length}` });
        return response.end();
      }
      if (request.method !== "GET") return fail(403, "42501");
      const offset = Number(query.get("offset") ?? 0);
      const page = [...rows]
        .reverse()
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(offset, offset + Number(query.get("limit") ?? 1000));
      return send(200, page.map((row) => ({
        ...pick(row, query.get("select")),
        request: pick(requests.find(({ id }) => id === row.request_id)!, "title"),
      })));
    }
    // Talebi görme kuralı burada da bilerek taklit edilmez: uygulama denetlemezse yorum kaydedilir ve test düşer.
    if (path === "/rest/v1/request_comments") {
      const session = current();
      if (!session) return fail(401, "42501");
      if (request.method === "POST") {
        const { request_id, body: text, submission_id = null, ...forbidden } = body;
        if (Object.keys(forbidden).length > 0) return fail(403, "42501");
        const author_id = session.userId;
        if (submission_id && comments.some((row) => row.author_id === author_id && row.submission_id === submission_id)) {
          return fail(409, "23505");
        }
        if (requests.find(({ id }) => id === request_id)?.status === "closed") return fail(409, "PT409");
        comments.push({ id: randomUUID(), request_id, author_id, body: text, submission_id, created_at: new Date().toISOString() });
        if (state.loseNextInsertReply) {
          state.loseNextInsertReply = false;
          return response.destroy();
        }
        response.writeHead(201);
        return response.end();
      }
      const select = url.searchParams.get("select");
      if (select?.includes("author_id")) return fail(403, "42501");
      const wanted = url.searchParams.get("submission_id");
      return send(200, comments.filter((row) => `eq.${row.submission_id}` === wanted).map((row) => pick(row, select)));
    }
    if (path === "/rest/v1/rpc/get_request_comments" || path === "/rest/v1/rpc/get_request_history") {
      const viewer = current()?.userId;
      if (!viewer) return fail(401, "42501");
      const role = roles.get(viewer);
      const owner = requests.find(({ id }) => id === body.for_request)?.created_by;
      const kind = (id: string | null) =>
        id === viewer ? "self" : id === owner ? "owner" : id === null && role !== "student" ? "unknown" : "team";
      const name = (id: string | null, seen: boolean) => (seen && id ? (names.get(id) ?? null) : null);
      const newestFirst = <Row extends { request_id: string; created_at: string }>(rows: Row[]) =>
        rows
          .filter(({ request_id }) => request_id === body.for_request)
          .reverse()
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(body.skip_rows, body.skip_rows + body.take_rows);
      if (path.endsWith("comments")) {
        const rows = newestFirst(comments).map(({ id, body: text, created_at, author_id }) => ({
          id,
          body: text,
          created_at,
          author_kind: kind(author_id),
          author_name: name(author_id, role === "admin" || (role === "staff" && roles.get(author_id) !== "student")),
        }));
        return send(200, rows);
      }
      const visible = history.filter(({ action }) => role === "admin" || action === "request.status_changed");
      const rows = newestFirst(visible).map(({ created_at, action, from, to, actor_id }) => ({
        changed_at: created_at,
        action,
        old_value: from,
        new_value: to,
        actor_kind: kind(actor_id),
        actor_name: name(actor_id, role === "admin"),
      }));
      return send(200, rows);
    }
    if (path === "/rest/v1/rpc/get_team_requests" || path === "/rest/v1/rpc/get_request_assignee") {
      const viewer = current()?.userId;
      if (!viewer) return fail(401, "42501");
      const role = roles.get(viewer);
      if (!isTeam(role)) return send(200, []);
      const name = (id: string | null) => (id && (role === "admin" || isTeam(roles.get(id))) ? (names.get(id) ?? null) : null);
      if (path.endsWith("assignee")) {
        const found = requests.filter(({ id }) => id === body.for_request);
        return send(200, found.map(({ assigned_to }) => ({ assignee_id: assigned_to, assignee_name: name(assigned_to) })));
      }
      const wanted = { status: body.only_status, category: body.only_category, priority: body.only_priority, assigned_to: body.only_assignee };
      const rows = requests
        .filter((row) => Object.entries(wanted).every(([column, value]) => value === null || row[column as keyof FakeRequest] === value))
        .filter((row) => !body.only_unassigned || !row.assigned_to)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(body.skip_rows, body.skip_rows + body.take_rows)
        .map((row) => ({
          ...pick(row, "id,title,location,category,priority,status,created_at,updated_at"),
          assignee_kind: row.assigned_to && (row.assigned_to === viewer ? "self" : "team"),
          assignee_name: name(row.assigned_to),
        }));
      return send(200, rows);
    }
    if (path === "/rest/v1/request_photos") {
      if (!isServer) return fail(403, "42501");
      const ids = /^(?:eq|in)\.\(?(.*?)\)?$/.exec(url.searchParams.get("id") ?? "")?.[1].split(",") ?? [];
      if (request.method === "POST") {
        const photo = { id: randomUUID(), created_at: new Date().toISOString(), ...body };
        photos.push(photo);
        return send(201, { id: photo.id });
      }
      if (request.method === "DELETE") {
        if (requests.some(({ photo_id }) => photo_id && ids.includes(photo_id))) return fail(409, "23503");
        photos.splice(0, photos.length, ...photos.filter(({ id }) => !ids.includes(id)));
        response.writeHead(204);
        return response.end();
      }
      return send(200, photos.filter(({ id }) => ids.includes(id)).map((row) => pick(row, url.searchParams.get("select"))));
    }
    // Storage: yalnızca sunucu yazar, talebi görebilen imzalı adres alır.
    const signing = /^\/storage\/v1\/object\/sign\/request-photos\/(.+)$/.exec(path)?.[1];
    if (signing && request.method === "GET") {
      const signed = signedUrls.get(url.searchParams.get("token") ?? "");
      if (signed?.name !== signing || signed.expires < Date.now()) return fail(400, "InvalidJWT");
      response.writeHead(200, { "content-type": "image/webp", "cache-control": "max-age=60" });
      return response.end(files.get(signing));
    }
    if (signing) {
      const session = current();
      const owner = requests.find(({ photo_id }) => `${photo_id}.webp` === signing)?.created_by;
      const allowed = session && owner && (owner === session.userId || roles.get(session.userId) !== "student");
      if (!allowed || !files.has(signing)) return fail(400, "NoSuchKey");
      const token = randomUUID();
      state.signedLifetimes.push(body.expiresIn);
      signedUrls.set(token, { name: signing, expires: Date.now() + body.expiresIn * 1000 });
      return send(200, { signedURL: `/object/sign/request-photos/${signing}?token=${token}` });
    }
    if (path.startsWith("/storage/v1/object/request-photos")) {
      if (!isServer) return fail(403, "AccessDenied");
      if (request.method === "DELETE") {
        for (const name of body.prefixes) files.delete(name);
        return send(200, []);
      }
      const name = path.split("/").at(-1)!;
      files.set(name, content);
      return send(200, { Id: randomUUID(), Key: `request-photos/${name}` });
    }
    if (path === "/rest/v1/rpc/stale_request_photos") {
      if (!isServer) return fail(403, "42501");
      const limit = new Date(Date.now() - 3_600_000).toISOString();
      const linked = requests.map(({ photo_id }) => photo_id);
      return send(200, photos.filter(({ id, created_at }) => created_at < limit && !linked.includes(id)).map(({ id }) => id));
    }
    if (path === "/rest/v1/rpc/release_expired_photos") {
      if (!isServer) return fail(403, "42501");
      const limit = new Date(Date.now() - 90 * 86_400_000).toISOString();
      const closedAt = (id: string) =>
        history.filter((change) => change.request_id === id && change.action === "request.status_changed").map(({ created_at }) => created_at).sort().at(-1);
      const expired = requests.filter((row) => row.photo_id && row.status === "closed" && (closedAt(row.id) ?? limit) < limit);
      for (const row of expired) row.photo_id = null;
      return send(200, expired.length);
    }
    if (path === "/rest/v1/rpc/get_users") {
      const viewer = current()?.userId;
      if (!viewer) return fail(401, "42501");
      if (roles.get(viewer) !== "admin") return send(200, []);
      const rows = [...users.values()]
        .filter(({ id }) => roles.has(id) && (!body.only_id || body.only_id === id) && (!body.only_role || body.only_role === roles.get(id)))
        .reverse()
        .slice(body.skip_rows, body.skip_rows + body.take_rows)
        .map(({ id, email, confirmed }) => ({
          id, full_name: names.get(id) ?? null, email, email_confirmed: confirmed, role: roles.get(id), created_at: "2026-09-14T09:00:00Z",
        }));
      return send(200, rows);
    }
    if (path === "/rest/v1/rpc/get_audit_log") {
      const viewer = current()?.userId;
      if (!viewer) return fail(401, "42501");
      if (roles.get(viewer) !== "admin") return send(200, []);
      const day = (time: string) => new Date(Date.parse(time) + 3 * 3_600_000).toISOString().slice(0, 10);
      const rows = history
        .map((change, id) => ({ ...change, id }))
        .filter(({ action }) => !body.only_action || action === body.only_action)
        .filter(({ actor_id }) => !body.only_actor || actor_id === body.only_actor)
        .filter(({ created_at }) => (!body.from_day || day(created_at) >= body.from_day) && (!body.to_day || day(created_at) <= body.to_day))
        .reverse()
        .slice(body.skip_rows, body.skip_rows + body.take_rows)
        .map(({ id, created_at, action, request_id, from, to, actor_id }) => {
          const found = requests.find((row) => row.id === request_id);
          return {
            id, created_at, action, record_id: request_id, target_name: found?.title ?? names.get(request_id) ?? null,
            target_exists: Boolean(found) || roles.has(request_id), old_value: from, new_value: to,
            actor_id, actor_name: (actor_id && names.get(actor_id)) ?? null,
          };
        });
      return send(200, rows);
    }
    if (path === "/rest/v1/rpc/change_user_role") {
      state.rpcCalls.push({ path, body, apikey: request.headers.apikey });
      if (!isServer) return fail(403, "42501");
      const { actor_id, target_id, expected_role, new_role } = body;
      if (roles.get(actor_id) !== "admin") return fail(403, "42501");
      if (actor_id === target_id) return fail(400, "23514");
      if (!roles.has(target_id)) return fail(400, "P0002");
      if (roles.get(target_id) !== expected_role) return fail(409, "PT409");
      if (new_role !== "student" && !byId(target_id).confirmed) return fail(412, "PT412");
      if (new_role !== expected_role) {
        const change = { request_id: target_id, actor_id, action: "profile.role_changed", from: expected_role, to: new_role };
        history.push({ ...change, created_at: new Date().toISOString() });
      }
      roles.set(target_id, new_role);
      response.writeHead(204);
      return response.end();
    }
    if (path.startsWith("/rest/v1/rpc/")) {
      state.rpcCalls.push({ path, body, apikey: request.headers.apikey });
      response.writeHead(204);
      return response.end();
    }
    if (path === "/.well-known/jwks.json") {
      return send(200, { keys: [{ ...publicKey.export({ format: "jwk" }), kid, alg: "ES256", use: "sig" }] });
    }
    if (path === "/signup") {
      const existing = users.get(body.email);
      // Gerçek servis de onaylı hesap için hata yerine uydurma bir kullanıcı döndürür.
      if (existing?.confirmed) return send(200, { ...publicUser(existing), id: randomUUID(), identities: [] });
      const user = existing ?? { id: randomUUID(), email: body.email, password: body.password, confirmed: false };
      users.set(user.email, user);
      sendMail("signup", user);
      return send(200, publicUser(user));
    }
    if (path === "/recover") {
      const user = users.get(body.email);
      if (user) sendMail("recovery", user);
      return send(200, {});
    }
    if (path === "/verify") {
      const token = url.searchParams.get("token") ?? "";
      const link = links.get(token);
      links.delete(token);
      const target = new URL(link?.redirectTo || url.searchParams.get("redirect_to") || "http://localhost:3000");
      if (link) {
        const code = randomUUID();
        codes.set(code, { userId: link.userId, challenge: link.challenge });
        byId(link.userId).confirmed = true;
        target.searchParams.set("code", code);
      } else {
        target.searchParams.set("error", "access_denied");
        target.searchParams.set("error_code", "otp_expired");
      }
      response.writeHead(303, { location: target.toString() });
      return response.end();
    }
    if (path === "/token") {
      const grant = url.searchParams.get("grant_type");
      if (grant === "password") {
        const user = users.get(body.email);
        if (!user || user.password !== body.password) return fail(400, "invalid_credentials");
        if (!user.confirmed) return fail(400, "email_not_confirmed");
        return send(200, newSession(user.id));
      }
      if (grant === "refresh_token") {
        const session = refreshTokens.get(body.refresh_token);
        if (!session) return fail(400, "refresh_token_not_found");
        refreshTokens.delete(body.refresh_token);
        return send(200, issue(session));
      }
      const code = codes.get(body.auth_code);
      if (!code) return fail(404, "flow_state_not_found");
      const hash = createHash("sha256").update(String(body.code_verifier)).digest("base64url");
      if (hash !== code.challenge) return fail(400, "bad_code_verifier");
      codes.delete(body.auth_code);
      return send(200, newSession(code.userId));
    }
    if (path === "/user") {
      const session = current();
      if (!session) return fail(403, "session_not_found");
      const user = byId(session.userId);
      if (request.method === "PUT") {
        if (body.password === user.password) return fail(422, "same_password");
        user.password = body.password;
      }
      return send(200, publicUser(user));
    }
    if (path === "/logout") {
      const session = current();
      if (!session) return fail(403, "session_not_found");
      const scope = url.searchParams.get("scope");
      endSessions((other) => (scope === "local" ? other.id === session.id : other.userId === session.userId));
      response.writeHead(204);
      return response.end();
    }
    return fail(404, "not_found");
  });

  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    state,
    users,
    sessions,
    /** Kullanıcı kimliği -> profiles.role */
    roles,
    /** Kullanıcı kimliği -> profiles.full_name */
    names,
    requests,
    comments,
    history,
    notifications,
    photos,
    files,
    /** n arttıkça talep yenileşir. */
    addRequest(created_by: string, n: number, fields: Partial<FakeRequest> = {}) {
      const time = new Date(Date.UTC(2026, 9, 1) + n * 3_600_000).toISOString();
      const row = {
        id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
        title: `Talep ${n}`,
        description: "Koridordaki lamba iki gündür yanmıyor.",
        location: "A Blok 2. kat",
        category: "electrical",
        priority: "normal",
        status: "new",
        submission_id: null,
        photo_id: null,
        assigned_to: null,
        created_by,
        created_at: time,
        updated_at: time,
        ...fields,
      };
      requests.push(row);
      return row;
    },
    addUser(email: string, password: string, confirmed = true) {
      const user = { id: randomUUID(), email, password, confirmed };
      users.set(email, user);
      return user;
    },
    endAllSessions: () => endSessions(() => true),
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}

export type FakeSupabase = Awaited<ReturnType<typeof startFakeSupabase>>;
