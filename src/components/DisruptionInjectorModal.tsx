"use client";

import React, { useState } from "react";
import { CloudLightning, Plus, SlidersHorizontal, X } from "lucide-react";
import type {
  Aircraft,
  Airport,
  CostWeights,
  CrewPairing,
  DisruptionEvent,
  DisruptionType,
} from "@/lib/types";

interface DisruptionInjectorModalProps {
  open: boolean;
  onClose: () => void;
  airports: Airport[];
  aircraft: Aircraft[];
  crews: CrewPairing[];
  weights: CostWeights;
  onRunCustomSolve: (events: DisruptionEvent[], weights: CostWeights) => void;
}

export default function DisruptionInjectorModal({
  open,
  onClose,
  airports,
  aircraft,
  crews,
  weights,
  onRunCustomSolve,
}: DisruptionInjectorModalProps) {
  const [type, setType] = useState<DisruptionType>("WEATHER_CLOSURE");
  const [airportCode, setAirportCode] = useState("DFW");
  const [aircraftId, setAircraftId] = useState("N401VA");
  const [crewId, setCrewId] = useState("CP-101");
  const [startHour, setStartHour] = useState(11);
  const [durationMin, setDurationMin] = useState(110);
  const [delayFactorMin, setDelayFactorMin] = useState(50);
  const [localWeights, setLocalWeights] = useState<CostWeights>(weights);

  if (!open) return null;

  const handleInject = (e: React.FormEvent) => {
    e.preventDefault();
    const startMin = startHour * 60;
    const endMin = startMin + durationMin;
    const evt: DisruptionEvent = {
      id: `custom-${Date.now()}`,
      type,
      title:
        type === "WEATHER_CLOSURE"
          ? `${airportCode} Custom Ground Stop`
          : type === "WEATHER_GDP"
          ? `${airportCode} Custom ATC GDP (+${delayFactorMin}m)`
          : type === "AOG_FAULT"
          ? `${aircraftId} Custom Mechanical AOG`
          : `${crewId} Custom Crew Unavailability`,
      description: `Controller-injected ${type.replace("_", " ")} disruption.`,
      severity: type === "WEATHER_CLOSURE" || type === "AOG_FAULT" ? "CRITICAL" : "HIGH",
      airportCode: type === "AOG_FAULT" || type === "CREW_UNAVAILABLE" ? undefined : airportCode,
      aircraftId: type === "AOG_FAULT" ? aircraftId : undefined,
      crewId: type === "CREW_UNAVAILABLE" ? crewId : undefined,
      startMin,
      endMin,
      delayFactorMin: type === "WEATHER_GDP" ? delayFactorMin : undefined,
      slotReductionPct: type === "WEATHER_CLOSURE" ? 100 : 40,
    };

    onRunCustomSolve([evt], localWeights);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700/80 bg-[#0A111D] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <CloudLightning className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-base font-bold text-slate-100">
              Custom IROPS Disruption Injector & Objective Weights
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleInject} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Disruption Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DisruptionType)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#060B14] px-3 py-2 font-mono text-xs text-slate-100"
              >
                <option value="WEATHER_CLOSURE">Severe Storm Airport Closure</option>
                <option value="WEATHER_GDP">ATC Ground Delay Program (GDP)</option>
                <option value="AOG_FAULT">Mechanical AOG Grounding</option>
                <option value="CREW_UNAVAILABLE">Crew Medical / Fatigue Unfit</option>
              </select>
            </div>

            {(type === "WEATHER_CLOSURE" || type === "WEATHER_GDP") && (
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Target Airport
                </label>
                <select
                  value={airportCode}
                  onChange={(e) => setAirportCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#060B14] px-3 py-2 font-mono text-xs text-slate-100"
                >
                  {airports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} — {a.city} {a.isHub ? "(HUB)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {type === "AOG_FAULT" && (
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Target Aircraft Tail
                </label>
                <select
                  value={aircraftId}
                  onChange={(e) => setAircraftId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#060B14] px-3 py-2 font-mono text-xs text-slate-100"
                >
                  {aircraft
                    .filter((a) => a.status === "ACTIVE")
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.tailNumber} ({a.fleetType} @ {a.homeBase})
                      </option>
                    ))}
                </select>
              </div>
            )}

            {type === "CREW_UNAVAILABLE" && (
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Target Crew Pairing
                </label>
                <select
                  value={crewId}
                  onChange={(e) => setCrewId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#060B14] px-3 py-2 font-mono text-xs text-slate-100"
                >
                  {crews
                    .filter((c) => !c.isStandby)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {c.captainName} ({c.base})
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Start Hour (Local): {String(startHour).padStart(2, "0")}:00
              </label>
              <input
                type="range"
                min={7}
                max={18}
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="mt-2 w-full accent-sky-400"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Duration: {durationMin} min
              </label>
              <input
                type="range"
                min={45}
                max={360}
                step={15}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="mt-2 w-full accent-amber-400"
              />
            </div>

            {type === "WEATHER_GDP" && (
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  GDP Avg Delay: +{delayFactorMin}m
                </label>
                <input
                  type="range"
                  min={20}
                  max={120}
                  step={5}
                  value={delayFactorMin}
                  onChange={(e) => setDelayFactorMin(Number(e.target.value))}
                  className="mt-2 w-full accent-rose-400"
                />
              </div>
            )}
          </div>

          {/* Objective Weights Tuner */}
          <div className="rounded-xl border border-slate-800 bg-[#070C15] p-3.5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Solver Cost Function Weights
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 font-mono text-xs">
              <div>
                <label className="text-[10px] text-slate-400">
                  Delay Cost: ${localWeights.delayPerMin}/min
                </label>
                <input
                  type="range"
                  min={40}
                  max={180}
                  step={5}
                  value={localWeights.delayPerMin}
                  onChange={(e) =>
                    setLocalWeights({
                      ...localWeights,
                      delayPerMin: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-sky-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">
                  Cancel Penalty: ${localWeights.cancellationPenalty.toLocaleString("en-US")}
                </label>
                <input
                  type="range"
                  min={12000}
                  max={48000}
                  step={2000}
                  value={localWeights.cancellationPenalty}
                  onChange={(e) =>
                    setLocalWeights({
                      ...localWeights,
                      cancellationPenalty: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-sky-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">
                  EU261 / DOT Multiplier: {localWeights.eu261Multiplier.toFixed(1)}x
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={localWeights.eu261Multiplier}
                  onChange={(e) =>
                    setLocalWeights({
                      ...localWeights,
                      eu261Multiplier: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full accent-sky-400"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 font-mono text-xs text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 transition"
            >
              <Plus className="h-4 w-4" />
              Inject Disruption & Run Joint TSN Solve
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
