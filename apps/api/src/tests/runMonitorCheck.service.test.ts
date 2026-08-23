import http from "node:http";

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { prisma } from "../lib/prisma.js";
import { runMonitorCheck } from "../services/runMonitorCheck.service.js";

let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  server = http.createServer((_req, res) => {
    res.statusCode = 200;
    res.end("ok");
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

beforeEach(async () => {
  await prisma.incident.deleteMany();
  await prisma.monitorCheck.deleteMany();
  await prisma.monitor.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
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

  await prisma.$disconnect();
});

describe("runMonitorCheck", () => {
  it("runs a monitor check and saves the result", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Test API",
        url: `${baseUrl}/health`,
        method: "GET",
        timeoutMs: 1000,
        expectedStatus: 200,
      },
    });

    const check = await runMonitorCheck({
      monitorId: monitor.id,
    });

    expect(check.success).toBe(true);
    expect(check.statusCode).toBe(200);
    expect(check.responseTimeMs).toBeGreaterThanOrEqual(0);
    expect(check.errorType).toBeNull();

    const savedCheck = await prisma.monitorCheck.findUnique({
      where: {
        id: check.id,
      },
    });

    expect(savedCheck).not.toBeNull();
    expect(savedCheck?.monitorId).toBe(monitor.id);
    expect(savedCheck?.success).toBe(true);
    expect(savedCheck?.statusCode).toBe(200);
  });
});