import { describe, expect, it } from "vitest";

import { assertSafeMonitorUrl } from "./urlSafety.js";

describe("assertSafeMonitorUrl", () => {
  it("allows normal HTTPS URLs", async () => {
    await expect(
      assertSafeMonitorUrl("https://example.com"),
    ).resolves.toBeUndefined();
  });

  it("allows normal HTTP URLs", async () => {
    await expect(
      assertSafeMonitorUrl("http://example.com"),
    ).resolves.toBeUndefined();
  });

  it("rejects unsupported protocols", async () => {
    await expect(
      assertSafeMonitorUrl("ftp://example.com"),
    ).rejects.toThrow("Only HTTP and HTTPS URLs are allowed");
  });

  it("rejects localhost", async () => {
    await expect(
      assertSafeMonitorUrl("http://localhost:3000"),
    ).rejects.toThrow("Localhost URLs are not allowed");
  });

  it("rejects IPv4 loopback addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://127.0.0.1"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects private 10.0.0.0/8 addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://10.0.0.5"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects private 172.16.0.0/12 addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://172.16.0.1"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects private 192.168.0.0/16 addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://192.168.1.10"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects cloud metadata and link-local IPv4 addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://169.254.169.254"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects IPv6 loopback", async () => {
    await expect(
      assertSafeMonitorUrl("http://[::1]"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects IPv6 unique local addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://[fd00::1]"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects IPv6 link-local addresses", async () => {
    await expect(
      assertSafeMonitorUrl("http://[fe80::1]"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });

  it("rejects IPv4-mapped IPv6 loopback", async () => {
    await expect(
      assertSafeMonitorUrl("http://[::ffff:127.0.0.1]"),
    ).rejects.toThrow("Private or local IP addresses are not allowed");
  });
});