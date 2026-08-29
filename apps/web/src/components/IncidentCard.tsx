type Incident = {
  id: string;
  monitorId: string;
  status: "OPEN" | "RESOLVED";
  reason: string | null;
  startedAt: string;
  resolvedAt: string | null;
  createdAt: string;
  monitor: {
    name: string;
    url: string;
  };
};

type IncidentCardProps = {
  incident: Incident;
};

function IncidentCard({ incident }: IncidentCardProps) {
  const isOpen = incident.status === "OPEN";

  return (
    <article className="incident-card">
      <div className="incident-card__header">
        <div>
          <h3>
            {incident.monitor.name}
          </h3>

          <p className="incident-card__url">
            {incident.monitor.url}
          </p>
        </div>

        <span
          className={
            isOpen
              ? "status-badge status-badge--down"
              : "status-badge status-badge--up"
          }
        >
          {incident.status}
        </span>
      </div>

      <div className="incident-card__details">
        <div>
          <span>
            Reason
          </span>

          <strong>
            {incident.reason ?? "Unknown"}
          </strong>
        </div>

        <div>
          <span>
            Started
          </span>

          <strong>
            {new Date(
              incident.startedAt,
            ).toLocaleString()}
          </strong>
        </div>

        {incident.resolvedAt && (
          <div>
            <span>
              Resolved
            </span>

            <strong>
              {new Date(
                incident.resolvedAt,
              ).toLocaleString()}
            </strong>
          </div>
        )}
      </div>
    </article>
  );
}

export default IncidentCard;