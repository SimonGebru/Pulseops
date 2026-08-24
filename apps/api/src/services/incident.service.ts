import { prisma } from "../lib/prisma.js";

export async function getOrganizationIncidents(
  organizationId: string,
) {
  return prisma.incident.findMany({
    where: {
      monitor: {
        organizationId,
      },
    },
    include: {
      monitor: {
        select: {
          id: true,
          name: true,
          url: true,
        },
      },
    },
    orderBy: {
      startedAt: "desc",
    },
  });
}

export async function getMonitorIncidents(
  organizationId: string,
  monitorId: string,
) {
  return prisma.incident.findMany({
    where: {
      monitorId,
      monitor: {
        organizationId,
      },
    },
    include: {
      monitor: {
        select: {
          id: true,
          name: true,
          url: true,
        },
      },
    },
    orderBy: {
      startedAt: "desc",
    },
  });
}