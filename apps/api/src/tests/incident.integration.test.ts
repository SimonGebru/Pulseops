import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import { prisma } from "../lib/prisma.js";
import { runMonitorCheck } from "@pulseops/monitoring";

const failingCheck = async () => ({
  success: false,
  statusCode: 500,
  responseTimeMs: 25,
  errorType: "STATUS_MISMATCH",
  errorMessage: "Expected status 200 but received 500",
});

const successfulCheck = async () => ({
  success: true,
  statusCode: 200,
  responseTimeMs: 20,
  errorType: null,
  errorMessage: null,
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
  await prisma.$disconnect();
});

describe("Incident engine integration", () => {
  it("opens an incident after three consecutive failures", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Failing API",
        url: "https://example.com",
        expectedStatus: 200,
      },
    });

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    const beforeThreshold =
      await prisma.incident.findMany({
        where: {
          monitorId: monitor.id,
        },
      });

    expect(beforeThreshold).toHaveLength(0);

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    const incidents = await prisma.incident.findMany({
      where: {
        monitorId: monitor.id,
      },
    });

    expect(incidents).toHaveLength(1);

    const incident = incidents[0];

    expect(incident).toBeDefined();

    expect(incident).toMatchObject({
      monitorId: monitor.id,
      status: "OPEN",
      reason: "STATUS_MISMATCH",
    });

    expect(incident?.resolvedAt).toBeNull();

    const updatedMonitor =
      await prisma.monitor.findUnique({
        where: {
          id: monitor.id,
        },
      });

    expect(
      updatedMonitor?.consecutiveFailures,
    ).toBe(3);

    expect(
      updatedMonitor?.consecutiveSuccesses,
    ).toBe(0);
  });

  it("resolves an incident after two consecutive successes", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Recovering API",
        url: "https://example.com",
        expectedStatus: 200,
      },
    });

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    const openIncident =
      await prisma.incident.findFirst({
        where: {
          monitorId: monitor.id,
          status: "OPEN",
        },
      });

    expect(openIncident).not.toBeNull();

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: successfulCheck,
      },
    );

    const afterFirstSuccess =
      await prisma.incident.findUnique({
        where: {
          id: openIncident!.id,
        },
      });

    expect(afterFirstSuccess?.status).toBe("OPEN");
    expect(afterFirstSuccess?.resolvedAt).toBeNull();

    const monitorAfterFirstSuccess =
      await prisma.monitor.findUnique({
        where: {
          id: monitor.id,
        },
      });

    expect(
      monitorAfterFirstSuccess?.consecutiveFailures,
    ).toBe(0);

    expect(
      monitorAfterFirstSuccess?.consecutiveSuccesses,
    ).toBe(1);

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: successfulCheck,
      },
    );

    const resolvedIncident =
      await prisma.incident.findUnique({
        where: {
          id: openIncident!.id,
        },
      });

    expect(resolvedIncident?.status).toBe("RESOLVED");
    expect(resolvedIncident?.resolvedAt).not.toBeNull();

    const recoveredMonitor =
      await prisma.monitor.findUnique({
        where: {
          id: monitor.id,
        },
      });

    expect(
      recoveredMonitor?.consecutiveFailures,
    ).toBe(0);

    expect(
      recoveredMonitor?.consecutiveSuccesses,
    ).toBe(2);
  });

  it("does not create duplicate incidents while one is already open", async () => {
    const organization = await prisma.organization.create({
      data: {
        name: "Test Organization",
      },
    });

    const monitor = await prisma.monitor.create({
      data: {
        organizationId: organization.id,
        name: "Down API",
        url: "https://example.com",
        expectedStatus: 200,
      },
    });

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    await runMonitorCheck(
      {
        monitorId: monitor.id,
      },
      {
        executeCheck: failingCheck,
      },
    );

    const incidents = await prisma.incident.findMany({
      where: {
        monitorId: monitor.id,
      },
    });

    expect(incidents).toHaveLength(1);

    const incident = incidents[0];

    expect(incident).toBeDefined();
    expect(incident?.status).toBe("OPEN");
  });
});