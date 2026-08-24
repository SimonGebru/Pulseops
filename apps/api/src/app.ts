import express from "express";
import cors from "cors";
import { prisma } from "./lib/prisma.js";
import cookieParser from "cookie-parser";

import authRouter from "./routes/auth.routes.js";
import organizationRouter from "./routes/organization.routes.js";
import monitorRouter from "./routes/monitor.routes.js";
import incidentRouter from "./routes/incident.routes.js";

const app = express();

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRouter);

app.use("/organizations", organizationRouter);

app.use(
  "/organizations/:organizationId/monitors",
  monitorRouter,
);

app.use(
  "/organizations/:organizationId/incidents",
  incidentRouter,
);

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "pulseops-api",
  });
});

app.get("/health/db", async (_req, res) => {
  try {
    const userCount = await prisma.user.count();

    res.json({
      status: "ok",
      database: "connected",
      users: userCount,
    });
  } catch {
    res.status(500).json({
      status: "error",
      database: "disconnected",
    });
  }
});

export default app;
