import { prisma } from "../lib/prisma.js";

type GetMonitorStatsInput = {
  monitorId: string;
};

export async function getMonitorStats({
  monitorId,
}: GetMonitorStatsInput) {
  const [totalChecks, successfulChecks, failedChecks, latestCheck, average] =
    await Promise.all([
      prisma.monitorCheck.count({
        where: {
          monitorId,
        },
      }),

      prisma.monitorCheck.count({
        where: {
          monitorId,
          success: true,
        },
      }),

      prisma.monitorCheck.count({
        where: {
          monitorId,
          success: false,
        },
      }),

      prisma.monitorCheck.findFirst({
        where: {
          monitorId,
        },
        orderBy: {
          checkedAt: "desc",
        },
      }),

      prisma.monitorCheck.aggregate({
        where: {
          monitorId,
          responseTimeMs: {
            not: null,
          },
        },
        _avg: {
          responseTimeMs: true,
        },
      }),
    ]);

  const uptimePercentage =
    totalChecks === 0
      ? null
      : (successfulChecks / totalChecks) * 100;

  return {
    totalChecks,
    successfulChecks,
    failedChecks,

    uptimePercentage:
      uptimePercentage === null
        ? null
        : Number(uptimePercentage.toFixed(2)),

    averageResponseTimeMs:
      average._avg.responseTimeMs === null
        ? null
        : Math.round(average._avg.responseTimeMs),

    latestCheck,
  };
}