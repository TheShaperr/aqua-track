import { getAuth } from "firebase/auth";

const TIMEOUT_MS = 15_000;

/** The server has answered, but not with a success */
class RequestError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with status ${status}`);
  }
}

/**
 * Sends a request with the login of the user and returns the answer.
 * Everything but a success is thrown.
 *
 * @param {*} userId - ID of the user the request is meant for
 * @param {*} method - HTTP method
 * @param {*} url - address of the request
 * @param {*} body - data to be sent as JSON
 */
const sendAsUser = async <T>(
  userId: string,
  method: "GET" | "POST" | "DELETE",
  url: string,
  body?: object
): Promise<T> => {
  const auth = getAuth();
  // Right after the start, Firebase is still loading the login
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user?.uid !== userId) throw new Error("The user is not signed in");

  const idToken = await user.getIdToken();
  const abort = new AbortController();
  const timeoutId = setTimeout(() => abort.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${idToken}`,
        ...(body && { "Content-Type": "application/json" }),
      },
      ...(body && { body: JSON.stringify(body) }),
      signal: abort.signal,
    });
    if (!response.ok) throw new RequestError(response.status);

    const answer = response.status === 204 ? null : await response.json();
    return answer;
  } finally {
    clearTimeout(timeoutId);
  }
};

export { sendAsUser, RequestError };
