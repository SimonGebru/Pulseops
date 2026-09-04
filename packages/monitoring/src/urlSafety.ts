import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
]);

export async function assertSafeMonitorUrl(
  rawUrl: string,
): Promise<void> {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  const hostname = normalizeHostname(url.hostname);

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new Error("Localhost URLs are not allowed");
  }

  if (isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new Error("Private or local IP addresses are not allowed");
    }

    return;
  }

  const addresses = await lookup(hostname, {
    all: true,
    verbatim: true,
  });

  if (addresses.length === 0) {
    throw new Error("Hostname could not be resolved");
  }

  for (const address of addresses) {
    if (isBlockedIp(address.address)) {
      throw new Error(
        "Hostname resolves to a private or local IP address",
      );
    }
  }
}

function normalizeHostname(hostname: string) {
  return hostname
    .replace(/^\[/, "")
    .replace(/\]$/, "")
    .toLowerCase();
}

function isBlockedIp(address: string): boolean {
  if (isBlockedIpv4(address)) {
    return true;
  }

  if (isBlockedIpv6(address)) {
    return true;
  }

  return false;
}

function isBlockedIpv4(address: string): boolean {
  const parts = address.split(".").map(Number);

  if (
    parts.length !== 4 ||
    parts.some(
      (part) =>
        !Number.isInteger(part) ||
        part < 0 ||
        part > 255,
    )
  ) {
    return false;
  }

  const [a = 0, b = 0] = parts;

  // 0.0.0.0/8
  if (a === 0) {
    return true;
  }

  // 10.0.0.0/8
  if (a === 10) {
    return true;
  }

  // 100.64.0.0/10 - carrier-grade NAT
  if (a === 100 && b >= 64 && b <= 127) {
    return true;
  }

  // 127.0.0.0/8 - loopback
  if (a === 127) {
    return true;
  }

  // 169.254.0.0/16 - link-local / cloud metadata
  if (a === 169 && b === 254) {
    return true;
  }

  // 172.16.0.0/12
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }

  // 192.168.0.0/16
  if (a === 192 && b === 168) {
    return true;
  }

  // 224.0.0.0/4 - multicast
  if (a >= 224 && a <= 239) {
    return true;
  }

  // 240.0.0.0/4 - reserved
  if (a >= 240) {
    return true;
  }

  return false;
}

function isBlockedIpv6(address: string): boolean {
  const normalized = address.toLowerCase();

  // Unspecified
  if (normalized === "::") {
    return true;
  }

  // Loopback
  if (normalized === "::1") {
    return true;
  }

  // fc00::/7 - unique local addresses
  if (
    normalized.startsWith("fc") ||
    normalized.startsWith("fd")
  ) {
    return true;
  }

  // fe80::/10 - link-local
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true;
  }

  // IPv4-mapped IPv6
  if (normalized.startsWith("::ffff:")) {
    const mappedAddress = normalized.slice(
      "::ffff:".length,
    );

    // Example: ::ffff:127.0.0.1
    if (mappedAddress.includes(".")) {
      return isBlockedIpv4(mappedAddress);
    }

    // Node may normalize the same address to:
    // ::ffff:7f00:1
    const parts = mappedAddress.split(":");

    if (parts.length === 2) {
      const high = Number.parseInt(parts[0] ?? "", 16);
      const low = Number.parseInt(parts[1] ?? "", 16);

      if (
        Number.isInteger(high) &&
        Number.isInteger(low)
      ) {
        const ipv4 = [
          (high >> 8) & 0xff,
          high & 0xff,
          (low >> 8) & 0xff,
          low & 0xff,
        ].join(".");

        return isBlockedIpv4(ipv4);
      }
    }
  }

  return false;
}