import type { AuditEntry } from "../types.ts";

export interface PredictiveRiskItem {
  id: string;
  horizonHours: number;
  airportCode: string;
  riskType: "CONVECTIVE_WEATHER" | "CREW_FATIGUE_WAVE" | "ATC_SLOT_CRUNCH";
  probabilityPct: number;
  estimatedExposureUsd: number;
  recommendedPrePosition: string;
}

const auditEntries: AuditEntry[] = [
  {
    id: "AUD-1001",
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    actor: "VECTRA TSN Engine",
    actionType: "SOLVE_COMPLETED",
    summary: "Baseline network health scan verified (36 active tails, 46 crew pairings, 132 legs)",
    details: "All rotations continuous; FAA Part 117 & EASA FTL rolling 7d/14d/28d caps nominal.",
  },
];

export function appendAuditEntry(
  entry: Omit<AuditEntry, "id" | "timestamp">
): AuditEntry {
  const full: AuditEntry = {
    id: `AUD-${1000 + auditEntries.length + 1}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  auditEntries.unshift(full);
  if (auditEntries.length > 100) auditEntries.pop();
  return full;
}

export function getAuditEntries(): AuditEntry[] {
  return auditEntries;
}

export function getPredictiveRiskRadar(): PredictiveRiskItem[] {
  return [
    {
      id: "PRED-1",
      horizonHours: 6,
      airportCode: "ORD",
      riskType: "CONVECTIVE_WEATHER",
      probabilityPct: 86,
      estimatedExposureUsd: 420000,
      recommendedPrePosition: "Stage spare A320neo N499VA + reserve crew CP-R01/R02 on hot standby at ORD Gate B18",
    },
    {
      id: "PRED-2",
      horizonHours: 14,
      airportCode: "JFK",
      riskType: "ATC_SLOT_CRUNCH",
      probabilityPct: 74,
      estimatedExposureUsd: 315000,
      recommendedPrePosition: "Protect B787-9 N799VA & transatlantic crew CP-R07 for LHR/FRA EU261 departure wave",
    },
    {
      id: "PRED-3",
      horizonHours: 24,
      airportCode: "DFW",
      riskType: "CREW_FATIGUE_WAVE",
      probabilityPct: 68,
      estimatedExposureUsd: 195000,
      recommendedPrePosition: "Relieve 3 DFW pairings exceeding 57h/7d duty before tomorrow's afternoon bank",
    },
    {
      id: "PRED-4",
      horizonHours: 42,
      airportCode: "LHR",
      riskType: "ATC_SLOT_CRUNCH",
      probabilityPct: 52,
      estimatedExposureUsd: 260000,
      recommendedPrePosition: "Pre-build 45m buffer on eastbound widebody departures to avoid LHR night curfew",
    },
  ];
}
