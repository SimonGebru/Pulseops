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
    <section>
      <h2>Add monitor</h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="monitor-name">Name</label>
          <input
            id="monitor-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="monitor-url">URL</label>
          <input
            id="monitor-url"
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/health"
            required
          />
        </div>

        <div>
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

        <div>
          <label htmlFor="monitor-interval">Interval (seconds)</label>
          <input
            id="monitor-interval"
            type="number"
            min="30"
            max="86400"
            value={intervalSeconds}
            onChange={(event) => setIntervalSeconds(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="monitor-timeout">Timeout (ms)</label>
          <input
            id="monitor-timeout"
            type="number"
            min="500"
            max="30000"
            value={timeoutMs}
            onChange={(event) => setTimeoutMs(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="monitor-status">Expected status</label>
          <input
            id="monitor-status"
            type="number"
            min="100"
            max="599"
            value={expectedStatus}
            onChange={(event) => setExpectedStatus(event.target.value)}
            required
          />
        </div>

        {error && <p>{error}</p>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create monitor"}
        </button>
      </form>
    </section>
  );
}

export default CreateMonitorForm;