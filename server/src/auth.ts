import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

import { HttpError } from "./errors";

const FIREBASE_KEYS = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
);

/** Keeps Google's public keys in memory between requests */
const firebaseKeys = createRemoteJWKSet(FIREBASE_KEYS);

/**
 * Checks the Firebase ID token of a request and returns the ID of the user.
 * This is the only source for the user ID, it is never read from the body.
 *
 * https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
 */
export const authenticate = async (
  request: Request,
  projectId: string,
  keys: JWTVerifyGetKey = firebaseKeys
): Promise<string> => {
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HttpError(401, "missing_token");

  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      requiredClaims: ["sub", "exp", "iat", "auth_time"],
    });
    if (!payload.sub || payload.sub.length > 128)
      throw new HttpError(401, "invalid_token");
    if (Number(payload.auth_time) > Date.now() / 1000 + 60)
      throw new HttpError(401, "invalid_token");

    return payload.sub;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    // Google's keys could not be loaded, which says nothing about the token
    if (!(error instanceof errors.JOSEError) || error instanceof errors.JWKSTimeout)
      throw new HttpError(503, "keys_unavailable");

    throw new HttpError(401, "invalid_token");
  }
};
