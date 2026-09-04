import "dotenv/config";

import { prisma } from "@pulseops/database";

import { scheduleDueMonitors } from "./services/scheduler.service.js";

async function main() {
  console.log("PulseOps scheduler started");

  await prisma.$connect();

  const result = await scheduleDueMonitors();

  console.log(
    `PulseOps scheduler finished: ${result.scheduledCount} monitor(s) scheduled`,
  );

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error("PulseOps scheduler failed", error);

  await prisma.$disconnect();

  process.exit(1);
});