import bcrypt from "bcrypt";
import { prisma } from "../src/lib/prisma.js";

async function main() {
  const passwordHash = await bcrypt.hash("demo12345", 12);

  const demoUser = await prisma.user.upsert({
    where: {
      email: "demo@pulseops.local",
    },

    update: {
      passwordHash,
    },

    create: {
      name: "PulseOps Demo",
      email: "demo@pulseops.local",
      passwordHash,

      memberships: {
        create: {
          role: "OWNER",

          organization: {
            create: {
              name: "PulseOps Demo Organization",

              monitors: {
                create: {
                  name: "PulseOps API",
                  url: "http://localhost:3000/health",
                  method: "GET",
                  intervalSeconds: 60,
                  expectedStatus: 200,
                },
              },
            },
          },
        },
      },
    },

    include: {
      memberships: {
        include: {
          organization: {
            include: {
              monitors: true,
            },
          },
        },
      },
    },
  });

  console.dir(demoUser, {
    depth: null,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });