type MonitorCheck = {
  id: string;
  monitorId: string;
  success: boolean;
  statusCode: number | null;
  responseTimeMs: number | null;
  errorType: string | null;
  errorMessage: string | null;
  checkedAt: string;
};

type MonitorStatsProps = {
  stats?: {
    totalChecks: number;
    successfulChecks: number;
    failedChecks: number;
    uptimePercentage: number | null;
    averageResponseTimeMs: number | null;
    latestCheck: MonitorCheck | null;
  };
};

function MonitorStats({ stats }: MonitorStatsProps) {
  return (
    <div className="monitor-card__stats">
      <div className="monitor-stat">
        <span className="monitor-stat__label">
          Uptime
        </span>

        <strong className="monitor-stat__value">
          {stats?.uptimePercentage != null
            ? `${stats.uptimePercentage}%`
            : "—"}
        </strong>
      </div>

      <div className="monitor-stat">
        <span className="monitor-stat__label">
          Avg response
        </span>

        <strong className="monitor-stat__value">
          {stats?.averageResponseTimeMs != null
            ? `${stats.averageResponseTimeMs} ms`
            : "—"}
        </strong>
      </div>

      <div className="monitor-stat">
        <span className="monitor-stat__label">
          Successful
        </span>

        <strong className="monitor-stat__value">
          {stats?.successfulChecks ?? 0}
        </strong>
      </div>

      <div className="monitor-stat">
        <span className="monitor-stat__label">
          Failed
        </span>

        <strong className="monitor-stat__value">
          {stats?.failedChecks ?? 0}
        </strong>
      </div>

      <div className="monitor-stat">
        <span className="monitor-stat__label">
          Last checked
        </span>

        <strong className="monitor-stat__value">
          {stats?.latestCheck
            ? new Date(
                stats.latestCheck.checkedAt,
              ).toLocaleTimeString()
            : "Never"}
        </strong>
      </div>
    </div>
  );
}

export default MonitorStats;