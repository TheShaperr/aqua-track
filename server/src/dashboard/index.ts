import { type JWTVerifyGetKey } from "jose";

import { isAdmin } from "./access";
import { renderPage } from "./render";
import { loadStats, parseRange } from "./stats";

export interface DashboardEnv {
  DB: D1Database;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  ADMIN_EMAIL?: string;
}

const HEADERS = {
  "Cache-Control": "no-store",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

const answer = (text: string, status: number) =>
  new Response(text, { status, headers: HEADERS });

/** Only reads: there is one page, and nothing on it can change the data */
export const handleDashboard = async (
  request: Request,
  env: DashboardEnv,
  now: number,
  keys?: JWTVerifyGetKey
): Promise<Response> => {
  try {
    const config = {
      teamDomain: env.ACCESS_TEAM_DOMAIN,
      audience: env.ACCESS_AUD,
      email: env.ADMIN_EMAIL,
    };
    if (!(await isAdmin(request, config, keys))) return answer("Forbidden", 403);

    const { pathname, searchParams } = new URL(request.url);
    if (request.method !== "GET" || pathname !== "/") return answer("Not found", 404);

    const range = parseRange(searchParams.get("range"));
    const stats = await loadStats(env.DB, now, range);
    return new Response(renderPage(stats, range), {
      headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Unknown error");
    return answer("The numbers could not be loaded, try again later", 500);
  }
};

export default {
  fetch: (request, env) => handleDashboard(request, env, Date.now()),
} satisfies ExportedHandler<DashboardEnv>;
