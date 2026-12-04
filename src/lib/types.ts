export type FleetType = "A320neo" | "B737-8" | "B787-9";

export interface Airport {
  code: string;
  name: string;
  city: string;
  region: "US" | "EU";
  isHub: boolean;
  lat: number;
  lon: number;
  /** Projected SVG coordinates on 1000x520 US/North-Atlantic map */
  svgX: number;
  svgY: number;
  mctDomesticMin: number;
  mctIntlMin: number;
  hourlySlotCapacity: number;
}

export interface MaintenanceWindow {
  startMin: number;
  endMin: number;
  airport: string;
  reason: string;
}

export interface Aircraft {
  id: string;
  tailNumber: string;
  fleetType: FleetType;
  capacity: number;
  homeBase: string;
  currentLocation: string;
  minTurnaroundMin: number;
  status: "ACTIVE" | "STANDBY" | "AOG" | "MAINTENANCE";
  maintenanceWindow: MaintenanceWindow | null;
}

export interface CrewPairing {
  id: string;
  captainName: string;
  foName: string;
  base: string;
  qualifications: FleetType[];
  isStandby: boolean;
  standbyAirport?: string;
  /** Operational minutes since 00:00 of active day when duty starts */
  dutyStartMin: number;
  restSinceLastDutyHours: number;
  /** Rolling cumulative duty / flight ledgers before today's legs */
  duty7dHours: number;
  duty14dHours: number;
  duty28dHours: number;
  flight28dHours: number;
  /** Maximum Flight Duty Period under FAA Part 117 / EASA FTL */
  maxFdpHours: number;
  assignedLegIds: string[];
}

export interface FlightLeg {
  id: string;
  flightNumber: string;
  origin: string;
  destination: string;
  schedDepMin: number;
  schedArrMin: number;
  blockMin: number;
  aircraftId: string;
  crewId: string;
  fleetType: FleetType;
  isInternational: boolean;
  distanceKm: number;
  paxBooked: number;
  capacity: number;
  status: "ON_TIME" | "DELAYED" | "CANCELLED" | "SWAPPED" | "FERRY";
  actualDepMin: number;
  actualArrMin: number;
  delayMin: number;
  isFerry?: boolean;
}

export interface PassengerPNR {
  pnr: string;
  leadName: string;
  partySize: number;
  fareClass: "FIRST" | "BUSINESS" | "ECONOMY";
  eliteTier: "PLATINUM" | "GOLD" | "NONE";
  itineraryLegIds: string[];
  origin: string;
  finalDestination: string;
  hasIntlConnection: boolean;
  eu261Eligible: boolean;
  eu261CompEur: number;
  specialNote?: string;
}

export type DisruptionType =
  | "WEATHER_CLOSURE"
  | "WEATHER_GDP"
  | "AOG_FAULT"
  | "CREW_UNAVAILABLE";

export interface DisruptionEvent {
  id: string;
  type: DisruptionType;
  title: string;
  description: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE";
  airportCode?: string;
  startMin: number;
  endMin: number;
  delayFactorMin?: number;
  slotReductionPct?: number;
  aircraftId?: string;
  crewId?: string;
}

export interface DisruptionScenario {
  id: string;
  name: string;
  tagline: string;
  events: DisruptionEvent[];
}

export interface CostWeights {
  delayPerMin: number;
  cancellationPenalty: number;
  crewOvertimePerHour: number;
  hotelVoucherPerPax: number;
  eu261Multiplier: number;
  paxDelayPerMin: number;
}

export const DEFAULT_COST_WEIGHTS: CostWeights = {
  delayPerMin: 85,
  cancellationPenalty: 24000,
  crewOvertimePerHour: 620,
  hotelVoucherPerPax: 240,
  eu261Multiplier: 1.0,
  paxDelayPerMin: 1.8,
};

export type ViolationRegulation =
  | "FAA_PART_117"
  | "EASA_FTL"
  | "ROTATION_CONTINUITY"
  | "TURNAROUND_MIN"
  | "AOG_CONFLICT"
  | "FLEET_TYPE"
  | "AIRPORT_CLOSURE"
  | "PAX_MCT"
  | "SEAT_CAPACITY";

export interface ConstraintViolation {
  id: string;
  severity: "HARD_ILLEGAL" | "SOFT_WARNING";
  regulation: ViolationRegulation;
  entityType: "CREW" | "AIRCRAFT" | "FLIGHT" | "PASSENGER";
  entityId: string;
  ruleCode: string;
  actualValue: string;
  limitValue: string;
  message: string;
}

export interface PaxRebookingAction {
  pnr: string;
  leadName: string;
  partySize: number;
  fareClass: "FIRST" | "BUSINESS" | "ECONOMY";
  eliteTier: "PLATINUM" | "GOLD" | "NONE";
  status: "PROTECTED" | "REBOOKED" | "STRANDED_OVERNIGHT";
  originalLegIds: string[];
  newLegIds: string[];
  origin: string;
  finalDestination: string;
  delayMinutes: number;
  familyKeptTogether: boolean;
  hotelVoucherIssued: boolean;
  mealVoucherIssued: boolean;
  compExposureUsd: number;
  notificationMessage: string;
}

export interface PlanMetrics {
  totalCostUsd: number;
  delayCostUsd: number;
  cancelCostUsd: number;
  crewOvertimeUsd: number;
  hotelVoucherUsd: number;
  regCompUsd: number;
  paxDelayUsd: number;
  totalDelayMin: number;
  cancelledFlights: number;
  aircraftSwaps: number;
  crewSwaps: number;
  reserveCrewsUsed: number;
  paxAffected: number;
  paxRebooked: number;
  paxStranded: number;
  onTimeRatePct: number;
  legalCrewPct: number;
}

export interface PlanLegChange {
  legId: string;
  flightNumber: string;
  route: string;
  type: "DELAY" | "TAIL_SWAP" | "CREW_SWAP" | "CANCEL" | "FERRY";
  detail: string;
}

export interface RecoveryPlan {
  id: string;
  name: string;
  strategyTag: string;
  summary: string;
  feasible: boolean;
  rank: number;
  expiresInMin: number;
  expiryReason: string;
  legs: FlightLeg[];
  violations: ConstraintViolation[];
  paxActions: PaxRebookingAction[];
  metrics: PlanMetrics;
  keyActions: string[];
  changesFromBaseline: PlanLegChange[];
}

export interface SolveResponse {
  scenarioId: string;
  solveTimeMs: number;
  baselineMetrics: PlanMetrics;
  disruptedUnrecoveredMetrics: PlanMetrics;
  feasiblePlans: RecoveryPlan[];
  rejectedPlans: RecoveryPlan[];
  disruptionEvents: DisruptionEvent[];
  tsnStats: {
    nodesBuilt: number;
    arcsEvaluated: number;
    candidateSchedulesTested: number;
  };
}

export interface WhatIfMutation {
  legId: string;
  newAircraftId?: string;
  newCrewId?: string;
  delayDeltaMin?: number;
  cancelled?: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  actionType:
    | "DISRUPTION_INJECTED"
    | "SOLVE_COMPLETED"
    | "PLAN_REJECTED"
    | "WHAT_IF_VALIDATED"
    | "PLAN_APPROVED"
    | "PAX_NOTIFIED";
  summary: string;
  details: string;
}

export interface NetworkSnapshot {
  airports: Airport[];
  aircraft: Aircraft[];
  crews: CrewPairing[];
  legs: FlightLeg[];
  pnrs: PassengerPNR[];
  scenarios: DisruptionScenario[];
}
