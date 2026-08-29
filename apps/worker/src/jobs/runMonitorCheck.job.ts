import { runMonitorCheck } from "@pulseops/monitoring";

export async function processMonitorCheckJob(
  monitorId: string,
) {
  console.log(`Running monitor check: ${monitorId}`);

  const check = await runMonitorCheck({
    monitorId,
  });

  console.log(
    `Monitor check completed: ${monitorId} (${check.success ? "UP" : "DOWN"})`,
  );

  return check;
}