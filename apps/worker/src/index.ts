import "dotenv/config";

import { prisma } from "@pulseops/database";

import { pollForMonitorCheckJobs } from "./queue/sqsConsumer.js";

async function main() {
  console.log("PulseOps worker started");

  await prisma.$connect();

  console.log("Worker connected to database");
  console.log("Worker ready for monitor check jobs");

  await pollForMonitorCheckJobs();
}

async function shutdown(signal: string) {
  console.log(`${signal} received, shutting down worker`);

  await prisma.$disconnect();

  process.exit(0);
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

main().catch(async (error) => {
  console.error(error);

  await prisma.$disconnect();

  process.exit(1);
});