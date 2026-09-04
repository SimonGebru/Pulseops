import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { prisma } from "../lib/prisma.js";
import { organizationIdSchema } from "../schemas/monitor.schema.js";

export async function requireOrganizationMember(
  req: Request<{ organizationId: string }>,
  res: Response,
  next: NextFunction,
) {
  const userId = res.locals.userId as string | undefined;
  const { organizationId } = req.params;

  if (!userId) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  }

  const organizationIdResult =
    organizationIdSchema.safeParse(organizationId);

  if (!organizationIdResult.success) {
    return res.status(400).json({
      error: {
        code: "INVALID_ORGANIZATION_ID",
        message: "Organization ID must be a valid UUID",
      },
    });
  }

  const membership =
    await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId:
            organizationIdResult.data,
        },
      },
    });

  if (!membership) {
    return res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message:
          "You do not have access to this organization",
      },
    });
  }

  res.locals.organizationRole = membership.role;

  next();
}