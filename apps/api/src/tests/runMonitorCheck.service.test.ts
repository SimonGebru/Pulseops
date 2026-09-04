import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { prisma } from "../lib/prisma.js";
import { runMonitorCheck } from "@pulseops/monitoring";

beforeEach(async () => {
  await prisma.incident.deleteMany();
  await prisma.monitorCheck.deleteMany();
  await prisma.monitor.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
});

afterAll(async () => {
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
        url: "https://example.com/health",
        method: "GET",
        timeoutMs: 1000,
        expectedStatus: 200,
      },
    });

    const check = await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: async () => ({
          success: true,
          statusCode: 200,
          responseTimeMs: 25,
          errorType: null,
          errorMessage: null,
        }),
      },
    );

    expect(check.success).toBe(true);
    expect(check.statusCode).toBe(200);
    expect(check.responseTimeMs).toBeGreaterThanOrEqual(0);
    expect(check.errorType).toBeNull();

    const savedCheck =
      await prisma.monitorCheck.findUnique({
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