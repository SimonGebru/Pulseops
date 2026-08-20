import "dotenv/config";

import app from "./app.js";
import { prisma } from "./lib/prisma.js";

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`PulseOps API running on http://localhost:${PORT}`);
});

async function shutdown() {
  console.log("\nShutting down PulseOps API...");

  server.close(async () => {
    await prisma.$disconnect();

    console.log("PulseOps API stopped.");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
