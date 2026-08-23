import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { prisma } from "../lib/prisma.js";
import { getMonitorHistory } from "../services/monitorHistory.service.js";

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

describe("getMonitorHistory", () => {
  it("returns latest checks ordered by newest first", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "API Monitor",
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
          checkedAt: new Date("2026-08-21T10:00:00Z"),
        },
        {
          monitorId: monitor.id,
          success: true,
          statusCode: 200,
          responseTimeMs: 200,
          checkedAt: new Date("2026-08-21T10:01:00Z"),
        },
        {
          monitorId: monitor.id,
          success: false,
          statusCode: 500,
          responseTimeMs: 300,
          checkedAt: new Date("2026-08-21T10:02:00Z"),
        },
      ],
    });

    const history = await getMonitorHistory({
      monitorId: monitor.id,
    });

    expect(history).toHaveLength(3);

    expect(history[0]).toMatchObject({
      responseTimeMs: 300,
      success: false,
    });

    expect(history[2]).toMatchObject({
      responseTimeMs: 100,
      success: true,
    });
  });

  it("limits returned history", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "API Monitor",
        url: "https://example.com",
      },
    });

    await prisma.monitorCheck.createMany({
      data: Array.from({ length: 10 }).map((_, index) => ({
        monitorId: monitor.id,
        success: true,
        statusCode: 200,
        responseTimeMs: 100 + index,
      })),
    });

    const history = await getMonitorHistory({
      monitorId: monitor.id,
      limit: 5,
    });

    expect(history).toHaveLength(5);
  });
});