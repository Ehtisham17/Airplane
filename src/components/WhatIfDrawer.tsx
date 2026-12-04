"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Play,
  RotateCcw,
  Sliders,
  X,
} from "lucide-react";
import { formatMinutesToHHMM } from "@/lib/data/network";
import type {
  Aircraft,
  CostWeights,
  CrewPairing,
  DisruptionEvent,
  FlightLeg,
  RecoveryPlan,
} from "@/lib/types";

interface WhatIfDrawerProps {
  selectedLeg: FlightLeg | null;
  currentPlan: RecoveryPlan;
  aircraft: Aircraft[];
  crews: CrewPairing[];
  disruptions: DisruptionEvent[];
  weights: CostWeights;
  onClose: () => void;
  onApplySimulatedPlan: (simPlan: RecoveryPlan) => void;
}

export default function WhatIfDrawer({
  selectedLeg,
  currentPlan,
  aircraft,
  crews,
  disruptions,
  weights,
  onClose,
  onApplySimulatedPlan,
}: WhatIfDrawerProps) {
  const [newAircraftId, setNewAircraftId] = useState("");
  const [newCrewId, setNewCrewId] = useState("");
  const [delayDeltaMin, setDelayDeltaMin] = useState(0);
  const [cancelled, setCancelled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [simResult, setSimResult] = useState<{
    plan: RecoveryPlan;
    evalTimeMs: number;
  } | null>(null);

  useEffect(() => {
    if (!selectedLeg) return;
    setNewAircraftId(selectedLeg.aircraftId);
    setNewCrewId(selectedLeg.crewId);
    setDelayDeltaMin(0);
    setCancelled(selectedLeg.status === "CANCELLED");
    setSimResult(null);
  }, [selectedLeg]);

  if (!selectedLeg) return null;

  const runSimulation = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legs: currentPlan.legs,
          disruptions,
          weights,
          mutations: [
            {
              legId: selectedLeg.id,
              newAircraftId,
              newCrewId,
              delayDeltaMin,
              cancelled,
            },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSimResult(data);
      }
    } finally {
      setLoading(false);
    }
  };

  const compatibleAircraft = aircraft.filter(
    (a) => a.fleetType === selectedLeg.fleetType || a.id === selectedLeg.aircraftId
  );
  const compatibleCrews = crews.filter(
    (c) =>
      c.qualifications.includes(selectedLeg.fleetType) || c.id === selectedLeg.crewId
  );

  const costDelta = simResult
    ? simResult.plan.metrics.totalCostUsd - currentPlan.metrics.totalCostUsd
    : 0;

  return (
    <div className="rounded-xl border border-sky-500/40 bg-[#0A1322] p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-sky-400" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-300">
              Controller What-If Simulator
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-200">
              {selectedLeg.flightNumber} · {selectedLeg.origin}→{selectedLeg.destination}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            Sched {formatMinutesToHHMM(selectedLeg.schedDepMin)}–
            {formatMinutesToHHMM(selectedLeg.schedArrMin)} · Current{" "}
            {formatMinutesToHHMM(selectedLeg.actualDepMin)}–
            {formatMinutesToHHMM(selectedLeg.actualArrMin)} · {selectedLeg.paxBooked} pax (
            {selectedLeg.fleetType})
          </p>
        </div>

        <button
          onClick={onClose}
          className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          aria-label="Close What-If Simulator"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Controls Grid */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Assign Tail ({selectedLeg.fleetType})
          </label>
          <select
            value={newAircraftId}
            onChange={(e) => setNewAircraftId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#060B14] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            {compatibleAircraft.map((ac) => (
              <option key={ac.id} value={ac.id}>
                {ac.tailNumber} ({ac.status} @ {ac.currentLocation})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Assign Crew Pairing
          </label>
          <select
            value={newCrewId}
            onChange={(e) => setNewCrewId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#060B14] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            {compatibleCrews.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · {c.duty7dHours.toFixed(1)}h/7d{" "}
                {c.isStandby ? `(RSV @ ${c.standbyAirport})` : `(${c.base})`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Departure Shift (min): {delayDeltaMin >= 0 ? `+${delayDeltaMin}m` : `${delayDeltaMin}m`}
          </label>
          <div className="mt-1 flex items-center gap-1.5">
            {[-30, 0, 30, 60, 120].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDelayDeltaMin(d)}
                className={`flex-1 rounded-md border py-2 font-mono text-[11px] transition ${
                  delayDeltaMin === d
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-slate-700 bg-[#060B14] text-slate-400 hover:text-slate-200"
                }`}
              >
                {d === 0 ? "0m" : d > 0 ? `+${d}` : d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Leg Status & Re-Validate
          </label>
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={() => setCancelled(!cancelled)}
              className={`rounded-lg border px-2.5 py-2 font-mono text-xs transition ${
                cancelled
                  ? "border-rose-500/60 bg-rose-500/20 text-rose-200"
                  : "border-slate-700 bg-[#060B14] text-slate-300"
              }`}
            >
              {cancelled ? "Cancelled" : "Active"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={runSimulation}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 font-mono text-xs font-semibold text-slate-950 hover:bg-sky-400 transition disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {loading ? "Checking..." : "Test Legality"}
            </button>
          </div>
        </div>
      </div>

      {/* Live Validation Result */}
      {simResult && (
        <div
          className={`mt-4 rounded-xl border p-3.5 ${
            simResult.plan.feasible
              ? "border-emerald-500/40 bg-emerald-950/20"
              : "border-rose-500/45 bg-rose-950/25"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {simResult.plan.feasible ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-400" />
              )}
              <span
                className={`font-mono text-xs font-bold ${
                  simResult.plan.feasible ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {simResult.plan.feasible
                  ? "JOINT LEGALITY PASSED (100% FAA 117 / EASA FTL / TSN VALID)"
                  : `BLOCKED — ${simResult.plan.violations.length} HARD VIOLATION(S)`}
              </span>
              <span className="flex items-center gap-1 rounded bg-black/35 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                <Cpu className="h-3 w-3 text-sky-400" /> {simResult.evalTimeMs}ms
              </span>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
              <span className="text-slate-300">
                New Cost: ${simResult.plan.metrics.totalCostUsd.toLocaleString("en-US")}
              </span>
              <span
                className={
                  costDelta <= 0 ? "text-emerald-400" : "text-amber-300"
                }
              >
                ({costDelta >= 0 ? "+" : ""}${costDelta.toLocaleString("en-US")})
              </span>
            </div>
          </div>

          {simResult.plan.violations.length > 0 && (
            <div className="mt-2.5 space-y-1.5">
              {simResult.plan.violations.map((v) => (
                <div
                  key={v.id}
                  className="rounded-lg border border-rose-500/30 bg-black/40 px-3 py-2 font-mono text-[11px] text-rose-200"
                >
                  <span className="mr-2 rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                    {v.ruleCode}
                  </span>
                  {v.message}
                </div>
              ))}
            </div>
          )}

          {simResult.plan.feasible && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-500/20 pt-2.5">
              <span className="font-mono text-[11px] text-slate-300">
                Pax Stranded: {simResult.plan.metrics.paxStranded} · Rebooked:{" "}
                {simResult.plan.metrics.paxRebooked} · On-Time:{" "}
                {simResult.plan.metrics.onTimeRatePct}%
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSimResult(null)}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => onApplySimulatedPlan(simResult.plan)}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 font-mono text-[11px] font-bold text-slate-950 hover:bg-emerald-400 transition"
                >
                  Adopt What-If Edit into Active View
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
