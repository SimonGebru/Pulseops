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

export async function enqueueMonitorCheck(
  monitorId: string,
) {
  const result = await sqs.send(
    new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: JSON.stringify({
        monitorId,
      }),
    }),
  );

  return {
    messageId: result.MessageId,
  };
}