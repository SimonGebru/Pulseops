import { Router } from "express";

import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/requireAuth.js";

const organizationRouter = Router();

organizationRouter.get(
  "/:organizationId",
  requireAuth,
  async (req, res) => {
    const userId = res.locals.userId as string;
   const { organizationId } = req.params as {
  organizationId: string;
};

    const membership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId,
        },
      },
      include: {
        organization: true,
      },
    });

    if (!membership) {
      return res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "You do not have access to this organization",
        },
      });
    }

    return res.status(200).json({
      data: {
        organization: membership.organization,
        role: membership.role,
      },
    });
  },
);

export default organizationRouter;