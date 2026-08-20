import { useState } from "react";
import type { FormEvent } from "react";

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

type EditMonitorFormProps = {
  monitor: Monitor;
  organizationId: string;
  onUpdated: () => Promise<void>;
  onCancel: () => void;
};

function EditMonitorForm({
  monitor,
  organizationId,
  onUpdated,
  onCancel,
}: EditMonitorFormProps) {
  const [name, setName] = useState(monitor.name);
  const [url, setUrl] = useState(monitor.url);
  const [method, setMethod] = useState(monitor.method);
  const [intervalSeconds, setIntervalSeconds] = useState(
    String(monitor.intervalSeconds),
  );
  const [timeoutMs, setTimeoutMs] = useState(
    String(monitor.timeoutMs),
  );
  const [expectedStatus, setExpectedStatus] = useState(
    String(monitor.expectedStatus),
  );

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitor.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name,
            url,
            method,
            intervalSeconds: Number(intervalSeconds),
            timeoutMs: Number(timeoutMs),
            expectedStatus: Number(expectedStatus),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error?.message ?? "Could not update monitor");
        return;
      }

      await onUpdated();
    } catch {
      setError("Could not connect to the server");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Edit monitor</h3>

      <div>
        <label htmlFor={`edit-name-${monitor.id}`}>Name</label>
        <input
          id={`edit-name-${monitor.id}`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>

      <div>
        <label htmlFor={`edit-url-${monitor.id}`}>URL</label>
        <input
          id={`edit-url-${monitor.id}`}
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          required
        />
      </div>

      <div>
        <label htmlFor={`edit-method-${monitor.id}`}>Method</label>
        <select
          id={`edit-method-${monitor.id}`}
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="PATCH">PATCH</option>
          <option value="DELETE">DELETE</option>
          <option value="HEAD">HEAD</option>
        </select>
      </div>

      <div>
        <label htmlFor={`edit-interval-${monitor.id}`}>
          Interval (seconds)
        </label>
        <input
          id={`edit-interval-${monitor.id}`}
          type="number"
          min="30"
          max="86400"
          value={intervalSeconds}
          onChange={(event) =>
            setIntervalSeconds(event.target.value)
          }
          required
        />
      </div>

      <div>
        <label htmlFor={`edit-timeout-${monitor.id}`}>
          Timeout (ms)
        </label>
        <input
          id={`edit-timeout-${monitor.id}`}
          type="number"
          min="500"
          max="30000"
          value={timeoutMs}
          onChange={(event) => setTimeoutMs(event.target.value)}
          required
        />
      </div>

      <div>
        <label htmlFor={`edit-status-${monitor.id}`}>
          Expected status
        </label>
        <input
          id={`edit-status-${monitor.id}`}
          type="number"
          min="100"
          max="599"
          value={expectedStatus}
          onChange={(event) =>
            setExpectedStatus(event.target.value)
          }
          required
        />
      </div>

      {error && <p>{error}</p>}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save changes"}
      </button>

      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}

export default EditMonitorForm;