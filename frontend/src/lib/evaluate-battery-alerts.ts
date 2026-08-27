/**
 * Pure battery alert state machine.
 * Uses frontend receipt time (nowMs), not simulator timestamps.
 */

export const LOW_BATTERY_THRESHOLD = 20;
export const CRITICAL_BATTERY_MS = 5 * 60 * 1000;

export interface RobotAlertState {
  lowBatterySince: number | null;
  lowBatteryAlertSent: boolean;
  criticalBatteryAlertSent: boolean;
}

export interface AlertTelemetry {
  robotId: string;
  batteryPercentage: number;
  isCharging: boolean;
}

export type BatteryAlertEventType = "low_battery" | "critical_battery";

export interface BatteryAlertEvent {
  type: BatteryAlertEventType;
  robotId: string;
  message: string;
}

export interface EvaluateResult {
  nextState: RobotAlertState;
  events: BatteryAlertEvent[];
}

export function createInitialAlertState(): RobotAlertState {
  return {
    lowBatterySince: null,
    lowBatteryAlertSent: false,
    criticalBatteryAlertSent: false,
  };
}

function resetState(): RobotAlertState {
  return createInitialAlertState();
}

export function evaluateBatteryAlerts(
  prev: RobotAlertState | undefined,
  robot: AlertTelemetry,
  nowMs: number,
): EvaluateResult {
  const state = prev ?? createInitialAlertState();
  const { robotId, batteryPercentage, isCharging } = robot;

  if (
    Number.isNaN(batteryPercentage) ||
    batteryPercentage >= LOW_BATTERY_THRESHOLD ||
    isCharging
  ) {
    const wasActive =
      state.lowBatterySince !== null ||
      state.lowBatteryAlertSent ||
      state.criticalBatteryAlertSent;
    return {
      nextState: wasActive ? resetState() : state,
      events: [],
    };
  }

  const next: RobotAlertState = { ...state };
  const events: BatteryAlertEvent[] = [];

  if (next.lowBatterySince === null) {
    next.lowBatterySince = nowMs;
  }

  if (!next.lowBatteryAlertSent) {
    events.push({
      type: "low_battery",
      robotId,
      message: `Robot ${robotId} is low battery!`,
    });
    next.lowBatteryAlertSent = true;
  }

  const elapsed = nowMs - (next.lowBatterySince ?? nowMs);
  if (elapsed >= CRITICAL_BATTERY_MS && !next.criticalBatteryAlertSent) {
    events.push({
      type: "critical_battery",
      robotId,
      message: `Robot ${robotId} will be shut down soon!`,
    });
    next.criticalBatteryAlertSent = true;
  }

  return { nextState: next, events };
}
