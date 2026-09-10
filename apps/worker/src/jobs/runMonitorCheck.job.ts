import { runMonitorCheck } from "@pulseops/monitoring";
import { sendIncidentOpenedEmail } from "../services/email.service.js";

export async function processMonitorCheckJob(
  monitorId: string,
  jobId: string,
) {
  console.log(
    `Running monitor check: ${monitorId} (job ${jobId})`,
  );

  const alertEmail = process.env.SES_ALERT_EMAIL;

  const check = await runMonitorCheck(
    {
      monitorId,
      jobId,
    },
    {
      onIncidentOpened: async ({
        incidentId,
        monitorName,
        monitorUrl,
        openedAt,
      }) => {
        if (!alertEmail) {
          console.warn(
            "SES_ALERT_EMAIL is not defined. Skipping incident email.",
          );
          return;
        }

        await sendIncidentOpenedEmail({
          to: alertEmail,
          incidentId,
          monitorName,
          monitorUrl,
          openedAt,
        });

        console.log(
          `Incident opened email sent for monitor ${monitorId}`,
        );
      },
    },
  );

  console.log(
    `Monitor check completed: ${monitorId} (${check.success ? "UP" : "DOWN"})`,
  );

  return check;
}