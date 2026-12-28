import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface AccessConfig {
  /** "<team>.cloudflareaccess.com" */
  teamDomain: string | undefined;
  /** Audience (AUD) tag of the Access application */
  audience: string | undefined;
  /** The only address that is let in */
  email: string | undefined;
}

/** Keeps the public keys in memory between requests */
let accessKeys: JWTVerifyGetKey | undefined;

const getAccessKeys = (teamDomain: string) =>
  (accessKeys ??= createRemoteJWKSet(
    new URL(`https://${teamDomain}/cdn-cgi/access/certs`)
  ));

/**
 * Cloudflare Access stands in front of the page and signs every request it lets
 * through. The signature is checked here again, so that nobody gets in if Access
 * is ever switched off by mistake. A missing setting locks the page.
 *
 * https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
 */
export const isAdmin = async (
  request: Request,
  { teamDomain, audience, email }: AccessConfig,
  keys?: JWTVerifyGetKey
): Promise<boolean> => {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!teamDomain || !audience || !email || !token) return false;

  try {
    const { payload } = await jwtVerify(token, keys ?? getAccessKeys(teamDomain), {
      algorithms: ["RS256"],
      issuer: `https://${teamDomain}`,
      audience,
      requiredClaims: ["exp", "email"],
    });
    return (
      typeof payload.email === "string" &&
      payload.email.toLowerCase() === email.toLowerCase()
    );
  } catch (error) {
    // Keys that could not be loaded say nothing about the token
    if (!(error instanceof errors.JOSEError) || error instanceof errors.JWKSTimeout)
      throw error;
    return false;
  }
};
