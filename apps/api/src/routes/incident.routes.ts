import { Router, type Request } from "express";

import { requireAuth } from "../middleware/requireAuth.js";
import { requireOrganizationMember } from "../middleware/requireOrganizationMember.js";
import {
  getOrganizationIncidents,
  getMonitorIncidents,
} from "../services/incident.service.js";

const incidentRouter = Router({
  mergeParams: true,
});

incidentRouter.use(requireAuth);
incidentRouter.use(requireOrganizationMember);


incidentRouter.get(
  "/",
  async (
    req: Request<{ organizationId: string }>,
    res,
  ) => {
  const { organizationId } = req.params;

  const incidents = await getOrganizationIncidents(
    organizationId,
  );

  return res.status(200).json({
    data: {
      incidents,
    },
  });
});


incidentRouter.get(
  "/monitor/:monitorId",
  async (
  req: Request<{
    organizationId: string;
    monitorId: string;
  }>,
  res,
) => {
    const { organizationId, monitorId } = req.params;

    const incidents = await getMonitorIncidents(
      organizationId,
      monitorId,
    );

    return res.status(200).json({
      data: {
        incidents,
      },
    });
  },
);


export default incidentRouter;