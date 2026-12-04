"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CloudLightning, Plane, Radio, ShieldAlert } from "lucide-react";
import type { Aircraft, Airport, CrewPairing, DisruptionEvent, FlightLeg } from "@/lib/types";

interface NetworkMapProps {
  airports: Airport[];
  legs: FlightLeg[];
  aircraft: Aircraft[];
  crews: CrewPairing[];
  disruptions: DisruptionEvent[];
  selectedAirport: string | null;
  onSelectAirport: (code: string | null) => void;
}

export default function NetworkMap({
  airports,
  legs,
  aircraft,
  crews,
  disruptions,
  selectedAirport,
  onSelectAirport,
}: NetworkMapProps) {
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const airportMap = useMemo(
    () => new Map(airports.map((a) => [a.code, a])),
    [airports]
  );

  // Deduplicate directed route arcs and summarize highest-severity status
  const routeArcs = useMemo(() => {
    const map = new Map<
      string,
      {
        from: Airport;
        to: Airport;
        total: number;
        delayed: number;
        swapped: number;
        cancelled: number;
      }
    >();

    for (const leg of legs) {
      const from = airportMap.get(leg.origin);
      const to = airportMap.get(leg.destination);
      if (!from || !to) continue;
      const key = [leg.origin, leg.destination].sort().join("-");
      const existing = map.get(key) ?? {
        from,
        to,
        total: 0,
        delayed: 0,
        swapped: 0,
        cancelled: 0,
      };
      existing.total += 1;
      if (leg.status === "CANCELLED") existing.cancelled += 1;
      else if (leg.status === "SWAPPED") existing.swapped += 1;
      else if (leg.status === "DELAYED" || leg.delayMin > 15) existing.delayed += 1;
      map.set(key, existing);
    }
    return Array.from(map.values());
  }, [legs, airportMap]);

  const disruptedAirports = useMemo(() => {
    const map = new Map<string, DisruptionEvent[]>();
    for (const d of disruptions) {
      if (!d.airportCode) continue;
      const arr = map.get(d.airportCode) ?? [];
      arr.push(d);
      map.set(d.airportCode, arr);
    }
    return map;
  }, [disruptions]);

  const activeCode = hoveredCode ?? selectedAirport;
  const activeAirport = activeCode ? airportMap.get(activeCode) ?? null : null;

  const activeAirportStats = useMemo(() => {
    if (!activeCode) return null;
    const departures = legs.filter((l) => l.origin === activeCode);
    const delayed = departures.filter((l) => l.status === "DELAYED" || l.delayMin > 15).length;
    const cancelled = departures.filter((l) => l.status === "CANCELLED").length;
    const spares = aircraft.filter(
      (a) => a.status === "STANDBY" && a.currentLocation === activeCode
    );
    const reserves = crews.filter(
      (c) => c.isStandby && c.standbyAirport === activeCode
    );
    const events = disruptedAirports.get(activeCode) ?? [];
    return {
      departures: departures.length,
      delayed,
      cancelled,
      spares,
      reserves,
      events,
    };
  }, [activeCode, legs, aircraft, crews, disruptedAirports]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#080E18] shadow-2xl">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Radio className="h-4 w-4 text-sky-400" />
          <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
            Live Network Disruption Radar
          </span>
          <span className="rounded bg-slate-800/90 px-2 py-0.5 font-mono text-[11px] text-slate-400">
            12 STATIONS · US + TRANSATLANTIC
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="h-2 w-2 rounded-full bg-sky-400/80" /> Nominal
          </span>
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Delayed/GDP
          </span>
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Recovered Swap
          </span>
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Ground Stop / Cancel
          </span>
          {selectedAirport && (
            <button
              onClick={() => onSelectAirport(null)}
              className="rounded border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-sky-300 hover:bg-sky-500/20 transition"
            >
              Clear Filter ({selectedAirport})
            </button>
          )}
        </div>
      </div>

      {/* SVG Map Canvas */}
      <div className="relative aspect-[1000/430] w-full min-h-[260px]">
        <svg
          viewBox="0 20 1000 460"
          className="h-full w-full select-none"
          role="img"
          aria-label="Airline Network Disruption Map"
        >
          <defs>
            <radialGradient id="stormGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.38" />
              <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="gdpGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle Latitude/Longitude Radar Rings */}
          <g stroke="rgba(148,163,184,0.06)" strokeWidth="1" fill="none">
            {[120, 220, 320, 420].map((y) => (
              <line key={y} x1="0" y1={y} x2="1000" y2={y} />
            ))}
            {[150, 300, 450, 600, 750, 900].map((x) => (
              <line key={x} x1={x} y1="20" x2={x} y2="480" />
            ))}
          </g>

          {/* Stylized Continental Silhouettes (US & Western Europe) */}
          <g fill="rgba(15, 23, 42, 0.72)" stroke="rgba(56, 189, 248, 0.14)" strokeWidth="1.1">
            <path d="M 55 90 L 140 72 L 260 76 L 380 86 L 510 112 L 620 120 L 738 135 L 752 178 L 690 225 L 652 292 L 615 446 L 580 438 L 552 360 L 470 365 L 405 390 L 352 384 L 270 342 L 185 338 L 108 320 L 62 240 L 66 155 Z" />
            <path d="M 852 84 L 915 74 L 972 110 L 978 192 L 936 226 L 875 204 L 848 145 Z" />
          </g>

          {/* Great-Circle Flight Arcs */}
          {routeArcs.map((arc) => {
            const mx = (arc.from.svgX + arc.to.svgX) / 2;
            const my =
              (arc.from.svgY + arc.to.svgY) / 2 -
              Math.min(75, Math.hypot(arc.to.svgX - arc.from.svgX, arc.to.svgY - arc.from.svgY) * 0.14);

            const isFilteredOut =
              selectedAirport &&
              arc.from.code !== selectedAirport &&
              arc.to.code !== selectedAirport;

            let stroke = "rgba(56, 189, 248, 0.28)";
            let strokeWidth = 1.35;
            let dash = "";

            if (arc.cancelled > 0) {
              stroke = "rgba(244, 63, 94, 0.72)";
              strokeWidth = 1.9;
              dash = "5 4";
            } else if (arc.swapped > 0) {
              stroke = "rgba(16, 185, 129, 0.78)";
              strokeWidth = 2.0;
            } else if (arc.delayed > 0) {
              stroke = "rgba(245, 158, 11, 0.65)";
              strokeWidth = 1.8;
            }

            return (
              <path
                key={`${arc.from.code}-${arc.to.code}`}
                d={`M ${arc.from.svgX} ${arc.from.svgY} Q ${mx} ${my} ${arc.to.svgX} ${arc.to.svgY}`}
                fill="none"
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeDasharray={dash}
                opacity={isFilteredOut ? 0.12 : 1}
                className="transition-opacity duration-300"
              />
            );
          })}

          {/* Storm & Disruption Weather Cells */}
          {airports.map((ap) => {
            const evs = disruptedAirports.get(ap.code);
            if (!evs || evs.length === 0) return null;
            const hasCritical = evs.some(
              (e) => e.type === "WEATHER_CLOSURE" || e.type === "AOG_FAULT"
            );
            return (
              <g key={`storm-${ap.code}`}>
                <circle
                  cx={ap.svgX}
                  cy={ap.svgY}
                  r={hasCritical ? 46 : 34}
                  fill={hasCritical ? "url(#stormGrad)" : "url(#gdpGrad)"}
                />
                <circle
                  cx={ap.svgX}
                  cy={ap.svgY}
                  r={hasCritical ? 22 : 17}
                  fill="none"
                  stroke={hasCritical ? "rgba(239, 68, 68, 0.7)" : "rgba(245, 158, 11, 0.6)"}
                  strokeWidth="1.5"
                  className="animate-radar-pulse"
                />
              </g>
            );
          })}

          {/* Airport Station Nodes */}
          {airports.map((ap) => {
            const evs = disruptedAirports.get(ap.code) ?? [];
            const isClosed = evs.some((e) => e.type === "WEATHER_CLOSURE");
            const hasDisruption = evs.length > 0;
            const isSelected = selectedAirport === ap.code;

            const fill = isClosed
              ? "#EF4444"
              : hasDisruption
              ? "#F59E0B"
              : ap.isHub
              ? "#38BDF8"
              : "#94A3B8";

            return (
              <g
                key={ap.code}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredCode(ap.code)}
                onMouseLeave={() => setHoveredCode(null)}
                onClick={() =>
                  onSelectAirport(selectedAirport === ap.code ? null : ap.code)
                }
              >
                {isSelected && (
                  <circle
                    cx={ap.svgX}
                    cy={ap.svgY}
                    r={14}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="1.8"
                  />
                )}
                <circle
                  cx={ap.svgX}
                  cy={ap.svgY}
                  r={ap.isHub ? 7.2 : 5}
                  fill={fill}
                  stroke="#06090F"
                  strokeWidth="2"
                />
                <text
                  x={ap.svgX}
                  y={ap.svgY - (ap.isHub ? 12 : 9)}
                  textAnchor="middle"
                  className="font-mono text-[11px] font-bold tracking-wider"
                  fill={hasDisruption ? "#FDE68A" : ap.isHub ? "#E2E8F0" : "#94A3B8"}
                >
                  {ap.code}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Station Telemetry Card */}
        {activeAirport && activeAirportStats && (
          <div className="pointer-events-none absolute bottom-3 left-3 max-w-xs rounded-lg border border-slate-700/80 bg-[#0B1220]/95 p-3 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-sky-300">
                    {activeAirport.code}
                  </span>
                  {activeAirport.isHub && (
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                      HUB
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">{activeAirport.name}</p>
              </div>
              <Plane className="h-4 w-4 text-slate-500" />
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-slate-800 pt-2 font-mono text-[11px]">
              <div>
                <div className="text-slate-500">DEPS</div>
                <div className="font-semibold text-slate-200">{activeAirportStats.departures}</div>
              </div>
              <div>
                <div className="text-slate-500">DELAYED</div>
                <div className="font-semibold text-amber-400">{activeAirportStats.delayed}</div>
              </div>
              <div>
                <div className="text-slate-500">SPARES</div>
                <div className="font-semibold text-emerald-400">
                  {activeAirportStats.spares.length} AC / {activeAirportStats.reserves.length} CR
                </div>
              </div>
            </div>

            {activeAirportStats.events.length > 0 && (
              <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                {activeAirportStats.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start gap-1.5 text-[11px] text-rose-300"
                  >
                    {ev.type === "WEATHER_CLOSURE" ? (
                      <CloudLightning className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                    ) : ev.type === "AOG_FAULT" ? (
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    )}
                    <span>{ev.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
