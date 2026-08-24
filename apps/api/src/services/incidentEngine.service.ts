type IncidentStateInput = {
  checkSuccess: boolean;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  incidentOpen: boolean;
};

type IncidentStateResult = {
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  shouldOpenIncident: boolean;
  shouldResolveIncident: boolean;
};

const FAILURE_THRESHOLD = 3;
const RECOVERY_THRESHOLD = 2;

export function evaluateIncidentState(
  input: IncidentStateInput,
): IncidentStateResult {
  if (input.checkSuccess) {
    const consecutiveSuccesses =
      input.consecutiveSuccesses + 1;

    return {
      consecutiveFailures: 0,
      consecutiveSuccesses,
      shouldOpenIncident: false,
      shouldResolveIncident:
        input.incidentOpen &&
        consecutiveSuccesses >= RECOVERY_THRESHOLD,
    };
  }

  const consecutiveFailures =
    input.consecutiveFailures + 1;

  return {
    consecutiveFailures,
    consecutiveSuccesses: 0,
    shouldOpenIncident:
      !input.incidentOpen &&
      consecutiveFailures >= FAILURE_THRESHOLD,
    shouldResolveIncident: false,
  };
}