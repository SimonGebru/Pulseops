import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.pulseops_session;

  if (!token) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined");
  }

  try {
    const payload = jwt.verify(token, jwtSecret);

    if (typeof payload === "string" || typeof payload.sub !== "string") {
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