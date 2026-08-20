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

describe("POST /auth/register", () => {
  it("registers a new user and creates an organization", async () => {
    const response = await request(app).post("/auth/register").send({
      name: "Simon",
      email: "simon@example.com",
      password: "password123",
    });

    expect(response.status).toBe(201);

    expect(response.body.data.user).toMatchObject({
      name: "Simon",
      email: "simon@example.com",
    });

    expect(response.body.data.user).not.toHaveProperty("passwordHash");

    const user = await prisma.user.findUnique({
      where: {
        email: "simon@example.com",
      },
      include: {
        memberships: {
          include: {
            organization: true,
          },
        },
      },
    });

    expect(user).not.toBeNull();

    expect(user?.memberships).toHaveLength(1);
    expect(user?.memberships[0]?.role).toBe("OWNER");
    expect(user?.memberships[0]?.organization.name).toBe(
      "Simon's Workspace",
    );

    const passwordMatches = await bcrypt.compare(
      "password123",
      user!.passwordHash,
    );

    expect(passwordMatches).toBe(true);
  });
  it("returns 400 for an invalid email", async () => {
  const response = await request(app).post("/auth/register").send({
    name: "Simon",
    email: "not-an-email",
    password: "password123",
  });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe("VALIDATION_ERROR");
});
it("returns 400 when the password is too short", async () => {
  const response = await request(app).post("/auth/register").send({
    name: "Simon",
    email: "simon@example.com",
    password: "123",
  });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe("VALIDATION_ERROR");
});

it("returns 409 when the email already exists", async () => {
  const registration = {
    name: "Simon",
    email: "simon@example.com",
    password: "password123",
  };

  await request(app).post("/auth/register").send(registration);

  const response = await request(app)
    .post("/auth/register")
    .send(registration);

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
});


});