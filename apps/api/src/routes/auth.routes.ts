import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { requireAuth } from "../middleware/requireAuth.js";
import { prisma } from "../lib/prisma.js";
import {
  getClearSessionCookieOptions,
  getJwtSecret,
  getSessionCookieOptions,
  JWT_AUDIENCE,
  JWT_ISSUER,
  SESSION_COOKIE_NAME,
} from "../lib/auth.js";
import {
  loginSchema,
  registerSchema,
} from "../schemas/auth.schema.js";

const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid registration data",
        details: result.error.flatten(),
      },
    });
  }

  const { name, email, password } = result.data;

  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (existingUser) {
    return res.status(409).json({
      error: {
        code: "EMAIL_ALREADY_EXISTS",
        message:
          "An account with this email already exists",
      },
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      memberships: {
        create: {
          role: "OWNER",
          organization: {
            create: {
              name: `${name}'s Workspace`,
            },
          },
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      memberships: {
        select: {
          role: true,
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return res.status(201).json({
    data: {
      user,
    },
  });
});

authRouter.post("/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid login data",
        details: result.error.flatten(),
      },
    });
  }

  const { email, password } = result.data;

  const user = await prisma.user.findUnique({
    where: {
      email,
    },
    include: {
      memberships: {
        include: {
          organization: true,
        },
      },
    },
  });

  if (!user) {
    return res.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      },
    });
  }

  const passwordMatches = await bcrypt.compare(
    password,
    user.passwordHash,
  );

  if (!passwordMatches) {
    return res.status(401).json({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      },
    });
  }

  const token = jwt.sign(
    {
      sub: user.id,
    },
    getJwtSecret(),
    {
      expiresIn: "7d",
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );

  res.cookie(
    SESSION_COOKIE_NAME,
    token,
    getSessionCookieOptions(),
  );

  return res.status(200).json({
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        memberships: user.memberships.map(
          (membership) => ({
            role: membership.role,
            organization: {
              id: membership.organization.id,
              name: membership.organization.name,
            },
          }),
        ),
      },
    },
  });
});

authRouter.get(
  "/me",
  requireAuth,
  async (_req, res) => {
    const userId = res.locals.userId as string;

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        memberships: {
          select: {
            role: true,
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "User no longer exists",
        },
      });
    }

    return res.status(200).json({
      data: {
        user,
      },
    });
  },
);

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(
    SESSION_COOKIE_NAME,
    getClearSessionCookieOptions(),
  );

  return res.status(200).json({
    data: {
      message: "Logged out successfully",
    },
  });
});

export default authRouter;