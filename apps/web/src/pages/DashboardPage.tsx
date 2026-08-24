import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import CreateMonitorForm from "../components/CreateMonitorForm";
import EditMonitorForm from "../components/EditMonitorForm";
import ResponseTimeChart from "../components/ResponseTimeChart";
import { apiRequest } from "../lib/api";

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

type MonitorStats = {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  uptimePercentage: number | null;
  averageResponseTimeMs: number | null;
  latestCheck: MonitorCheck | null;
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

type Incident = {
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

function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [error, setError] = useState("");
  const [isLoadingMonitors, setIsLoadingMonitors] = useState(true);

  const [editingMonitorId, setEditingMonitorId] = useState<
    string | null
  >(null);

  const [latestChecks, setLatestChecks] = useState<
    Record<string, MonitorCheck>
  >({});

  const [checkingMonitorId, setCheckingMonitorId] = useState<
    string | null
  >(null);

  const [monitorStats, setMonitorStats] = useState<
    Record<string, MonitorStats>
  >({});

  const [monitorHistory, setMonitorHistory] = useState<
  Record<string, MonitorCheck[]>
>({});

const [incidents, setIncidents] = useState<Incident[]>([]);

const [expandedHistoryId, setExpandedHistoryId] =
  useState<string | null>(null);

  const organizationId = user?.memberships[0]?.organization.id;

  async function loadMonitorStats(monitorId: string) {
    if (!organizationId) {
      return;
    }

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitorId}/stats`,
      );

      const data = await response.json();

      if (!response.ok) {
        return;
      }

      const stats = data.data.stats as MonitorStats;

      setMonitorStats((current) => ({
        ...current,
        [monitorId]: stats,
      }));
    } catch {
      // Stats failure should not break the main dashboard.
    }
  }

  async function loadMonitorHistory(monitorId: string) {
  if (!organizationId) {
    return;
  }

  try {
    const response = await apiRequest(
      `/organizations/${organizationId}/monitors/${monitorId}/history`,
    );

    const data = await response.json();

    if (!response.ok) {
      return;
    }

    setMonitorHistory((current) => ({
      ...current,
      [monitorId]: data.data.history as MonitorCheck[],
    }));
  } catch {
    // History failure should not break dashboard
  }
}
async function loadIncidents() {
  if (!organizationId) {
    return;
  }

  try {
    const response = await apiRequest(
      `/organizations/${organizationId}/incidents`,
    );

    const data = await response.json();
    console.log("INCIDENT RESPONSE:", data);

    if (!response.ok) {
      return;
    }

    setIncidents(data.data.incidents as Incident[]);
  } catch {
    // Incident loading should not break dashboard
  }
}

  async function loadMonitors() {
    if (!organizationId) {
      return;
    }

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors`,
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message ?? "Could not load monitors");
        return;
      }

      const loadedMonitors = data.data.monitors as Monitor[];

      setMonitors(loadedMonitors);

      const loadedLatestChecks: Record<string, MonitorCheck> = {};

      for (const monitor of loadedMonitors) {
        const latestCheck = monitor.checks[0];

        if (latestCheck) {
          loadedLatestChecks[monitor.id] = latestCheck;
        }
      }

      setLatestChecks(loadedLatestChecks);

      await Promise.all([
  ...loadedMonitors.map((monitor) =>
    loadMonitorStats(monitor.id),
  ),
  loadIncidents(),
]);
    } catch {
      setError("Could not connect to the server");
    } finally {
      setIsLoadingMonitors(false);
    }
  }

  useEffect(() => {
    void loadMonitors();
  }, [organizationId]);

  async function handleLogout() {
    setError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setError("Could not log out");
    }
  }

  async function toggleMonitor(monitor: Monitor) {
    if (!organizationId) {
      return;
    }

    setError("");

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitor.id}/active`,
        {
          method: "PATCH",
          body: JSON.stringify({
            active: !monitor.active,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error?.message ?? "Could not update monitor",
        );
        return;
      }

      await loadMonitors();
    } catch {
      setError("Could not connect to the server");
    }
  }

  async function deleteMonitor(monitor: Monitor) {
    if (!organizationId) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${monitor.name}"?`,
    );

    if (!confirmed) {
      return;
    }

    setError("");

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitor.id}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        setError("Could not delete monitor");
        return;
      }

      if (editingMonitorId === monitor.id) {
        setEditingMonitorId(null);
      }

      setLatestChecks((current) => {
        const next = { ...current };
        delete next[monitor.id];
        return next;
      });

      setMonitorStats((current) => {
        const next = { ...current };
        delete next[monitor.id];
        return next;
      });
      setMonitorHistory((current) => {
  const next = { ...current };
  delete next[monitor.id];
  return next;
});

if (expandedHistoryId === monitor.id) {
  setExpandedHistoryId(null);
}
      await loadMonitors();
    } catch {
      setError("Could not connect to the server");
    }
  }

  async function checkMonitorNow(monitor: Monitor) {
    if (!organizationId) {
      return;
    }

    setError("");
    setCheckingMonitorId(monitor.id);

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitor.id}/check`,
        {
          method: "POST",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error?.message ?? "Could not check monitor",
        );
        return;
      }

      const check = data.data.check as MonitorCheck;

      setLatestChecks((current) => ({
        ...current,
        [monitor.id]: check,
      }));

      await loadMonitorStats(monitor.id);
    } catch {
      setError("Could not connect to the server");
    } finally {
      setCheckingMonitorId(null);
    }
  }

  return (
    <main>
      <header className="page-header">
        <div>
          <p className="page-header__eyebrow">Overview</p>

          <h1 className="page-header__title">
            Dashboard
          </h1>

          <p className="page-header__description">
            Monitor your services, endpoints and uptime.
          </p>
        </div>

        <button
          type="button"
          className="button button--secondary"
          onClick={handleLogout}
        >
          Log out
        </button>
      </header>

      {error && <p>{error}</p>}

      {organizationId && (
  <CreateMonitorForm
    organizationId={organizationId}
    onCreated={loadMonitors}
  />
)}

{incidents.length > 0 && (
  <section className="incidents-section">
    <div className="section-header">
      <div>
        <h2 className="section-header__title">
          Active incidents
        </h2>

        <p className="section-header__description">
          Problems detected on your monitored services.
        </p>
      </div>
    </div>

    <div className="incidents-list">
      {incidents.map((incident) => (
        <article
          className="incident-card"
          key={incident.id}
        >
          <div className="incident-card__header">
            <h3>
  {incident.monitor.name}
</h3>

            <span className="status-badge status-badge--down">
              {incident.status}
            </span>
          </div>

          <div className="incident-card__details">
            <p>
              Reason:{" "}
              {incident.reason ?? "Unknown"}
            </p>

            <p>
              Started:{" "}
              {new Date(
                incident.startedAt,
              ).toLocaleString()}
            </p>

            {incident.resolvedAt && (
              <p>
                Resolved:{" "}
                {new Date(
                  incident.resolvedAt,
                ).toLocaleString()}
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  </section>
)}

      <section className="monitors-section">
        <div className="section-header">
          <div>
            <h2 className="section-header__title">
              Monitors
            </h2>

            <p className="section-header__description">
              Track the health and response time of your services.
            </p>
          </div>
        </div>

        {isLoadingMonitors && <p>Loading monitors...</p>}

        {!isLoadingMonitors && monitors.length === 0 && (
          <p>No monitors yet.</p>
        )}

        {monitors.map((monitor) => {
          const latestCheck = latestChecks[monitor.id];
          const stats = monitorStats[monitor.id];

          return (
            <article
              className="monitor-card"
              key={monitor.id}
            >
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
                    type="button"
                    className="button button--primary"
                    onClick={() =>
                      void checkMonitorNow(monitor)
                    }
                    disabled={
                      checkingMonitorId === monitor.id
                    }
                  >
                    {checkingMonitorId === monitor.id
                      ? "Checking..."
                      : "Check now"}
                  </button>

                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() =>
                      void toggleMonitor(monitor)
                    }
                  >
                    {monitor.active ? "Pause" : "Activate"}
                  </button>

                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() =>
                      setEditingMonitorId(
                        editingMonitorId === monitor.id
                          ? null
                          : monitor.id,
                      )
                    }
                  >
                    {editingMonitorId === monitor.id
                      ? "Close edit"
                      : "Edit"}
                  </button>
                      <button
  type="button"
  className="button button--secondary"
  onClick={() => {
    const isOpening = expandedHistoryId !== monitor.id;

    setExpandedHistoryId(
      isOpening ? monitor.id : null,
    );

    if (
      isOpening &&
      !monitorHistory[monitor.id]
    ) {
      void loadMonitorHistory(monitor.id);
    }
  }}
>
  {expandedHistoryId === monitor.id
    ? "Close history"
    : "History"}
</button>
                  <button
                    type="button"
                    className="button button--danger"
                    onClick={() =>
                      void deleteMonitor(monitor)
                    }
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
              {expandedHistoryId === monitor.id && (
                
  <div className="monitor-card__history">
    <div className="monitor-card__history-header">
      <h4>Check history</h4>
                <ResponseTimeChart
  checks={
    monitorHistory[monitor.id] ?? []
  }
/>
      <span>
        {monitorHistory[monitor.id]?.length ?? 0} checks
      </span>
    </div>

    {monitorHistory[monitor.id]?.length ? (
      <div className="history-list">
        {monitorHistory[monitor.id].map((check) => (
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
)}
              {editingMonitorId === monitor.id &&
                organizationId && (
                  <div className="monitor-card__edit">
                    <EditMonitorForm
                      monitor={monitor}
                      organizationId={organizationId}
                      onUpdated={async () => {
                        await loadMonitors();
                        setEditingMonitorId(null);
                      }}
                      onCancel={() =>
                        setEditingMonitorId(null)
                      }
                    />
                  </div>
                )}
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default DashboardPage;