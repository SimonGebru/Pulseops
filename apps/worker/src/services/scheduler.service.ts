import { prisma } from "@pulseops/database";

import { enqueueMonitorCheck } from "../queue/sqsProducer.js";

export async function getDueMonitors() {
  const now = new Date();

  return prisma.monitor.findMany({
    where: {
      active: true,
      OR: [
        {
          nextCheckAt: null,
        },
        {
          nextCheckAt: {
            lte: now,
          },
        },
      ],
    },
    orderBy: {
      nextCheckAt: "asc",
    },
  });
}

export async function scheduleDueMonitors() {
  const monitors = await getDueMonitors();

  console.log(
    `Scheduler found ${monitors.length} due monitor(s)`,
  );

  for (const monitor of monitors) {
    const job = await enqueueMonitorCheck(monitor.id);

    console.log(
      `Scheduled monitor ${monitor.id} as SQS job ${job.messageId ?? "unknown"}`,
    );
  }

  return {
    scheduledCount: monitors.length,
  };
}