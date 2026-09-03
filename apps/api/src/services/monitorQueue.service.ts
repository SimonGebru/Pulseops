import {
  SendMessageCommand,
  SQSClient,
} from "@aws-sdk/client-sqs";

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

type EnqueueMonitorCheckInput = {
  monitorId: string;
};

export async function enqueueMonitorCheck({
  monitorId,
}: EnqueueMonitorCheckInput) {
  const command = new SendMessageCommand({
    QueueUrl: queueUrl,
    MessageBody: JSON.stringify({
      monitorId,
    }),
  });

  const result = await sqs.send(command);

  return {
    messageId: result.MessageId,
  };
}