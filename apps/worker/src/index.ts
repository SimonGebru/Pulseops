import "dotenv/config";

import { prisma } from "@pulseops/database";

async function main() {
  console.log("PulseOps worker started");

  await prisma.$connect();

  console.log("Worker connected to database");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});