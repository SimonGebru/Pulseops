import bcrypt from "bcrypt";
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

describe("POST /auth/login", () => {
  it("logs in a user with valid credentials", async () => {
    const passwordHash = await bcrypt.hash("password123", 12);

    await prisma.user.create({
      data: {
        name: "Simon",
        email: "simon@example.com",
        passwordHash,
      },
    });

    const response = await request(app).post("/auth/login").send({
      email: "simon@example.com",
      password: "password123",
    });

    expect(response.status).toBe(200);

    expect(response.body.data.user).toMatchObject({
      name: "Simon",
      email: "simon@example.com",
    });

    expect(response.body.data.user).not.toHaveProperty(
      "passwordHash",
    );

    expect(response.headers["set-cookie"]).toBeDefined();
  });

    it("returns 401 for an incorrect password", async () => {
    const passwordHash = await bcrypt.hash("password123", 12);

    await prisma.user.create({
      data: {
        name: "Simon",
        email: "simon@example.com",
        passwordHash,
      },
    });

    const response = await request(app).post("/auth/login").send({
      email: "simon@example.com",
      password: "wrongpassword",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(
      "INVALID_CREDENTIALS",
    );
  });

    it("returns 401 when the user does not exist", async () => {
    const response = await request(app).post("/auth/login").send({
      email: "missing@example.com",
      password: "password123",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(
      "INVALID_CREDENTIALS",
    );
  });

    it("returns 400 for invalid login data", async () => {
    const response = await request(app).post("/auth/login").send({
      email: "not-an-email",
      password: "",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR",
    );
  });
});

