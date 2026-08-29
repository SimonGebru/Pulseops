import ResponseTimeChart from "./ResponseTimeChart";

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

type MonitorHistoryProps = {
  checks: MonitorCheck[];
};

function MonitorHistory({
  checks,
}: MonitorHistoryProps) {
  return (
    <div className="monitor-card__history">
      <div className="monitor-card__history-header">
        <h4>Check history</h4>

        <ResponseTimeChart checks={checks} />

        <span>
          {checks.length} checks
        </span>
      </div>

      {checks.length ? (
        <div className="history-list">
          {checks.map((check) => (
            <div
              className="history-item"
              key={check.id}
            >
              <span>
                {check.success ? "🟢" : "🔴"}
              </span>

              <strong>
                {check.statusCode
                  ? `HTTP ${check.statusCode}`
                  : check.errorType ?? "Failed"}
              </strong>

              <span>
                {check.responseTimeMs !== null
                  ? `${check.responseTimeMs} ms`
                  : "—"}
              </span>

              <span>
                {new Date(
                  check.checkedAt,
                ).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p>No history available.</p>
      )}
    </div>
  );
}

export default MonitorHistory;