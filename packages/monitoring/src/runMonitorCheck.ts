import { prisma } from "@pulseops/database";
import { evaluateIncidentState } from "./incidentEngine.js";
import { executeHttpCheck } from "./httpCheck.js";

type RunMonitorCheckInput = {
  monitorId: string;
  jobId?: string;
};

type IncidentOpenedNotificationInput = {
  incidentId: string;
  monitorName: string;
  monitorUrl: string;
  openedAt: Date;
};

type RunMonitorCheckDependencies = {
  executeCheck?: typeof executeHttpCheck;
  onIncidentOpened?: (
    input: IncidentOpenedNotificationInput,
  ) => Promise<void>;
};

export async function runMonitorCheck(
  { monitorId, jobId }: RunMonitorCheckInput,
  dependencies: RunMonitorCheckDependencies = {},
) {
  const executeCheck =
    dependencies.executeCheck ?? executeHttpCheck;

  if (jobId) {
    const existingCheck =
      await prisma.monitorCheck.findUnique({
        where: {
          jobId,
        },
      });

    if (existingCheck) {
      console.log(
        `Job ${jobId} has already been processed, skipping duplicate`,
      );

      return existingCheck;
    }
  }

  const monitor = await prisma.monitor.findUnique({
    where: {
      id: monitorId,
    },
  });

  if (!monitor) {
    throw new Error("Monitor not found");
  }

  const result = await executeCheck({
    url: monitor.url,
    method: monitor.method,
    timeoutMs: monitor.timeoutMs,
    expectedStatus: monitor.expectedStatus,
  });

  const check = await prisma.monitorCheck.create({
    data: {
      monitorId: monitor.id,
      jobId: jobId ?? null,
      success: result.success,
      statusCode: result.statusCode,
      responseTimeMs: result.responseTimeMs,
      errorType: result.errorType,
      errorMessage: result.errorMessage,
    },
  });

  const openIncident = await prisma.incident.findFirst({
    where: {
      monitorId: monitor.id,
      status: "OPEN",
    },
    orderBy: {
      startedAt: "desc",
    },
  });

  const incidentState = evaluateIncidentState({
    checkSuccess: result.success,
    consecutiveFailures:
      monitor.consecutiveFailures,
    consecutiveSuccesses:
      monitor.consecutiveSuccesses,
    incidentOpen: Boolean(openIncident),
  });

  const nextCheckAt = new Date(
    Date.now() + monitor.intervalSeconds * 1000,
  );

  await prisma.monitor.update({
    where: {
      id: monitor.id,
    },
    data: {
      consecutiveFailures:
        incidentState.consecutiveFailures,
      consecutiveSuccesses:
        incidentState.consecutiveSuccesses,
      nextCheckAt,
    },
  });

  if (incidentState.shouldOpenIncident) {
    const incident = await prisma.incident.create({
      data: {
        monitorId: monitor.id,
        status: "OPEN",
        reason:
          result.errorType ??
          `Monitor failed ${incidentState.consecutiveFailures} consecutive checks`,
      },
    });

    if (dependencies.onIncidentOpened) {
      await dependencies.onIncidentOpened({
        incidentId: incident.id,
        monitorName: monitor.name,
        monitorUrl: monitor.url,
        openedAt: incident.startedAt,
      });
    }
  }

  if (
    incidentState.shouldResolveIncident &&
    openIncident
  ) {
    await prisma.incident.update({
      where: {
        id: openIncident.id,
      },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
      },
    });
  }

  return check;
}