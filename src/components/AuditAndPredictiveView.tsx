"use client";

import React from "react";
import { Download, FileCheck2, Radar, ShieldAlert } from "lucide-react";
import type { AuditEntry } from "@/lib/types";
import type { PredictiveRiskItem } from "@/lib/solver/auditStore";

interface AuditAndPredictiveViewProps {
  entries: AuditEntry[];
  predictiveRadar: PredictiveRiskItem[];
  onTriggerPredictedRisk: (airportCode: string) => void;
}

export default function AuditAndPredictiveView({
  entries,
  predictiveRadar,
  onTriggerPredictedRisk,
}: AuditAndPredictiveViewProps) {
  const handleExportAudit = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vectra-occ-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Predictive 48h Risk & Pre-Positioning Radar */}
      <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-amber-400" />
            <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
              48h Predictive Disruption & Pre-Positioning Radar
            </span>
          </div>
          <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
            PRE-IROPS FORECAST
          </span>
        </div>

        <div className="mt-3 space-y-3">
          {predictiveRadar.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800 bg-[#0B1220] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-sky-300">
                    {item.airportCode}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-amber-300">
                    T+{item.horizonHours}h · {item.riskType.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="font-mono text-xs tabular-nums">
                  <span className="text-rose-300 font-bold">
                    {item.probabilityPct}% prob
                  </span>
                  <span className="ml-2 text-slate-400">
                    (${Math.round(item.estimatedExposureUsd / 1000)}k risk)
                  </span>
                </div>
              </div>

              <p className="mt-2 text-xs text-slate-300">
                <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5 text-emerald-400" />
                {item.recommendedPrePosition}
              </p>

              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={() => onTriggerPredictedRisk(item.airportCode)}
                  className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] text-sky-300 hover:bg-sky-500/20 transition"
                >
                  Simulate {item.airportCode} Stress Test
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Compliance & Decision Audit Log */}
      <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-emerald-400" />
            <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
              Regulatory Audit & Decision Ledger
            </span>
          </div>
          <button
            type="button"
            onClick={handleExportAudit}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B1220] px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-sky-400 hover:text-sky-300 transition"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
        </div>

        <div className="mt-3 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg border border-slate-800/90 bg-[#0B1220] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                    {entry.id}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-bold ${
                      entry.actionType === "PLAN_APPROVED" ||
                      entry.actionType === "PAX_NOTIFIED"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : entry.actionType === "WHAT_IF_VALIDATED"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-sky-500/20 text-sky-300"
                    }`}
                  >
                    {entry.actionType}
                  </span>
                  <span className="text-slate-400">{entry.actor}</span>
                </div>
                <span className="text-slate-500 tabular-nums">
                  {entry.timestamp.slice(11, 19)} UTC
                </span>
              </div>
              <div className="mt-1.5 text-xs font-medium text-slate-100">
                {entry.summary}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {entry.details}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
