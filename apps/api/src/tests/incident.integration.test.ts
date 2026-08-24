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

let shouldSucceed = false;

beforeAll(async () => {
  server = http.createServer((_req, res) => {
    if (shouldSucceed) {
      res.statusCode = 200;
      res.end("ok");
      return;
    }

    res.statusCode = 500;
    res.end("error");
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
  shouldSucceed = false;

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
        url: baseUrl,
        expectedStatus: 200,
      },
    });

    await runMonitorCheck({
      monitorId: monitor.id,
    });

    await runMonitorCheck({
      monitorId: monitor.id,
    });

    const beforeThreshold = await prisma.incident.findMany({
      where: {
        monitorId: monitor.id,
      },
    });

    expect(beforeThreshold).toHaveLength(0);

    await runMonitorCheck({
      monitorId: monitor.id,
    });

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

    const updatedMonitor = await prisma.monitor.findUnique({
      where: {
        id: monitor.id,
      },
    });

    expect(updatedMonitor?.consecutiveFailures).toBe(3);
    expect(updatedMonitor?.consecutiveSuccesses).toBe(0);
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
        url: baseUrl,
        expectedStatus: 200,
      },
    });

    // Three failures should open the incident.
    await runMonitorCheck({
      monitorId: monitor.id,
    });

    await runMonitorCheck({
      monitorId: monitor.id,
    });

    await runMonitorCheck({
      monitorId: monitor.id,
    });

    const openIncident = await prisma.incident.findFirst({
      where: {
        monitorId: monitor.id,
        status: "OPEN",
      },
    });

    expect(openIncident).not.toBeNull();

    shouldSucceed = true;

    // First success is not enough to resolve it.
    await runMonitorCheck({
      monitorId: monitor.id,
    });

    const afterFirstSuccess = await prisma.incident.findUnique({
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

    // Second consecutive success should resolve it.
    await runMonitorCheck({
      monitorId: monitor.id,
    });

    const resolvedIncident = await prisma.incident.findUnique({
      where: {
        id: openIncident!.id,
      },
    });

    expect(resolvedIncident?.status).toBe("RESOLVED");
    expect(resolvedIncident?.resolvedAt).not.toBeNull();

    const recoveredMonitor = await prisma.monitor.findUnique({
      where: {
        id: monitor.id,
      },
    });

    expect(recoveredMonitor?.consecutiveFailures).toBe(0);
    expect(recoveredMonitor?.consecutiveSuccesses).toBe(2);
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
        url: baseUrl,
        expectedStatus: 200,
      },
    });

    await runMonitorCheck({ monitorId: monitor.id });
    await runMonitorCheck({ monitorId: monitor.id });
    await runMonitorCheck({ monitorId: monitor.id });

    // More failures while the incident is already open.
    await runMonitorCheck({ monitorId: monitor.id });
    await runMonitorCheck({ monitorId: monitor.id });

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