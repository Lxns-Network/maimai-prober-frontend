export class APIError extends Error {
  code?: number;
  status?: number;

  constructor(message: string, options?: { code?: number; status?: number }) {
    super(message);
    this.name = "APIError";
    this.code = options?.code;
    this.status = options?.status;
  }
}

export function getQueryErrorMessage(error: unknown): string {
  if (!(error instanceof APIError)) return "请检查网络连接后重试";
  if (error.message === "internal server error") return "服务器繁忙，请稍后重试";
  return error.message || "请稍后重试";
}

export function isMissingScore(error: unknown): boolean {
  return (
    error instanceof APIError &&
    error.status === 404 &&
    (error.message === "score not found" ||
      error.message === "player not found" ||
      error.message === "score not uploaded")
  );
}
