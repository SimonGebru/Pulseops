import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";

import CreateMonitorForm from "../components/CreateMonitorForm";
import IncidentList from "../components/IncidentList";
import MonitorCard from "../components/MonitorCard";

import { useMonitors } from "../hooks/useMonitors";
import { useIncidents } from "../hooks/useIncidents";

function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [error, setError] = useState("");

  const [editingMonitorId, setEditingMonitorId] = useState<string | null>(null);

  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null
  );

  const organizationId = user?.memberships[0]?.organization.id;

  const {
    monitors,
    latestChecks,
    monitorStats,
    monitorHistory,

    checkingMonitorId,
    isLoadingMonitors,

    loadMonitors,
    loadMonitorHistory,

    toggleMonitor,
    deleteMonitor,
    checkMonitorNow,
  } = useMonitors({
    organizationId,
  });

  const { incidents, loadIncidents } = useIncidents({
    organizationId,
  });

  useEffect(() => {
    if (!organizationId) {
      return;
    }

    void loadMonitors();
    void loadIncidents();
  }, [organizationId]);

  async function handleLogout() {
    setError("");

    try {
      await logout();

      navigate("/login", {
        replace: true,
      });
    } catch {
      setError("Could not log out");
    }
  }

  return (
    <main>
      <header className="page-header">
        <div>
          <p className="page-header__eyebrow">Overview</p>

          <h1 className="page-header__title">Dashboard</h1>

          <p className="page-header__description">
            Monitor your services, endpoints and uptime.
          </p>
        </div>

        <button className="button button--secondary" onClick={handleLogout}>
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

      <IncidentList incidents={incidents} />

      <section className="monitors-section">
        <div className="section-header">
          <div>
            <h2 className="section-header__title">Monitors</h2>

            <p className="section-header__description">
              Track the health and response time of your services.
            </p>
          </div>
        </div>

        {isLoadingMonitors && <p>Loading monitors...</p>}

        {monitors.map((monitor) => (
          <MonitorCard
            key={monitor.id}

            monitor={monitor}

            latestCheck={latestChecks[monitor.id]}

            stats={monitorStats[monitor.id]}

            history={monitorHistory[monitor.id]}

            isEditing={editingMonitorId === monitor.id}

            isHistoryOpen={expandedHistoryId === monitor.id}

            isChecking={checkingMonitorId === monitor.id}

            organizationId={organizationId!}

            onCheck={checkMonitorNow}

            onToggle={toggleMonitor}

            onDelete={deleteMonitor}

            onEditToggle={() =>
              setEditingMonitorId(
                editingMonitorId === monitor.id ? null : monitor.id
              )
            }

            onHistoryToggle={() => {
              const opening = expandedHistoryId !== monitor.id;

              setExpandedHistoryId(opening ? monitor.id : null);

              if (opening && !monitorHistory[monitor.id]) {
                void loadMonitorHistory(monitor.id);
              }
            }}

            onUpdated={async () => {
              await loadMonitors();

              setEditingMonitorId(null);
            }}

            onCancelEdit={() => setEditingMonitorId(null)}
          />
        ))}
      </section>
    </main>
  );
}

export default DashboardPage;
