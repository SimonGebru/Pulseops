import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import app from "../app.js";
import { prisma } from "../lib/prisma.js";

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

describe("Monitor management", () => {
  it("creates a monitor for the user's organization", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    const organizationId =
      registerResponse.body.data.user.memberships[0].organization.id;

    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    const response = await agent
      .post(`/organizations/${organizationId}/monitors`)
      .send({
        name: "PulseOps API",
        url: "https://example.com/health",
        method: "GET",
        intervalSeconds: 60,
        timeoutMs: 5000,
        expectedStatus: 200,
      });

    expect(response.status).toBe(201);

    expect(response.body.data.monitor).toMatchObject({
      name: "PulseOps API",
      url: "https://example.com/health",
      method: "GET",
      intervalSeconds: 60,
      timeoutMs: 5000,
      expectedStatus: 200,
      active: true,
      organizationId,
    });

    const monitor = await prisma.monitor.findFirst({
      where: {
        organizationId,
      },
    });

    expect(monitor).not.toBeNull();
  });

  it("lists monitors for the user's organization", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    const organizationId =
      registerResponse.body.data.user.memberships[0].organization.id;

    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    await agent
      .post(`/organizations/${organizationId}/monitors`)
      .send({
        name: "PulseOps API",
        url: "https://example.com/health",
      });

    const response = await agent.get(
      `/organizations/${organizationId}/monitors`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.monitors).toHaveLength(1);

    expect(response.body.data.monitors[0]).toMatchObject({
      name: "PulseOps API",
      url: "https://example.com/health",
    });
  });

  it("rejects invalid monitor data", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    const organizationId =
      registerResponse.body.data.user.memberships[0].organization.id;

    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    const response = await agent
      .post(`/organizations/${organizationId}/monitors`)
      .send({
        name: "Bad monitor",
        url: "not-a-url",
        intervalSeconds: 5,
        timeoutMs: 100000,
        expectedStatus: 999,
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("prevents creating monitors in another organization", async () => {
    const simonAgent = request.agent(app);
    const annaAgent = request.agent(app);

    await simonAgent.post("/auth/register").send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

    const annaResponse = await annaAgent
      .post("/auth/register")
      .send({
        name: "Anna",
        email: "anna@example.com",
        password: "password123",
      });

    const annaOrganizationId =
      annaResponse.body.data.user.memberships[0].organization.id;

    await simonAgent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    const response = await simonAgent
      .post(`/organizations/${annaOrganizationId}/monitors`)
      .send({
        name: "Sneaky monitor",
        url: "https://example.com",
      });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("pauses and activates a monitor", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    const organizationId =
      registerResponse.body.data.user.memberships[0].organization.id;

    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    const createResponse = await agent
      .post(`/organizations/${organizationId}/monitors`)
      .send({
        name: "PulseOps API",
        url: "https://example.com",
      });

    const monitorId = createResponse.body.data.monitor.id;

    const pauseResponse = await agent
      .patch(
        `/organizations/${organizationId}/monitors/${monitorId}/active`,
      )
      .send({
        active: false,
      });

    expect(pauseResponse.status).toBe(200);
    expect(pauseResponse.body.data.monitor.active).toBe(false);

    // Verify that the paused state is actually persisted
    // and returned when monitors are fetched again.
    const listAfterPauseResponse = await agent.get(
      `/organizations/${organizationId}/monitors`,
    );

    expect(listAfterPauseResponse.status).toBe(200);

    const pausedMonitor =
      listAfterPauseResponse.body.data.monitors.find(
        (monitor: { id: string }) => monitor.id === monitorId,
      );

    expect(pausedMonitor).toBeDefined();
    expect(pausedMonitor.active).toBe(false);

    const activateResponse = await agent
      .patch(
        `/organizations/${organizationId}/monitors/${monitorId}/active`,
      )
      .send({
        active: true,
      });

    expect(activateResponse.status).toBe(200);
    expect(activateResponse.body.data.monitor.active).toBe(true);
  });

  it("does not allow access to a monitor from another organization", async () => {
    const simonAgent = request.agent(app);
    const annaAgent = request.agent(app);

    const simonResponse = await simonAgent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    const annaResponse = await annaAgent
      .post("/auth/register")
      .send({
        name: "Anna",
        email: "anna@example.com",
        password: "password123",
      });

    const simonOrganizationId =
      simonResponse.body.data.user.memberships[0].organization.id;

    const annaOrganizationId =
      annaResponse.body.data.user.memberships[0].organization.id;

    await simonAgent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    await annaAgent.post("/auth/login").send({
      email: "anna@example.com",
      password: "password123",
    });

    const annaMonitorResponse = await annaAgent
      .post(`/organizations/${annaOrganizationId}/monitors`)
      .send({
        name: "Anna API",
        url: "https://example.com",
      });

    const annaMonitorId =
      annaMonitorResponse.body.data.monitor.id;

    const response = await simonAgent
      .patch(
        `/organizations/${simonOrganizationId}/monitors/${annaMonitorId}/active`,
      )
      .send({
        active: false,
      });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("MONITOR_NOT_FOUND");
  });
  it("deletes a monitor", async () => {
  const agent = request.agent(app);

  const registerResponse = await agent
    .post("/auth/register")
    .send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

  const organizationId =
    registerResponse.body.data.user.memberships[0].organization.id;

  await agent.post("/auth/login").send({
    email: "simon@example.com",
    password: "password123",
  });

  const createResponse = await agent
    .post(`/organizations/${organizationId}/monitors`)
    .send({
      name: "Monitor to delete",
      url: "https://example.com",
    });

  const monitorId = createResponse.body.data.monitor.id;

  const deleteResponse = await agent.delete(
    `/organizations/${organizationId}/monitors/${monitorId}`,
  );

  expect(deleteResponse.status).toBe(204);

  const monitor = await prisma.monitor.findUnique({
    where: {
      id: monitorId,
    },
  });

  expect(monitor).toBeNull();

  const listResponse = await agent.get(
    `/organizations/${organizationId}/monitors`,
  );

  expect(listResponse.status).toBe(200);
  expect(listResponse.body.data.monitors).toHaveLength(0);
});
it("does not allow deleting a monitor from another organization", async () => {
  const simonAgent = request.agent(app);
  const annaAgent = request.agent(app);

  const simonResponse = await simonAgent
    .post("/auth/register")
    .send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

  const annaResponse = await annaAgent
    .post("/auth/register")
    .send({
      name: "Anna",
      email: "anna@example.com",
      password: "password123",
    });

  const simonOrganizationId =
    simonResponse.body.data.user.memberships[0].organization.id;

  const annaOrganizationId =
    annaResponse.body.data.user.memberships[0].organization.id;

  await simonAgent.post("/auth/login").send({
    email: "simon@example.com",
    password: "password123",
  });

  await annaAgent.post("/auth/login").send({
    email: "anna@example.com",
    password: "password123",
  });

  const annaMonitorResponse = await annaAgent
    .post(`/organizations/${annaOrganizationId}/monitors`)
    .send({
      name: "Anna API",
      url: "https://example.com",
    });

  const annaMonitorId =
    annaMonitorResponse.body.data.monitor.id;

  const response = await simonAgent.delete(
    `/organizations/${simonOrganizationId}/monitors/${annaMonitorId}`,
  );

  expect(response.status).toBe(404);
  expect(response.body.error.code).toBe("MONITOR_NOT_FOUND");

  const annaMonitor = await prisma.monitor.findUnique({
    where: {
      id: annaMonitorId,
    },
  });

  expect(annaMonitor).not.toBeNull();
});
it("updates a monitor", async () => {
  const agent = request.agent(app);

  const registerResponse = await agent
    .post("/auth/register")
    .send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

  const organizationId =
    registerResponse.body.data.user.memberships[0].organization.id;

  await agent.post("/auth/login").send({
    email: "simon@example.com",
    password: "password123",
  });

  const createResponse = await agent
    .post(`/organizations/${organizationId}/monitors`)
    .send({
      name: "Old name",
      url: "https://example.com",
    });

  const monitorId = createResponse.body.data.monitor.id;

  const response = await agent
    .patch(
      `/organizations/${organizationId}/monitors/${monitorId}`,
    )
    .send({
      name: "Production API",
      intervalSeconds: 120,
      expectedStatus: 204,
    });

  expect(response.status).toBe(200);

  expect(response.body.data.monitor).toMatchObject({
    id: monitorId,
    name: "Production API",
    url: "https://example.com",
    intervalSeconds: 120,
    expectedStatus: 204,
  });

  const monitor = await prisma.monitor.findUnique({
    where: {
      id: monitorId,
    },
  });

  expect(monitor?.name).toBe("Production API");
  expect(monitor?.intervalSeconds).toBe(120);
  expect(monitor?.expectedStatus).toBe(204);
});
it("rejects invalid monitor updates", async () => {
  const agent = request.agent(app);

  const registerResponse = await agent
    .post("/auth/register")
    .send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

  const organizationId =
    registerResponse.body.data.user.memberships[0].organization.id;

  await agent.post("/auth/login").send({
    email: "simon@example.com",
    password: "password123",
  });

  const createResponse = await agent
    .post(`/organizations/${organizationId}/monitors`)
    .send({
      name: "PulseOps API",
      url: "https://example.com",
    });

  const monitorId = createResponse.body.data.monitor.id;

  const response = await agent
    .patch(
      `/organizations/${organizationId}/monitors/${monitorId}`,
    )
    .send({
      url: "definitely-not-a-url",
      intervalSeconds: 2,
    });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe("VALIDATION_ERROR");
});
});

