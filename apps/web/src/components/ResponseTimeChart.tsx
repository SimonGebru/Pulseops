import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type MonitorCheck = {
  id: string;
  responseTimeMs: number | null;
  checkedAt: string;
};

type Props = {
  checks: MonitorCheck[];
};

function ResponseTimeChart({
  checks,
}: Props) {
  const data = [...checks]
    .reverse()
    .filter(
      (check) =>
        check.responseTimeMs !== null,
    )
    .map((check) => ({
      time: new Date(
        check.checkedAt,
      ).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      response:
        check.responseTimeMs,
    }));

  if (!data.length) {
    return (
      <p>
        No response data available.
      </p>
    );
  }

  return (
    <div style={{ width: "100%", height: 250 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis dataKey="time" />

          <YAxis />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="response"
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ResponseTimeChart;