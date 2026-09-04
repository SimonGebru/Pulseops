import type {
  NextFunction,
  Request,
  Response,
} from "express";
import jwt from "jsonwebtoken";

import {
  getJwtSecret,
  JWT_AUDIENCE,
  JWT_ISSUER,
  SESSION_COOKIE_NAME,
} from "../lib/auth.js";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  }

  try {
    const payload = jwt.verify(
      token,
      getJwtSecret(),
      {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      },
    );

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string"
    ) {
      return res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "Invalid session",
        },
      });
    }

    res.locals.userId = payload.sub;

    next();
  } catch {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid session",
      },
    });
  }
}