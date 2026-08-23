import { useState } from "react";
import type { FormEvent } from "react";

import { apiRequest } from "../lib/api";

type CreateMonitorFormProps = {
  organizationId: string;
  onCreated: () => Promise<void>;
};

function CreateMonitorForm({
  organizationId,
  onCreated,
}: CreateMonitorFormProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [method, setMethod] = useState("GET");
  const [intervalSeconds, setIntervalSeconds] = useState("60");
  const [timeoutMs, setTimeoutMs] = useState("5000");
  const [expectedStatus, setExpectedStatus] = useState("200");

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors`,
        {
          method: "POST",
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
        setError(data.error?.message ?? "Could not create monitor");
        return;
      }

      setName("");
      setUrl("");
      setMethod("GET");
      setIntervalSeconds("60");
      setTimeoutMs("5000");
      setExpectedStatus("200");

      await onCreated();
    } catch {
      setError("Could not connect to the server");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
  <section className="monitor-form-card">
    <div className="monitor-form-card__header">
      <div>
        <p className="monitor-form-card__eyebrow">Monitor setup</p>
        <h2 className="monitor-form-card__title">Add monitor</h2>
        <p className="monitor-form-card__description">
          Configure an endpoint for uptime monitoring.
        </p>
      </div>
    </div>

    <form className="monitor-form" onSubmit={handleSubmit}>
      <div className="form-field form-field--wide">
        <label htmlFor="monitor-name">Name</label>
        <input
          id="monitor-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Production API"
          required
        />
      </div>

      <div className="form-field form-field--wide">
        <label htmlFor="monitor-url">URL</label>
        <input
          id="monitor-url"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://api.example.com/health"
          required
        />
      </div>

      <div className="form-field">
        <label htmlFor="monitor-method">Method</label>
        <select
          id="monitor-method"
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

      <div className="form-field">
        <label htmlFor="monitor-interval">Interval</label>
        <input
          id="monitor-interval"
          type="number"
          min="30"
          max="86400"
          value={intervalSeconds}
          onChange={(event) =>
            setIntervalSeconds(event.target.value)
          }
          required
        />
        <span className="form-field__hint">Seconds</span>
      </div>

      <div className="form-field">
        <label htmlFor="monitor-timeout">Timeout</label>
        <input
          id="monitor-timeout"
          type="number"
          min="500"
          max="30000"
          value={timeoutMs}
          onChange={(event) => setTimeoutMs(event.target.value)}
          required
        />
        <span className="form-field__hint">Milliseconds</span>
      </div>

      <div className="form-field">
        <label htmlFor="monitor-status">Expected status</label>
        <input
          id="monitor-status"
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

      {error && (
        <p className="form-message form-message--error">
          {error}
        </p>
      )}

      <div className="monitor-form__actions">
        <button
          type="submit"
          className="button button--primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating..." : "Create monitor"}
        </button>
      </div>
    </form>
  </section>
);
}

export default CreateMonitorForm;