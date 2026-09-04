import http from "node:http";

import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("./urlSafety.js", () => ({
  assertSafeMonitorUrl: vi.fn(async () => undefined),
}));

const { executeHttpCheck } = await import("./httpCheck.js");

let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url === "/ok") {
      res.statusCode = 200;
      res.end("ok");
      return;
    }

    if (req.url === "/error") {
      res.statusCode = 500;
      res.end("error");
      return;
    }

    if (req.url === "/slow") {
      setTimeout(() => {
        res.statusCode = 200;
        res.end("slow");
      }, 200);
      return;
    }

    if (req.url === "/large-content-length") {
      res.statusCode = 200;
      res.setHeader("Content-Length", "2000000");
      res.end("too large");
      return;
    }

    if (req.url === "/large-stream") {
      res.statusCode = 200;

      const chunk = Buffer.alloc(250_000, "a");

      res.write(chunk);
      res.write(chunk);
      res.write(chunk);
      res.write(chunk);
      res.write(chunk);

      res.end();
      return;
    }

    res.statusCode = 404;
    res.end("not found");
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Could not determine test server address");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

describe("executeHttpCheck", () => {
  it("returns success when the status matches", async () => {
    const result = await executeHttpCheck({
      url: `${baseUrl}/ok`,
      method: "GET",
      timeoutMs: 1000,
      expectedStatus: 200,
    });

    expect(result.success).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.responseTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.errorType).toBeNull();
    expect(result.errorMessage).toBeNull();
  });

  it("returns STATUS_MISMATCH when the status does not match", async () => {
    const result = await executeHttpCheck({
      url: `${baseUrl}/error`,
      method: "GET",
      timeoutMs: 1000,
      expectedStatus: 200,
    });

    expect(result.success).toBe(false);
    expect(result.statusCode).toBe(500);
    expect(result.errorType).toBe("STATUS_MISMATCH");
  });

  it("returns TIMEOUT when the request takes too long", async () => {
    const result = await executeHttpCheck({
      url: `${baseUrl}/slow`,
      method: "GET",
      timeoutMs: 50,
      expectedStatus: 200,
    });

    expect(result.success).toBe(false);
    expect(result.statusCode).toBeNull();
    expect(result.errorType).toBe("TIMEOUT");
  });

  it("returns CONNECTION_ERROR when no server is listening", async () => {
    const result = await executeHttpCheck({
      url: "http://127.0.0.1:65534",
      method: "GET",
      timeoutMs: 1000,
      expectedStatus: 200,
    });

    expect(result.success).toBe(false);
    expect(result.statusCode).toBeNull();
    expect(result.errorType).toBe("CONNECTION_ERROR");
  });

  it("returns DNS_ERROR when the hostname cannot be resolved", async () => {
    const result = await executeHttpCheck({
      url: "http://pulseops-this-domain-should-not-exist.invalid",
      method: "GET",
      timeoutMs: 2000,
      expectedStatus: 200,
    });

    expect(result.success).toBe(false);
    expect(result.statusCode).toBeNull();
    expect(result.errorType).toBe("DNS_ERROR");
  });

  it("returns RESPONSE_TOO_LARGE when Content-Length exceeds the limit", async () => {
    const result = await executeHttpCheck({
      url: `${baseUrl}/large-content-length`,
      method: "GET",
      timeoutMs: 1000,
      expectedStatus: 200,
    });

    expect(result.success).toBe(false);
    expect(result.statusCode).toBeNull();
    expect(result.errorType).toBe("RESPONSE_TOO_LARGE");
  });

  it("returns RESPONSE_TOO_LARGE when a streamed response exceeds the limit", async () => {
    const result = await executeHttpCheck({
      url: `${baseUrl}/large-stream`,
      method: "GET",
      timeoutMs: 1000,
      expectedStatus: 200,
    });

    expect(result.success).toBe(false);
    expect(result.statusCode).toBeNull();
    expect(result.errorType).toBe("RESPONSE_TOO_LARGE");
  });
});