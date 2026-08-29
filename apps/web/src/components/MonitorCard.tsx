import EditMonitorForm from "./EditMonitorForm";
import MonitorStats from "./MonitorStats";
import MonitorHistory from "./MonitorHistory";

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

type Monitor = {
  id: string;
  name: string;
  url: string;
  method: string;
  intervalSeconds: number;
  timeoutMs: number;
  expectedStatus: number;
  active: boolean;
  checks: MonitorCheck[];
};

type MonitorStatsType = {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  uptimePercentage: number | null;
  averageResponseTimeMs: number | null;
  latestCheck: MonitorCheck | null;
};

type MonitorCardProps = {
  monitor: Monitor;
  latestCheck?: MonitorCheck;
  stats?: MonitorStatsType;
  history?: MonitorCheck[];

  isEditing: boolean;
  isHistoryOpen: boolean;
  isChecking: boolean;

  organizationId: string;

  onCheck: (monitor: Monitor) => void;
  onToggle: (monitor: Monitor) => void;
  onDelete: (monitor: Monitor) => void;

  onEditToggle: () => void;
  onHistoryToggle: () => void;

  onUpdated: () => Promise<void>;
  onCancelEdit: () => void;
};

function MonitorCard({
  monitor,
  latestCheck,
  stats,
  history = [],

  isEditing,
  isHistoryOpen,
  isChecking,

  organizationId,

  onCheck,
  onToggle,
  onDelete,

  onEditToggle,
  onHistoryToggle,

  onUpdated,
  onCancelEdit,
}: MonitorCardProps) {
  return (
    <article className="monitor-card">
      <div className="monitor-card__header">
        <div>
          <div className="monitor-card__title-row">
            <h3 className="monitor-card__title">
              {monitor.name}
            </h3>

            {!monitor.active ? (
              <span className="status-badge status-badge--paused">
                PAUSED
              </span>
            ) : latestCheck ? (
              <span
                className={`status-badge ${
                  latestCheck.success
                    ? "status-badge--up"
                    : "status-badge--down"
                }`}
              >
                {latestCheck.success ? "UP" : "DOWN"}
              </span>
            ) : (
              <span className="status-badge status-badge--unknown">
                NOT CHECKED
              </span>
            )}
          </div>

          <p className="monitor-card__url">
            {monitor.url}
          </p>
        </div>


        <div className="monitor-card__actions">
          <button
            className="button button--primary"
            onClick={() => onCheck(monitor)}
            disabled={isChecking}
          >
            {isChecking ? "Checking..." : "Check now"}
          </button>

          <button
            className="button button--secondary"
            onClick={() => onToggle(monitor)}
          >
            {monitor.active ? "Pause" : "Activate"}
          </button>

          <button
            className="button button--secondary"
            onClick={onEditToggle}
          >
            {isEditing ? "Close edit" : "Edit"}
          </button>

          <button
            className="button button--secondary"
            onClick={onHistoryToggle}
          >
            {isHistoryOpen
              ? "Close history"
              : "History"}
          </button>

          <button
            className="button button--danger"
            onClick={() => onDelete(monitor)}
          >
            Delete
          </button>
        </div>
      </div>


      <div className="monitor-card__meta">

        <div className="monitor-meta">
          <span className="monitor-meta__label">
            Method
          </span>

          <span className="monitor-meta__value">
            {monitor.method}
          </span>
        </div>


        <div className="monitor-meta">
          <span className="monitor-meta__label">
            Expected
          </span>

          <span className="monitor-meta__value">
            HTTP {monitor.expectedStatus}
          </span>
        </div>


        <div className="monitor-meta">
          <span className="monitor-meta__label">
            Interval
          </span>

          <span className="monitor-meta__value">
            {monitor.intervalSeconds}s
          </span>
        </div>


        <div className="monitor-meta">
          <span className="monitor-meta__label">
            Timeout
          </span>

          <span className="monitor-meta__value">
            {monitor.timeoutMs} ms
          </span>
        </div>


        <div className="monitor-meta">
          <span className="monitor-meta__label">
            Response
          </span>

          <span className="monitor-meta__value">
            {latestCheck?.responseTimeMs != null
              ? `${latestCheck.responseTimeMs} ms`
              : "—"}
          </span>
        </div>

      </div>


      <MonitorStats stats={stats} />


      {latestCheck && (
        <div
          className={`monitor-card__check ${
            latestCheck.success
              ? "monitor-card__check--success"
              : "monitor-card__check--error"
          }`}
        >

          <div className="monitor-card__check-header">
            <span className="monitor-meta__label">
              Latest check
            </span>

            <span
              className={`status-badge ${
                latestCheck.success
                  ? "status-badge--up"
                  : "status-badge--down"
              }`}
            >
              {latestCheck.success ? "UP" : "DOWN"}
            </span>
          </div>


          <div className="monitor-card__check-details">
            <strong>
              {latestCheck.statusCode !== null
                ? `HTTP ${latestCheck.statusCode}`
                : latestCheck.errorType ??
                  "Request failed"}
            </strong>

            {latestCheck.responseTimeMs !== null && (
              <span>
                {latestCheck.responseTimeMs} ms
              </span>
            )}
          </div>


          {latestCheck.errorMessage && (
            <p className="monitor-card__error">
              {latestCheck.errorMessage}
            </p>
          )}

        </div>
      )}


      {isHistoryOpen && (
        <MonitorHistory checks={history} />
      )}


      {isEditing && (
        <div className="monitor-card__edit">
          <EditMonitorForm
            monitor={monitor}
            organizationId={organizationId}
            onUpdated={onUpdated}
            onCancel={onCancelEdit}
          />
        </div>
      )}

    </article>
  );
}

export default MonitorCard;