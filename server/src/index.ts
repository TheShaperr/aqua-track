import { authenticate } from "./auth";
import { deleteAccount, sync } from "./data";
import { HttpError } from "./errors";
import { readSyncInput } from "./input";

const handle = async (request: Request, env: Env): Promise<Response> => {
  const route = `${request.method} ${new URL(request.url).pathname}`;

  if (route === "GET /health") return Response.json({ ok: true });
  if (route !== "POST /v1/sync" && route !== "DELETE /v1/account")
    throw new HttpError(404, "not_found");

  const uid = await authenticate(request, env.FIREBASE_PROJECT_ID);
  const { success } = await env.USER_LIMIT.limit({ key: uid });
  if (!success) throw new HttpError(429, "too_many_requests");

  if (route === "DELETE /v1/account") {
    await deleteAccount(env.DB, uid);
    return new Response(null, { status: 204 });
  }
  return Response.json(await sync(env.DB, uid, await readSyncInput(request)));
};

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      if (error instanceof HttpError)
        return Response.json({ error: error.code }, { status: error.status });

      // Only the message, the data of the user must not end up in the logs
      console.error(error instanceof Error ? error.message : "Unknown error");
      return Response.json({ error: "internal" }, { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
