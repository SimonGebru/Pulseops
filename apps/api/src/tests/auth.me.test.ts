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

describe("GET /auth/me", () => {
  it("returns 401 when no session exists", async () => {
    const response = await request(app).get("/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

    it("returns the authenticated user", async () => {
    const agent = request.agent(app);

    await agent.post("/auth/register").send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

    const loginResponse = await agent.post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    expect(loginResponse.status).toBe(200);

    const response = await agent.get("/auth/me");

    expect(response.status).toBe(200);

    expect(response.body.data.user).toMatchObject({
      name: "Simon",
      email: "simon@example.com",
    });

    expect(response.body.data.user).not.toHaveProperty(
      "passwordHash",
    );

    expect(response.body.data.user.memberships).toHaveLength(1);

    expect(response.body.data.user.memberships[0].role).toBe("OWNER");
  });

    it("returns 401 for an invalid session token", async () => {
    const response = await request(app)
      .get("/auth/me")
      .set("Cookie", "pulseops_session=definitely-not-a-valid-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});