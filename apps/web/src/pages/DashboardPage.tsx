import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import CreateMonitorForm from "../components/CreateMonitorForm";
import EditMonitorForm from "../components/EditMonitorForm";
import { apiRequest } from "../lib/api";

type Monitor = {
  id: string;
  name: string;
  url: string;
  method: string;
  intervalSeconds: number;
  timeoutMs: number;
  expectedStatus: number;
  active: boolean;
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

  const organizationId = user?.memberships[0]?.organization.id;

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

      setMonitors(data.data.monitors);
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

      await loadMonitors();
    } catch {
      setError("Could not connect to the server");
    }
  }

  return (
    <main>
      <h1>PulseOps Dashboard</h1>

      <p>Logged in as {user?.name}</p>
      <p>{user?.email}</p>

      <button type="button" onClick={handleLogout}>
        Log out
      </button>

      {error && <p>{error}</p>}

      {organizationId && (
        <CreateMonitorForm
          organizationId={organizationId}
          onCreated={loadMonitors}
        />
      )}

      <section>
        <h2>Monitors</h2>

        {isLoadingMonitors && <p>Loading monitors...</p>}

        {!isLoadingMonitors && monitors.length === 0 && (
          <p>No monitors yet.</p>
        )}

        {monitors.map((monitor) => (
          <article key={monitor.id}>
            <h3>{monitor.name}</h3>

            <p>{monitor.url}</p>

            <p>
              {monitor.method} · Expected {monitor.expectedStatus}
            </p>

            <p>Every {monitor.intervalSeconds} seconds</p>

            <p>Timeout: {monitor.timeoutMs} ms</p>

            <p>
              Status: {monitor.active ? "Active" : "Paused"}
            </p>

            <button
              type="button"
              onClick={() => void toggleMonitor(monitor)}
            >
              {monitor.active ? "Pause" : "Activate"}
            </button>

            <button
              type="button"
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
              onClick={() => void deleteMonitor(monitor)}
            >
              Delete
            </button>

            {editingMonitorId === monitor.id &&
              organizationId && (
                <EditMonitorForm
                  monitor={monitor}
                  organizationId={organizationId}
                  onUpdated={async () => {
                    await loadMonitors();
                    setEditingMonitorId(null);
                  }}
                  onCancel={() => setEditingMonitorId(null)}
                />
              )}
          </article>
        ))}
      </section>
    </main>
  );
}

export default DashboardPage;