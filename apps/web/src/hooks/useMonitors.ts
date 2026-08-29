import { useState } from "react";

import { apiRequest } from "../lib/api";

import type {
  Monitor,
  MonitorCheck,
  MonitorStats,
} from "../types/monitor";

type UseMonitorsProps = {
  organizationId: string | undefined;
};

export function useMonitors({
  organizationId,
}: UseMonitorsProps) {
  const [monitors, setMonitors] = useState<Monitor[]>([]);

  const [latestChecks, setLatestChecks] = useState<
    Record<string, MonitorCheck>
  >({});

  const [monitorStats, setMonitorStats] = useState<
    Record<string, MonitorStats>
  >({});

  const [monitorHistory, setMonitorHistory] = useState<
    Record<string, MonitorCheck[]>
  >({});

  const [checkingMonitorId, setCheckingMonitorId] =
    useState<string | null>(null);

  const [isLoadingMonitors, setIsLoadingMonitors] =
    useState(true);


  async function loadMonitorStats(monitorId: string) {
    if (!organizationId) return;

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitorId}/stats`,
      );

      const data = await response.json();

      if (!response.ok) return;

      setMonitorStats((current) => ({
        ...current,
        [monitorId]: data.data.stats,
      }));
    } catch {}
  }


  async function loadMonitorHistory(monitorId: string) {
    if (!organizationId) return;

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitorId}/history`,
      );

      const data = await response.json();

      if (!response.ok) return;

      setMonitorHistory((current) => ({
        ...current,
        [monitorId]: data.data.history,
      }));
    } catch {}
  }


  async function loadMonitors() {
    if (!organizationId) return;

    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors`,
      );

      const data = await response.json();

      if (!response.ok) return;

      const loadedMonitors =
        data.data.monitors as Monitor[];

      setMonitors(loadedMonitors);


      const loadedLatestChecks: Record<
        string,
        MonitorCheck
      > = {};


      for (const monitor of loadedMonitors) {
        const latestCheck = monitor.checks[0];

        if (latestCheck) {
          loadedLatestChecks[monitor.id] =
            latestCheck;
        }
      }


      setLatestChecks(loadedLatestChecks);


      await Promise.all(
        loadedMonitors.map((monitor) =>
          loadMonitorStats(monitor.id),
        ),
      );

    } finally {
      setIsLoadingMonitors(false);
    }
  }


  async function toggleMonitor(
    monitor: Monitor,
  ) {
    if (!organizationId) return;

    await apiRequest(
      `/organizations/${organizationId}/monitors/${monitor.id}/active`,
      {
        method: "PATCH",
        body: JSON.stringify({
          active: !monitor.active,
        }),
      },
    );

    await loadMonitors();
  }


  async function deleteMonitor(
    monitor: Monitor,
  ) {
    if (!organizationId) return;

    const confirmed = window.confirm(
      `Delete "${monitor.name}"?`,
    );

    if (!confirmed) return;


    await apiRequest(
      `/organizations/${organizationId}/monitors/${monitor.id}`,
      {
        method: "DELETE",
      },
    );


    await loadMonitors();
  }


  async function checkMonitorNow(
    monitor: Monitor,
  ) {
    if (!organizationId) return;


    setCheckingMonitorId(monitor.id);


    try {
      const response = await apiRequest(
        `/organizations/${organizationId}/monitors/${monitor.id}/check`,
        {
          method: "POST",
        },
      );


      const data = await response.json();


      if (!response.ok) return;


      setLatestChecks((current) => ({
        ...current,
        [monitor.id]: data.data.check,
      }));


      await loadMonitorStats(
        monitor.id,
      );

    } finally {
      setCheckingMonitorId(null);
    }
  }


  return {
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
  };
}