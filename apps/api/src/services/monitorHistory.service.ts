import { prisma } from "../lib/prisma.js";

type GetMonitorHistoryInput = {
  monitorId: string;
  limit?: number;
};

export async function getMonitorHistory({
  monitorId,
  limit = 50,
}: GetMonitorHistoryInput) {
  const checks = await prisma.monitorCheck.findMany({
    where: {
      monitorId,
    },
    orderBy: {
      checkedAt: "desc",
    },
    take: limit,
  });

  return checks;
}