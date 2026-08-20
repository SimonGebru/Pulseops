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

describe("POST /auth/logout", () => {
  it("logs out the authenticated user", async () => {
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

    const beforeLogout = await agent.get("/auth/me");

    expect(beforeLogout.status).toBe(200);

    const logoutResponse = await agent.post("/auth/logout");

    expect(logoutResponse.status).toBe(200);

    const afterLogout = await agent.get("/auth/me");

    expect(afterLogout.status).toBe(401);
  });
});