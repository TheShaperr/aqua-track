const REVOKE_URL =
  "https://identitytoolkit.googleapis.com/v2/accounts:revokeToken";
/** Apple issues the code to the app, not to the services ID stored in Firebase */
const BUNDLE_ID = "com.priimetime.aquatrack";
const TIMEOUT_MS = 10_000;

/**
 * Withdraws the access the user granted with "Sign in with Apple".
 * Apple requires this when an account is deleted.
 *
 * The JS SDK of Firebase can only revoke access tokens, but the app receives an
 * authorization code. This is the request the iOS SDK sends for it.
 *
 * @param {*} idToken - Firebase ID token of the signed in user
 * @param {*} authorizationCode - code of a new Apple login, valid once and for five minutes
 */
const revokeAppleToken = async (idToken: string, authorizationCode: string) => {
  const abort = new AbortController();
  const timeoutId = setTimeout(() => abort.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(
      `${REVOKE_URL}?key=${process.env.EXPO_PUBLIC_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Ios-Bundle-Identifier": BUNDLE_ID,
        },
        body: JSON.stringify({
          providerId: "apple.com",
          tokenType: "CODE",
          token: authorizationCode,
          idToken,
        }),
        signal: abort.signal,
      }
    );

    if (!response.ok) {
      const { error } = await response.json();
      throw new Error(error?.message ?? `Status ${response.status}`);
    }
  } finally {
    clearTimeout(timeoutId);
  }
};

export { revokeAppleToken };
