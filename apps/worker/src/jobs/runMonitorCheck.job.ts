import { runMonitorCheck } from "@pulseops/monitoring";

export async function processMonitorCheckJob(
  monitorId: string,
  jobId: string,
) {
  console.log(
    `Running monitor check: ${monitorId} (job ${jobId})`,
  );

  const check = await runMonitorCheck({
    monitorId,
    jobId,
  });

  console.log(
    `Monitor check completed: ${monitorId} (${check.success ? "UP" : "DOWN"})`,
  );

  return check;
}