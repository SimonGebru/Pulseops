import { prisma } from "../lib/prisma.js";
import { executeHttpCheck } from "./httpCheck.service.js";

type RunMonitorCheckInput = {
  monitorId: string;
};

export async function runMonitorCheck({
  monitorId,
}: RunMonitorCheckInput) {
  const monitor = await prisma.monitor.findUnique({
    where: {
      id: monitorId,
    },
  });

  if (!monitor) {
    throw new Error("Monitor not found");
  }

  const result = await executeHttpCheck({
    url: monitor.url,
    method: monitor.method,
    timeoutMs: monitor.timeoutMs,
    expectedStatus: monitor.expectedStatus,
  });

  const check = await prisma.monitorCheck.create({
    data: {
      monitorId: monitor.id,
      success: result.success,
      statusCode: result.statusCode,
      responseTimeMs: result.responseTimeMs,
      errorType: result.errorType,
      errorMessage: result.errorMessage,
    },
  });

  return check;
}