"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, Clock, Layers, Plane, Users } from "lucide-react";
import { formatMinutesToHHMM } from "@/lib/data/network";
import type { Aircraft, CrewPairing, DisruptionEvent, FlightLeg } from "@/lib/types";

interface GanttTimelineProps {
  legs: FlightLeg[];
  baselineLegs: FlightLeg[];
  aircraft: Aircraft[];
  crews: CrewPairing[];
  disruptions: DisruptionEvent[];
  selectedAirport: string | null;
  selectedLegId: string | null;
  onSelectLeg: (leg: FlightLeg) => void;
}

const TIMELINE_START = 360; // 06:00
const TIMELINE_END = 1560; // 02:00+1
const TIMELINE_SPAN = TIMELINE_END - TIMELINE_START;

function pct(min: number): number {
  const clamped = Math.max(TIMELINE_START, Math.min(TIMELINE_END, min));
  return ((clamped - TIMELINE_START) / TIMELINE_SPAN) * 100;
}

export default function GanttTimeline({
  legs,
  baselineLegs,
  aircraft,
  crews,
  disruptions,
  selectedAirport,
  selectedLegId,
  onSelectLeg,
}: GanttTimelineProps) {
  const [mode, setMode] = useState<"AIRCRAFT" | "CREW">("AIRCRAFT");
  const [onlyImpacted, setOnlyImpacted] = useState(true);

  const baselineMap = useMemo(
    () => new Map(baselineLegs.map((l) => [l.id, l])),
    [baselineLegs]
  );
  const crewMap = useMemo(() => new Map(crews.map((c) => [c.id, c])), [crews]);
  const acMap = useMemo(() => new Map(aircraft.map((a) => [a.id, a])), [aircraft]);

  const timeTicks = [360, 480, 600, 720, 840, 960, 1080, 1200, 1320, 1440];

  const rows = useMemo(() => {
    const grouped = new Map<string, FlightLeg[]>();
    for (const leg of legs) {
      if (
        selectedAirport &&
        leg.origin !== selectedAirport &&
        leg.destination !== selectedAirport
      ) {
        continue;
      }
      const key = mode === "AIRCRAFT" ? leg.aircraftId : leg.crewId;
      const arr = grouped.get(key) ?? [];
      arr.push(leg);
      grouped.set(key, arr);
    }

    const list = Array.from(grouped.entries()).map(([id, rowLegs]) => {
      rowLegs.sort((a, b) => a.actualDepMin - b.actualDepMin);
      const hasChange = rowLegs.some((l) => {
        const b = baselineMap.get(l.id);
        return (
          l.status !== "ON_TIME" ||
          l.delayMin > 0 ||
          (b && (b.aircraftId !== l.aircraftId || b.crewId !== l.crewId))
        );
      });
      const isAogOrUnavail = disruptions.some(
        (d) =>
          (mode === "AIRCRAFT" && d.aircraftId === id) ||
          (mode === "CREW" && d.crewId === id)
      );
      return { id, legs: rowLegs, hasChange: hasChange || isAogOrUnavail };
    });

    const filtered = onlyImpacted ? list.filter((r) => r.hasChange) : list;
    return (filtered.length > 0 ? filtered : list).slice(0, 18);
  }, [legs, mode, onlyImpacted, selectedAirport, baselineMap, disruptions]);

  const weatherBands = disruptions.filter(
    (d) => d.type === "WEATHER_CLOSURE" || d.type === "WEATHER_GDP"
  );

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#080E18] shadow-2xl">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Layers className="h-4 w-4 text-sky-400" />
          <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
            Joint Rotation & Duty Gantt
          </span>
          <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
            Click any flight bar to open What-If Simulator
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-800 bg-[#0B1220] p-0.5 font-mono text-[11px]">
            <button
              onClick={() => setMode("AIRCRAFT")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                mode === "AIRCRAFT"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Plane className="h-3.5 w-3.5" /> Aircraft Tails
            </button>
            <button
              onClick={() => setMode("CREW")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                mode === "CREW"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Crew Pairings
            </button>
          </div>

          <button
            onClick={() => setOnlyImpacted(!onlyImpacted)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              onlyImpacted
                ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                : "border-slate-800 bg-[#0B1220] text-slate-400 hover:text-slate-200"
            }`}
          >
            {onlyImpacted ? "Impacted Lanes Only" : "All Lanes"}
          </button>
        </div>
      </div>

      {/* Time Header */}
      <div className="overflow-x-auto">
        <div className="min-w-[740px]">
          <div className="grid grid-cols-[175px_1fr] border-b border-slate-800/80 bg-[#0A111D] py-1.5 text-[10px] font-mono text-slate-500">
            <div className="px-3 font-semibold uppercase tracking-wider">
              {mode === "AIRCRAFT" ? "Tail / Fleet" : "Pairing / 7d Duty"}
            </div>
            <div className="relative h-4 pr-3">
              {timeTicks.map((t) => (
                <div
                  key={t}
                  style={{ left: `${pct(t)}%` }}
                  className="absolute -translate-x-1/2 tabular-nums"
                >
                  {formatMinutesToHHMM(t)}
                </div>
              ))}
            </div>
          </div>

          {/* Swimlanes */}
          <div className="max-h-[340px] divide-y divide-slate-800/60 overflow-y-auto">
            {rows.map((row) => {
              const ac = mode === "AIRCRAFT" ? acMap.get(row.id) : null;
              const crew = mode === "CREW" ? crewMap.get(row.id) : null;

              let crewDutyTotal = 0;
              if (crew && row.legs.length > 0) {
                const active = row.legs.filter((l) => l.status !== "CANCELLED");
                if (active.length > 0) {
                  const start = crew.isStandby
                    ? active[0].actualDepMin - 45
                    : Math.min(crew.dutyStartMin, active[0].actualDepMin - 45);
                  const end = active[active.length - 1].actualArrMin + 15;
                  crewDutyTotal = crew.duty7dHours + (end - start) / 60;
                }
              }

              return (
                <div
                  key={row.id}
                  className="grid grid-cols-[175px_1fr] items-center hover:bg-slate-900/40 transition-colors"
                >
                  {/* Row Label */}
                  <div className="border-r border-slate-800/70 px-3 py-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-bold text-slate-200">
                        {row.id}
                      </span>
                      {ac && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                          {ac.fleetType}
                        </span>
                      )}
                      {crew && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                            crewDutyTotal > 60
                              ? "bg-rose-500/20 text-rose-300"
                              : crewDutyTotal > 57
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {crewDutyTotal.toFixed(1)}/60h
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-slate-500">
                      {ac
                        ? `Base ${ac.homeBase} · ${ac.status}`
                        : crew
                        ? `${crew.captainName}${crew.isStandby ? " (RSV)" : ""}`
                        : ""}
                    </div>
                  </div>

                  {/* Timeline Track */}
                  <div className="relative h-11 overflow-hidden">
                    {/* Vertical Hour Gridlines */}
                    {timeTicks.map((t) => (
                      <div
                        key={t}
                        style={{ left: `${pct(t)}%` }}
                        className="absolute inset-y-0 border-l border-slate-800/45"
                      />
                    ))}

                    {/* Storm Closure / GDP Bands */}
                    {weatherBands.map((wb) => {
                      const left = pct(wb.startMin);
                      const width = Math.max(1.5, pct(wb.endMin) - left);
                      return (
                        <div
                          key={wb.id}
                          style={{ left: `${left}%`, width: `${width}%` }}
                          title={`${wb.title} (${wb.airportCode})`}
                          className={`pointer-events-none absolute inset-y-0 ${
                            wb.type === "WEATHER_CLOSURE"
                              ? "bg-rose-500/10 border-x border-rose-500/25"
                              : "bg-amber-500/5 border-x border-amber-500/15"
                          }`}
                        />
                      );
                    })}

                    {/* AOG Maintenance Block */}
                    {mode === "AIRCRAFT" &&
                      disruptions
                        .filter((d) => d.type === "AOG_FAULT" && d.aircraftId === row.id)
                        .map((aog) => {
                          const left = pct(aog.startMin);
                          const width = Math.max(2, pct(aog.endMin) - left);
                          return (
                            <div
                              key={aog.id}
                              style={{ left: `${left}%`, width: `${width}%` }}
                              className="absolute top-1.5 bottom-1.5 flex items-center justify-center rounded border border-rose-500/60 bg-rose-950/60 px-1.5 font-mono text-[10px] font-semibold text-rose-300"
                            >
                              <AlertCircle className="mr-1 h-3 w-3 shrink-0" /> AOG
                            </div>
                          );
                        })}

                    {/* Flight Leg Bars */}
                    {row.legs.map((leg) => {
                      const orig = baselineMap.get(leg.id);
                      const isSwapped =
                        leg.status === "SWAPPED" ||
                        (orig &&
                          (orig.aircraftId !== leg.aircraftId ||
                            orig.crewId !== leg.crewId));
                      const isCancelled = leg.status === "CANCELLED";
                      const isDelayed = !isCancelled && leg.delayMin > 15;
                      const isSelected = selectedLegId === leg.id;

                      const start = isCancelled ? leg.schedDepMin : leg.actualDepMin;
                      const end = isCancelled ? leg.schedArrMin : leg.actualArrMin;
                      const left = pct(start);
                      const width = Math.max(4.5, pct(end) - left);

                      let barClasses =
                        "border-sky-500/40 bg-sky-500/15 text-sky-200 hover:border-sky-400";
                      if (isCancelled) {
                        barClasses =
                          "border-rose-500/50 bg-rose-950/50 text-rose-300 line-through opacity-70 hover:opacity-100";
                      } else if (isSwapped) {
                        barClasses =
                          "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:border-emerald-300";
                      } else if (isDelayed) {
                        barClasses =
                          "border-amber-400/60 bg-amber-500/20 text-amber-200 hover:border-amber-300";
                      }

                      return (
                        <button
                          key={leg.id}
                          type="button"
                          onClick={() => onSelectLeg(leg)}
                          style={{ left: `${left}%`, width: `${width}%` }}
                          title={`${leg.flightNumber} ${leg.origin}→${leg.destination} | ${formatMinutesToHHMM(start)}–${formatMinutesToHHMM(end)} | Tail ${leg.aircraftId} | Crew ${leg.crewId}`}
                          className={`absolute top-1.5 bottom-1.5 flex items-center justify-between gap-1 overflow-hidden rounded border px-1.5 font-mono text-[10px] transition ${barClasses} ${
                            isSelected ? "ring-2 ring-white/80 z-10" : ""
                          }`}
                        >
                          <span className="truncate font-semibold">
                            {leg.flightNumber.replace("VA ", "")} {leg.origin}→{leg.destination}
                          </span>
                          {isDelayed && (
                            <span className="shrink-0 rounded bg-amber-500/30 px-1 text-[9px] font-bold text-amber-200">
                              +{leg.delayMin}m
                            </span>
                          )}
                          {isSwapped && !isDelayed && (
                            <span className="shrink-0 rounded bg-emerald-500/30 px-1 text-[9px] font-bold text-emerald-200">
                              SWAP
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 px-4 py-2 text-[11px] font-mono text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded border border-sky-500/40 bg-sky-500/15" /> Nominal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded border border-amber-400/60 bg-amber-500/20" /> Delayed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded border border-emerald-400/60 bg-emerald-500/20" /> Joint Swap
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-3 rounded border border-rose-500/50 bg-rose-950/60" /> Cancelled / AOG
          </span>
        </div>
        <div className="flex items-center gap-1 text-slate-500">
          <Clock className="h-3.5 w-3.5" /> Operational Window 06:00–02:00+1
        </div>
      </div>
    </div>
  );
}
