import { describe, expect, it } from "vitest";

import { evaluateIncidentState } from "../services/incidentEngine.service.js";

describe("evaluateIncidentState", () => {
  it("increments consecutive failures and resets successes", () => {
    const result = evaluateIncidentState({
      checkSuccess: false,
      consecutiveFailures: 1,
      consecutiveSuccesses: 4,
      incidentOpen: false,
    });

    expect(result).toEqual({
      consecutiveFailures: 2,
      consecutiveSuccesses: 0,
      shouldOpenIncident: false,
      shouldResolveIncident: false,
    });
  });

  it("opens an incident after three consecutive failures", () => {
    const result = evaluateIncidentState({
      checkSuccess: false,
      consecutiveFailures: 2,
      consecutiveSuccesses: 0,
      incidentOpen: false,
    });

    expect(result.consecutiveFailures).toBe(3);
    expect(result.consecutiveSuccesses).toBe(0);
    expect(result.shouldOpenIncident).toBe(true);
    expect(result.shouldResolveIncident).toBe(false);
  });

  it("does not open another incident when one is already open", () => {
    const result = evaluateIncidentState({
      checkSuccess: false,
      consecutiveFailures: 5,
      consecutiveSuccesses: 0,
      incidentOpen: true,
    });

    expect(result.consecutiveFailures).toBe(6);
    expect(result.shouldOpenIncident).toBe(false);
    expect(result.shouldResolveIncident).toBe(false);
  });

  it("increments consecutive successes and resets failures", () => {
    const result = evaluateIncidentState({
      checkSuccess: true,
      consecutiveFailures: 4,
      consecutiveSuccesses: 0,
      incidentOpen: true,
    });

    expect(result).toEqual({
      consecutiveFailures: 0,
      consecutiveSuccesses: 1,
      shouldOpenIncident: false,
      shouldResolveIncident: false,
    });
  });

  it("resolves an open incident after two consecutive successes", () => {
    const result = evaluateIncidentState({
      checkSuccess: true,
      consecutiveFailures: 0,
      consecutiveSuccesses: 1,
      incidentOpen: true,
    });

    expect(result.consecutiveFailures).toBe(0);
    expect(result.consecutiveSuccesses).toBe(2);
    expect(result.shouldOpenIncident).toBe(false);
    expect(result.shouldResolveIncident).toBe(true);
  });

  it("does not resolve anything when no incident is open", () => {
    const result = evaluateIncidentState({
      checkSuccess: true,
      consecutiveFailures: 0,
      consecutiveSuccesses: 1,
      incidentOpen: false,
    });

    expect(result.consecutiveSuccesses).toBe(2);
    expect(result.shouldOpenIncident).toBe(false);
    expect(result.shouldResolveIncident).toBe(false);
  });

  it("does not open an incident before the failure threshold is reached", () => {
    const result = evaluateIncidentState({
      checkSuccess: false,
      consecutiveFailures: 1,
      consecutiveSuccesses: 0,
      incidentOpen: false,
    });

    expect(result.consecutiveFailures).toBe(2);
    expect(result.shouldOpenIncident).toBe(false);
  });

  it("does not resolve an incident before the recovery threshold is reached", () => {
    const result = evaluateIncidentState({
      checkSuccess: true,
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
      incidentOpen: true,
    });

    expect(result.consecutiveSuccesses).toBe(1);
    expect(result.shouldResolveIncident).toBe(false);
  });
});