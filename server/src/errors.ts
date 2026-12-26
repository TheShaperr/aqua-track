/** Ends the request with this status, the code is meant for the app */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(code);
  }
}
