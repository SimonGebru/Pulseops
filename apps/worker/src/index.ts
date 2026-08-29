import "dotenv/config";

import { prisma } from "@pulseops/database";

let keepAliveTimer: NodeJS.Timeout | undefined;

async function main() {
  console.log("PulseOps worker started");

  await prisma.$connect();

  console.log("Worker connected to database");
  console.log("Worker ready for monitor check jobs");

  // Temporary keep-alive until the worker gets a real queue consumer.
  keepAliveTimer = setInterval(() => {
    // Intentionally empty.
  }, 60_000);
}

async function shutdown(signal: string) {
  console.log(`${signal} received, shutting down worker`);

  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
  }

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