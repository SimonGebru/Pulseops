import request from "supertest";
import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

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


describe("Incident routes", () => {
  it("returns incidents for an organization", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    const organizationId =
      registerResponse.body.data.user.memberships[0]
        .organization.id;


    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });


    const monitorResponse = await agent
      .post(
        `/organizations/${organizationId}/monitors`,
      )
      .send({
        name: "Production API",
        url: "https://example.com",
      });


    const monitorId =
      monitorResponse.body.data.monitor.id;


    await prisma.incident.create({
      data: {
        monitorId,
        status: "OPEN",
        reason: "STATUS_MISMATCH",
      },
    });


    const response = await agent.get(
      `/organizations/${organizationId}/incidents`,
    );


    expect(response.status).toBe(200);

    expect(
      response.body.data.incidents,
    ).toHaveLength(1);


    expect(
      response.body.data.incidents[0],
    ).toMatchObject({
      monitorId,
      status: "OPEN",
      reason: "STATUS_MISMATCH",
    });
  });


  it("returns incidents for a specific monitor", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });


    const organizationId =
      registerResponse.body.data.user.memberships[0]
        .organization.id;


    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });


    const monitorResponse = await agent
      .post(
        `/organizations/${organizationId}/monitors`,
      )
      .send({
        name: "API",
        url: "https://example.com",
      });


    const monitorId =
      monitorResponse.body.data.monitor.id;


    await prisma.incident.create({
      data: {
        monitorId,
        status: "RESOLVED",
        reason: "TIMEOUT",
      },
    });


    const response = await agent.get(
      `/organizations/${organizationId}/incidents/monitor/${monitorId}`,
    );


    expect(response.status).toBe(200);

    expect(
      response.body.data.incidents,
    ).toHaveLength(1);


    expect(
      response.body.data.incidents[0],
    ).toMatchObject({
      monitorId,
      status: "RESOLVED",
      reason: "TIMEOUT",
    });
  });


  it("does not allow accessing another organization's incidents", async () => {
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
      simonResponse.body.data.user.memberships[0]
        .organization.id;


    const annaOrganizationId =
      annaResponse.body.data.user.memberships[0]
        .organization.id;


    await annaAgent.post("/auth/login").send({
      email: "anna@example.com",
      password: "password123",
    });


    const annaMonitorResponse = await annaAgent
      .post(
        `/organizations/${annaOrganizationId}/monitors`,
      )
      .send({
        name: "Anna API",
        url: "https://example.com",
      });


    const annaMonitorId =
      annaMonitorResponse.body.data.monitor.id;


    await prisma.incident.create({
      data: {
        monitorId: annaMonitorId,
        status: "OPEN",
        reason: "STATUS_MISMATCH",
      },
    });


    await simonAgent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });


    const response = await simonAgent.get(
      `/organizations/${simonOrganizationId}/incidents/monitor/${annaMonitorId}`,
    );


    expect(response.status).toBe(200);

    expect(
      response.body.data.incidents,
    ).toHaveLength(0);
  });
});