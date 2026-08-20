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

describe("GET /organizations/:organizationId", () => {
  it("allows a user to access their own organization", async () => {
    const agent = request.agent(app);

    const registerResponse = await agent
      .post("/auth/register")
      .send({
        name: "Simon",
        email: "simon@example.com",
        password: "password123",
      });

    expect(registerResponse.status).toBe(201);

    const organizationId =
      registerResponse.body.data.user.memberships[0].organization.id;

    await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    const response = await agent.get(
      `/organizations/${organizationId}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.organization.id).toBe(organizationId);
    expect(response.body.data.role).toBe("OWNER");
  });

  it("prevents a user from accessing another organization", async () => {
    const simonAgent = request.agent(app);
    const annaAgent = request.agent(app);

    await simonAgent.post("/auth/register").send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

    const annaRegisterResponse = await annaAgent
      .post("/auth/register")
      .send({
        name: "Anna",
        email: "anna@example.com",
        password: "password123",
      });

    const annaOrganizationId =
      annaRegisterResponse.body.data.user.memberships[0].organization.id;

    await simonAgent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    const response = await simonAgent.get(
      `/organizations/${annaOrganizationId}`,
    );

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("returns 401 when the user is not logged in", async () => {
    const response = await request(app).get(
      "/organizations/some-organization-id",
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});