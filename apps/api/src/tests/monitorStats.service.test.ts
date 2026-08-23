import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { prisma } from "../lib/prisma.js";
import { getMonitorStats } from "../services/monitorStats.service.js";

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

describe("getMonitorStats", () => {
  it("calculates monitor statistics correctly", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Production API",
        url: "https://example.com",
      },
    });

    await prisma.monitorCheck.createMany({
      data: [
        {
          monitorId: monitor.id,
          success: true,
          statusCode: 200,
          responseTimeMs: 100,
          checkedAt: new Date("2026-08-21T10:00:00.000Z"),
        },
        {
          monitorId: monitor.id,
          success: true,
          statusCode: 200,
          responseTimeMs: 200,
          checkedAt: new Date("2026-08-21T10:01:00.000Z"),
        },
        {
          monitorId: monitor.id,
          success: true,
          statusCode: 200,
          responseTimeMs: 300,
          checkedAt: new Date("2026-08-21T10:02:00.000Z"),
        },
        {
          monitorId: monitor.id,
          success: false,
          statusCode: 500,
          responseTimeMs: 400,
          errorType: "STATUS_MISMATCH",
          checkedAt: new Date("2026-08-21T10:03:00.000Z"),
        },
      ],
    });

    const stats = await getMonitorStats({
      monitorId: monitor.id,
    });

    expect(stats.totalChecks).toBe(4);
    expect(stats.successfulChecks).toBe(3);
    expect(stats.failedChecks).toBe(1);

    expect(stats.uptimePercentage).toBe(75);

    expect(stats.averageResponseTimeMs).toBe(250);

    expect(stats.latestCheck).not.toBeNull();

    expect(stats.latestCheck).toMatchObject({
      success: false,
      statusCode: 500,
      responseTimeMs: 400,
      errorType: "STATUS_MISMATCH",
    });
  });

  it("returns null statistics when the monitor has no checks", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Empty Monitor",
        url: "https://example.com",
      },
    });

    const stats = await getMonitorStats({
      monitorId: monitor.id,
    });

    expect(stats.totalChecks).toBe(0);
    expect(stats.successfulChecks).toBe(0);
    expect(stats.failedChecks).toBe(0);

    expect(stats.uptimePercentage).toBeNull();
    expect(stats.averageResponseTimeMs).toBeNull();
    expect(stats.latestCheck).toBeNull();
  });

  it("ignores null response times when calculating the average", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Timeout Monitor",
        url: "https://example.com",
      },
    });

    await prisma.monitorCheck.createMany({
      data: [
        {
          monitorId: monitor.id,
          success: true,
          statusCode: 200,
          responseTimeMs: 100,
        },
        {
          monitorId: monitor.id,
          success: false,
          statusCode: null,
          responseTimeMs: null,
          errorType: "TIMEOUT",
        },
        {
          monitorId: monitor.id,
          success: true,
          statusCode: 200,
          responseTimeMs: 300,
        },
      ],
    });

    const stats = await getMonitorStats({
      monitorId: monitor.id,
    });

    expect(stats.totalChecks).toBe(3);
    expect(stats.successfulChecks).toBe(2);
    expect(stats.failedChecks).toBe(1);

    expect(stats.uptimePercentage).toBe(66.67);

    // Only 100 and 300 participate:
    // (100 + 300) / 2 = 200
    expect(stats.averageResponseTimeMs).toBe(200);
  });
});