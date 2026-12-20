import { AppError } from "./errors.ts";

// The Go API uses structured errors and some generated routes return bare
// payloads. Keep one normalization boundary for the panel and connection test.
export async function readApiResponse<T>(
  response: Response,
): Promise<{ data: T }> {
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new AppError(
      `API zwróciło HTTP ${response.status} bez odpowiedzi JSON.`,
      {
        status: response.status,
      },
    );
  }
  if (!response.ok) {
    const error =
      result && typeof result === "object" && "error" in result
        ? result.error
        : undefined;
    const detail =
      error && typeof error === "object"
        ? (error as Record<string, unknown>)
        : undefined;
    const message = typeof error === "string" ? error : detail?.message;
    throw new AppError(
      typeof message === "string"
        ? message.slice(0, 300)
        : `API zwróciło błąd HTTP ${response.status}.`,
      {
        status: response.status,
        code: typeof detail?.code === "string" ? detail.code : undefined,
      },
    );
  }
  if (result == null || typeof result !== "object")
    throw new AppError("API zwróciło nieprawidłową odpowiedź.", {
      status: response.status,
    });
  return { data: ("data" in result ? result.data : result) as T };
}
