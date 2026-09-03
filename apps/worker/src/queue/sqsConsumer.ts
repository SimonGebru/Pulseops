import {
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SQSClient,
} from "@aws-sdk/client-sqs";

import { processMonitorCheckJob } from "../jobs/runMonitorCheck.job.js";

const region = process.env.AWS_REGION;
const queueUrl = process.env.SQS_QUEUE_URL;

if (!region) {
  throw new Error("AWS_REGION is not defined");
}

if (!queueUrl) {
  throw new Error("SQS_QUEUE_URL is not defined");
}

const sqs = new SQSClient({
  region,
});

type MonitorCheckMessage = {
  monitorId: string;
};

export async function pollForMonitorCheckJobs() {
  console.log("Worker polling SQS for monitor check jobs");

  while (true) {
    const response = await sqs.send(
  new ReceiveMessageCommand({
    QueueUrl: queueUrl,
    MaxNumberOfMessages: 1,
    WaitTimeSeconds: 20,
    MessageSystemAttributeNames: [
      "ApproximateReceiveCount",
    ],
  }),
);

    const messages = response.Messages ?? [];

    for (const message of messages) {
      if (!message.Body) {
        continue;
      }

      const receiveCount = Number(
        message.Attributes?.ApproximateReceiveCount ?? "1",
      );

      console.log(
        `Processing SQS message ${message.MessageId ?? "unknown"} (attempt ${receiveCount})`,
      );

      try {
        const job = JSON.parse(
  message.Body,
) as MonitorCheckMessage;

if (!message.MessageId) {
  throw new Error("SQS message is missing MessageId");
}

await processMonitorCheckJob(
  job.monitorId,
  message.MessageId,
);

if (message.ReceiptHandle) {
  await sqs.send(
    new DeleteMessageCommand({
      QueueUrl: queueUrl,
      ReceiptHandle: message.ReceiptHandle,
    }),
  );

  console.log(
    `SQS message deleted: ${message.MessageId}`,
  );
}
      } catch (error) {
        console.error(
          `Failed to process monitor check job on attempt ${receiveCount}`,
          error,
        );
      }
    }
  }
}