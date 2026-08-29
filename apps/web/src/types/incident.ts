export type Incident = {
  id: string;
  monitorId: string;
  status: "OPEN" | "RESOLVED";
  reason: string | null;
  startedAt: string;
  resolvedAt: string | null;
  createdAt: string;
  monitor: {
    id: string;
    name: string;
    url: string;
  };
};