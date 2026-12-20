// Error with the extra details the UI needs: an HTTP status from the partner
// API, a machine-readable code (e.g. "rate-limited") or per-field messages.
export class AppError extends Error {
  code?: string;
  status?: number;
  fields?: Record<string, string>;

  constructor(
    message: string,
    details: {
      code?: string;
      status?: number;
      fields?: Record<string, string>;
    } = {},
  ) {
    super(message);
    this.name = "AppError";
    this.code = details.code;
    this.status = details.status;
    this.fields = details.fields;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
