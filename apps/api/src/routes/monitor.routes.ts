import { Router } from "express";

import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireOrganizationMember } from "../middleware/requireOrganizationMember.js";
import {
  createMonitorSchema,
  updateMonitorSchema,
} from "../schemas/monitor.schema.js";

const monitorRouter = Router({
  mergeParams: true,
});

monitorRouter.use(requireAuth);
monitorRouter.use(requireOrganizationMember);

monitorRouter.post("/", async (req, res) => {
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
    },
  });

  return res.status(201).json({
    data: {
      monitor,
    },
  });
});

monitorRouter.get("/", async (req, res) => {
  const { organizationId } = req.params;

  const monitors = await prisma.monitor.findMany({
    where: {
      organizationId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return res.status(200).json({
    data: {
      monitors,
    },
  });
});
monitorRouter.patch("/:monitorId/active", async (req, res) => {
  const { organizationId, monitorId } = req.params;
  const { active } = req.body;

  if (typeof active !== "boolean") {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "active must be a boolean",
      },
    });
  }

  const existingMonitor = await prisma.monitor.findFirst({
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
});
monitorRouter.delete("/:monitorId", async (req, res) => {
  const { organizationId, monitorId } = req.params;

  const existingMonitor = await prisma.monitor.findFirst({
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
});

monitorRouter.patch("/:monitorId", async (req, res) => {
  const { organizationId, monitorId } = req.params;

  const result = updateMonitorSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid monitor data",
        details: result.error.flatten(),
      },
    });
  }

  const existingMonitor = await prisma.monitor.findFirst({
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
    data: result.data,
  });

  return res.status(200).json({
    data: {
      monitor,
    },
  });
});
export default monitorRouter;