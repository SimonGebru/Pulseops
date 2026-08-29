type HttpCheckInput = {
  url: string;
  method: string;
  timeoutMs: number;
  expectedStatus: number;
};

export type HttpCheckResult = {
  success: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  errorType: string | null;
  errorMessage: string | null;
};

export async function executeHttpCheck(
  input: HttpCheckInput,
): Promise<HttpCheckResult> {
  const startedAt = performance.now();

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, input.timeoutMs);

  try {
    const response = await fetch(input.url, {
      method: input.method,
      signal: controller.signal,
    });

    const responseTimeMs = Math.round(
      performance.now() - startedAt,
    );

    if (response.status !== input.expectedStatus) {
      return {
        success: false,
        statusCode: response.status,
        responseTimeMs,
        errorType: "STATUS_MISMATCH",
        errorMessage: `Expected status ${input.expectedStatus} but received ${response.status}`,
      };
    }

    return {
      success: true,
      statusCode: response.status,
      responseTimeMs,
      errorType: null,
      errorMessage: null,
    };
  } catch (error) {
    const responseTimeMs = Math.round(
      performance.now() - startedAt,
    );

    if (error instanceof Error && error.name === "AbortError") {
      return {
        success: false,
        statusCode: null,
        responseTimeMs,
        errorType: "TIMEOUT",
        errorMessage: `Request timed out after ${input.timeoutMs} ms`,
      };
    }

    const errorCode = getErrorCode(error);

    if (errorCode === "ENOTFOUND") {
      return {
        success: false,
        statusCode: null,
        responseTimeMs,
        errorType: "DNS_ERROR",
        errorMessage: getErrorMessage(error),
      };
    }

    return {
      success: false,
      statusCode: null,
      responseTimeMs,
      errorType: "CONNECTION_ERROR",
      errorMessage: getErrorMessage(error),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function getErrorCode(error: unknown): string | undefined {
  if (
    error instanceof Error &&
    "cause" in error &&
    error.cause &&
    typeof error.cause === "object" &&
    "code" in error.cause
  ) {
    const code = error.cause.code;

    if (typeof code === "string") {
      return code;
    }
  }

  return undefined;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown connection error";
}