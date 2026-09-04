import {
  type NextFunction,
  Router,
  type Request,
  type Response,
} from "express";
import { rateLimit } from "express-rate-limit";

import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireOrganizationMember } from "../middleware/requireOrganizationMember.js";
import {
  activeMonitorSchema,
  createMonitorSchema,
  monitorIdSchema,
  updateMonitorSchema,
} from "../schemas/monitor.schema.js";
import { enqueueMonitorCheck } from "../services/monitorQueue.service.js";
import { getMonitorStats } from "../services/monitorStats.service.js";
import { getMonitorHistory } from "../services/monitorHistory.service.js";

const monitorRouter = Router({
  mergeParams: true,
});

const manualCheckLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    error: {
      code: "RATE_LIMITED",
      message:
        "Too many manual monitor checks. Please try again later.",
    },
  },
});

function requireValidMonitorId(
  req: Request<{
    organizationId: string;
    monitorId: string;
  }>,
  res: Response,
  next: NextFunction,
) {
  const result = monitorIdSchema.safeParse(
    req.params.monitorId,
  );

  if (!result.success) {
    return res.status(400).json({
      error: {
        code: "INVALID_MONITOR_ID",
        message: "Monitor ID must be a valid UUID",
      },
    });
  }

  next();
}

monitorRouter.use(requireAuth);
monitorRouter.use(requireOrganizationMember);

monitorRouter.post(
  "/",
  async (
    req: Request<{ organizationId: string }>,
    res,
  ) => {
    const result = createMonitorSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid monitor data",
          details: result.error.flatten(),
        },
      });
    }

    const { organizationId } = req.params;

    const monitor = await prisma.monitor.create({
      data: {
        organizationId,
        ...result.data,
        nextCheckAt: new Date(),
      },
    });

    return res.status(201).json({
      data: {
        monitor,
      },
    });
  },
);

monitorRouter.get(
  "/",
  async (
    req: Request<{ organizationId: string }>,
    res,
  ) => {
    const { organizationId } = req.params;

    const monitors = await prisma.monitor.findMany({
      where: {
        organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        checks: {
          orderBy: {
            checkedAt: "desc",
          },
          take: 1,
        },
      },
    });

    return res.status(200).json({
      data: {
        monitors,
      },
    });
  },
);

monitorRouter.use(
  "/:monitorId",
  requireValidMonitorId,
);

monitorRouter.patch(
  "/:monitorId/active",
  async (
    req: Request<{
      organizationId: string;
      monitorId: string;
    }>,
    res,
  ) => {
    const { organizationId, monitorId } = req.params;

    const result = activeMonitorSchema.safeParse(
      req.body,
    );

    if (!result.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid active state",
          details: result.error.flatten(),
        },
      });
    }

    const { active } = result.data;

    const existingMonitor =
      await prisma.monitor.findFirst({
        where: {
          id: monitorId,
          organizationId,
        },
      });

    if (!existingMonitor) {
      return res.status(404).json({
        error: {
          code: "MONITOR_NOT_FOUND",
          message: "Monitor not found",
        },
      });
    }

    const monitor = await prisma.monitor.update({
      where: {
        id: monitorId,
      },
      data: {
        active,
      },
    });

    return res.status(200).json({
      data: {
        monitor,
      },
    });
  },
);

monitorRouter.delete(
  "/:monitorId",
  async (
    req: Request<{
      organizationId: string;
      monitorId: string;
    }>,
    res,
  ) => {
    const { organizationId, monitorId } = req.params;

    const existingMonitor =
      await prisma.monitor.findFirst({
        where: {
          id: monitorId,
          organizationId,
        },
      });

    if (!existingMonitor) {
      return res.status(404).json({
        error: {
          code: "MONITOR_NOT_FOUND",
          message: "Monitor not found",
        },
      });
    }

    await prisma.$transaction([
      prisma.incident.deleteMany({
        where: {
          monitorId,
        },
      }),

      prisma.monitorCheck.deleteMany({
        where: {
          monitorId,
        },
      }),

      prisma.monitor.delete({
        where: {
          id: monitorId,
        },
      }),
    ]);

    return res.status(204).send();
  },
);

monitorRouter.patch(
  "/:monitorId",
  async (
    req: Request<{
      organizationId: string;
      monitorId: string;
    }>,
    res,
  ) => {
    const { organizationId, monitorId } = req.params;

    const result = updateMonitorSchema.safeParse(
      req.body,
    );

    if (!result.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid monitor data",
          details: result.error.flatten(),
        },
      });
    }

    const existingMonitor =
      await prisma.monitor.findFirst({
        where: {
          id: monitorId,
          organizationId,
        },
      });

    if (!existingMonitor) {
      return res.status(404).json({
        error: {
          code: "MONITOR_NOT_FOUND",
          message: "Monitor not found",
        },
      });
    }

    const monitor = await prisma.monitor.update({
      where: {
        id: monitorId,
      },
      data: Object.fromEntries(
        Object.entries(result.data).filter(
          ([, value]) => value !== undefined,
        ),
      ),
    });

    return res.status(200).json({
      data: {
        monitor,
      },
    });
  },
);

monitorRouter.post(
  "/:monitorId/check",
  manualCheckLimiter,
  async (
    req: Request<{
      organizationId: string;
      monitorId: string;
    }>,
    res,
  ) => {
    const { organizationId, monitorId } = req.params;

    const monitor = await prisma.monitor.findFirst({
      where: {
        id: monitorId,
        organizationId,
      },
    });

    if (!monitor) {
      return res.status(404).json({
        error: {
          code: "MONITOR_NOT_FOUND",
          message: "Monitor not found",
        },
      });
    }

    const job = await enqueueMonitorCheck({
      monitorId: monitor.id,
    });

    return res.status(202).json({
      data: {
        job,
      },
    });
  },
);

monitorRouter.get(
  "/:monitorId/stats",
  async (
    req: Request<{
      organizationId: string;
      monitorId: string;
    }>,
    res,
  ) => {
    const { organizationId, monitorId } = req.params;

    const monitor = await prisma.monitor.findFirst({
      where: {
        id: monitorId,
        organizationId,
      },
    });

    if (!monitor) {
      return res.status(404).json({
        error: {
          code: "MONITOR_NOT_FOUND",
          message: "Monitor not found",
        },
      });
    }

    const stats = await getMonitorStats({
      monitorId: monitor.id,
    });

    return res.status(200).json({
      data: {
        stats,
      },
    });
  },
);

monitorRouter.get(
  "/:monitorId/history",
  async (
    req: Request<{
      organizationId: string;
      monitorId: string;
    }>,
    res,
  ) => {
    const { organizationId, monitorId } = req.params;

    const monitor = await prisma.monitor.findFirst({
      where: {
        id: monitorId,
        organizationId,
      },
    });

    if (!monitor) {
      return res.status(404).json({
        error: {
          code: "MONITOR_NOT_FOUND",
          message: "Monitor not found",
        },
      });
    }

    const history = await getMonitorHistory({
      monitorId: monitor.id,
    });

    return res.status(200).json({
      data: {
        history,
      },
    });
  },
);

export default monitorRouter;