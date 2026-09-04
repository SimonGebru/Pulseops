import { assertSafeMonitorUrl } from "./urlSafety.js";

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

const MAX_REDIRECTS = 5;
const MAX_RESPONSE_BYTES = 1_000_000;

export async function executeHttpCheck(
  input: HttpCheckInput,
): Promise<HttpCheckResult> {
  const startedAt = performance.now();

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, input.timeoutMs);

  try {
    const response = await fetchWithSafeRedirects({
      url: input.url,
      method: input.method,
      signal: controller.signal,
    });

    await assertResponseSizeIsSafe(response);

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

    if (isUnsafeUrlError(error)) {
      return {
        success: false,
        statusCode: null,
        responseTimeMs,
        errorType: "UNSAFE_URL",
        errorMessage: error.message,
      };
    }

    if (isRedirectError(error)) {
      return {
        success: false,
        statusCode: null,
        responseTimeMs,
        errorType: "REDIRECT_ERROR",
        errorMessage: error.message,
      };
    }

    if (isResponseTooLargeError(error)) {
      return {
        success: false,
        statusCode: null,
        responseTimeMs,
        errorType: "RESPONSE_TOO_LARGE",
        errorMessage: error.message,
      };
    }

    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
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

type FetchWithSafeRedirectsInput = {
  url: string;
  method: string;
  signal: AbortSignal;
};

async function fetchWithSafeRedirects({
  url,
  method,
  signal,
}: FetchWithSafeRedirectsInput): Promise<Response> {
  let currentUrl = url;

  for (
    let redirectCount = 0;
    redirectCount <= MAX_REDIRECTS;
    redirectCount++
  ) {
    try {
      await assertSafeMonitorUrl(currentUrl);
    } catch (error) {
      throw createUnsafeUrlError(error);
    }

    const response = await fetch(currentUrl, {
      method,
      signal,
      redirect: "manual",
    });

    if (!isRedirectStatus(response.status)) {
      return response;
    }

    if (redirectCount === MAX_REDIRECTS) {
      throw createRedirectError("Too many redirects");
    }

    const location = response.headers.get("location");

    if (!location) {
      throw createRedirectError(
        "Redirect response is missing a Location header",
      );
    }

    let nextUrl: URL;

    try {
      nextUrl = new URL(location, currentUrl);
    } catch {
      throw createRedirectError(
        "Redirect Location contains an invalid URL",
      );
    }

    currentUrl = nextUrl.toString();
  }

  throw createRedirectError("Too many redirects");
}

async function assertResponseSizeIsSafe(
  response: Response,
): Promise<void> {
  const contentLengthHeader =
    response.headers.get("content-length");

  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_RESPONSE_BYTES
    ) {
      throw createResponseTooLargeError(
        `Response exceeds maximum size of ${MAX_RESPONSE_BYTES} bytes`,
      );
    }
  }

  if (!response.body) {
    return;
  }

  const reader = response.body.getReader();

  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > MAX_RESPONSE_BYTES) {
        throw createResponseTooLargeError(
          `Response exceeds maximum size of ${MAX_RESPONSE_BYTES} bytes`,
        );
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function isRedirectStatus(status: number): boolean {
  return (
    status === 301 ||
    status === 302 ||
    status === 303 ||
    status === 307 ||
    status === 308
  );
}

function createUnsafeUrlError(error: unknown): Error {
  const unsafeUrlError = new Error(
    error instanceof Error
      ? error.message
      : "URL is not allowed",
  );

  unsafeUrlError.name = "UnsafeUrlError";

  return unsafeUrlError;
}

function isUnsafeUrlError(error: unknown): error is Error {
  return (
    error instanceof Error &&
    error.name === "UnsafeUrlError"
  );
}

function createRedirectError(message: string): Error {
  const redirectError = new Error(message);

  redirectError.name = "RedirectError";

  return redirectError;
}

function isRedirectError(error: unknown): error is Error {
  return (
    error instanceof Error &&
    error.name === "RedirectError"
  );
}

function createResponseTooLargeError(
  message: string,
): Error {
  const responseTooLargeError = new Error(message);

  responseTooLargeError.name = "ResponseTooLargeError";

  return responseTooLargeError;
}

function isResponseTooLargeError(
  error: unknown,
): error is Error {
  return (
    error instanceof Error &&
    error.name === "ResponseTooLargeError"
  );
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