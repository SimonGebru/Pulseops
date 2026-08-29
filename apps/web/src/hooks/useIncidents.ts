import { useState } from "react";

import { apiRequest } from "../lib/api";

import type { Incident } from "../types/incident";


type UseIncidentsProps = {
  organizationId?: string;
};


export function useIncidents({
  organizationId,
}: UseIncidentsProps) {

  const [incidents, setIncidents] =
    useState<Incident[]>([]);



  async function loadIncidents() {

    if (!organizationId) {
      return;
    }


    try {

      const response = await apiRequest(
        `/organizations/${organizationId}/incidents`,
      );


      const data = await response.json();


      if (!response.ok) {
        return;
      }


      setIncidents(
        data.data.incidents as Incident[],
      );


    } catch {
      // Incident loading should not break dashboard
    }

  }



  return {
    incidents,
    loadIncidents,
  };

}