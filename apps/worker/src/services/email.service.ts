import {
  SESClient,
  SendEmailCommand,
} from "@aws-sdk/client-ses";

const region = process.env.AWS_REGION || "eu-north-1";
const fromEmail = process.env.SES_FROM_EMAIL;

if (!fromEmail) {
  throw new Error("SES_FROM_EMAIL is not defined");
}

const ses = new SESClient({ region });

type IncidentEmailInput = {
  to: string;
  monitorName: string;
  monitorUrl: string;
  incidentId: string;
  openedAt: Date;
};

export async function sendIncidentOpenedEmail({
  to,
  monitorName,
  monitorUrl,
  incidentId,
  openedAt,
}: IncidentEmailInput) {
  const command = new SendEmailCommand({
    Source: fromEmail,
    Destination: {
      ToAddresses: [to],
    },
    Message: {
      Subject: {
        Data: `PulseOps incident: ${monitorName} is down`,
        Charset: "UTF-8",
      },
      Body: {
        Text: {
          Charset: "UTF-8",
          Data: [
            `PulseOps detected an incident.`,
            ``,
            `Monitor: ${monitorName}`,
            `URL: ${monitorUrl}`,
            `Incident ID: ${incidentId}`,
            `Opened at: ${openedAt.toISOString()}`,
          ].join("\n"),
        },
      },
    },
  });

  await ses.send(command);
}