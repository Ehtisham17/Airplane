"use client";

import React, { useEffect, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldX,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import type { PlanMetrics, RecoveryPlan } from "@/lib/types";

interface PlanPortfolioPanelProps {
  feasiblePlans: RecoveryPlan[];
  rejectedPlans: RecoveryPlan[];
  unrecoveredMetrics: PlanMetrics;
  selectedPlanId: string;
  onSelectPlan: (planId: string) => void;
  onApprovePlan: (plan: RecoveryPlan) => void;
  approving: boolean;
  approvedPlanId: string | null;
}

export default function PlanPortfolioPanel({
  feasiblePlans,
  rejectedPlans,
  unrecoveredMetrics,
  selectedPlanId,
  onSelectPlan,
  onApprovePlan,
  approving,
  approvedPlanId,
}: PlanPortfolioPanelProps) {
  const [tab, setTab] = useState<"FEASIBLE" | "REJECTED">("FEASIBLE");
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [feasiblePlans]);

  const activePlan =
    feasiblePlans.find((p) => p.id === selectedPlanId) ?? feasiblePlans[0];

  const formatCountdown = (mins: number) => {
    const totalSec = Math.max(45, mins * 60 - elapsedSec);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800/90 bg-[#080E18] shadow-2xl">
      {/* Tabs Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-2.5">
        <div className="flex rounded-lg border border-slate-800 bg-[#0B1220] p-0.5 font-mono text-[11px]">
          <button
            onClick={() => setTab("FEASIBLE")}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition ${
              tab === "FEASIBLE"
                ? "bg-emerald-500/15 text-emerald-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Feasible ({feasiblePlans.length})
          </button>
          <button
            onClick={() => setTab("REJECTED")}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition ${
              tab === "REJECTED"
                ? "bg-rose-500/15 text-rose-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldX className="h-3.5 w-3.5" />
            Why Rejected? ({rejectedPlans.length})
          </button>
        </div>

        <span className="hidden xl:inline font-mono text-[10px] text-slate-500">
          RANKED BY TOTAL COST
        </span>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3 max-h-[680px]">
        {tab === "FEASIBLE" ? (
          <>
            {feasiblePlans.map((plan) => {
              const isSelected = plan.id === activePlan?.id;
              const isApproved = approvedPlanId === plan.id;
              const savings =
                unrecoveredMetrics.totalCostUsd - plan.metrics.totalCostUsd;
              const total = Math.max(1, plan.metrics.totalCostUsd);
              const segDelay = (plan.metrics.delayCostUsd / total) * 100;
              const segCancel = (plan.metrics.cancelCostUsd / total) * 100;
              const segCrew = (plan.metrics.crewOvertimeUsd / total) * 100;
              const segPax =
                ((plan.metrics.hotelVoucherUsd +
                  plan.metrics.regCompUsd +
                  plan.metrics.paxDelayUsd) /
                  total) *
                100;

              return (
                <div
                  key={plan.id}
                  onClick={() => onSelectPlan(plan.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onSelectPlan(plan.id);
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                    isSelected
                      ? "border-sky-400/70 bg-[#0E182A] shadow-[0_0_24px_rgba(56,189,248,0.12)]"
                      : "border-slate-800/90 bg-[#0B1220] hover:border-slate-700"
                  }`}
                >
                  {/* Top Line */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            plan.rank === 1
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          #{plan.rank} {plan.rank === 1 ? "OPTIMAL" : "ALT"}
                        </span>
                        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                          100% LEGAL
                        </span>
                        {isApproved && (
                          <span className="rounded bg-sky-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                            ACTIVE PLAN
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-sm font-semibold text-slate-100">
                        {plan.name.replace(/^Plan [A-E] · /, "")}
                      </h3>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-base font-bold tabular-nums text-white">
                        ${plan.metrics.totalCostUsd.toLocaleString("en-US")}
                      </div>
                      {savings > 0 && (
                        <div className="flex items-center justify-end gap-1 font-mono text-[10px] text-emerald-400 tabular-nums">
                          <TrendingDown className="h-3 w-3" />
                          -${savings.toLocaleString("en-US")} vs status quo
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {plan.summary}
                  </p>

                  {/* Cost Breakdown Stacked Bar */}
                  <div className="mt-3">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-900">
                      <div
                        style={{ width: `${segDelay}%` }}
                        className="bg-amber-400"
                        title={`Delay: $${plan.metrics.delayCostUsd.toLocaleString("en-US")}`}
                      />
                      <div
                        style={{ width: `${segCancel}%` }}
                        className="bg-rose-500"
                        title={`Cancellations: $${plan.metrics.cancelCostUsd.toLocaleString("en-US")}`}
                      />
                      <div
                        style={{ width: `${segCrew}%` }}
                        className="bg-sky-400"
                        title={`Crew OT: $${plan.metrics.crewOvertimeUsd.toLocaleString("en-US")}`}
                      />
                      <div
                        style={{ width: `${segPax}%` }}
                        className="bg-violet-400"
                        title={`Pax Care & EU261: $${(
                          plan.metrics.hotelVoucherUsd +
                          plan.metrics.regCompUsd +
                          plan.metrics.paxDelayUsd
                        ).toLocaleString("en-US")}`}
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap justify-between gap-2 font-mono text-[10px] text-slate-400 tabular-nums">
                      <span>Delay ${Math.round(plan.metrics.delayCostUsd / 1000)}k</span>
                      <span>Cancel ${Math.round(plan.metrics.cancelCostUsd / 1000)}k</span>
                      <span>
                        Pax/EU261 $
                        {Math.round(
                          (plan.metrics.hotelVoucherUsd +
                            plan.metrics.regCompUsd +
                            plan.metrics.paxDelayUsd) /
                            1000
                        )}
                        k
                      </span>
                    </div>
                  </div>

                  {/* Per-Resource Impact Pills */}
                  <div className="mt-2.5 grid grid-cols-4 gap-1.5 border-t border-slate-800/80 pt-2.5 font-mono text-[10px] tabular-nums">
                    <div className="rounded bg-slate-900/80 px-2 py-1">
                      <div className="text-slate-500">DELAY</div>
                      <div className="font-semibold text-amber-300">
                        {plan.metrics.totalDelayMin}m
                      </div>
                    </div>
                    <div className="rounded bg-slate-900/80 px-2 py-1">
                      <div className="text-slate-500">CANCELS</div>
                      <div className="font-semibold text-rose-300">
                        {plan.metrics.cancelledFlights}
                      </div>
                    </div>
                    <div className="rounded bg-slate-900/80 px-2 py-1">
                      <div className="text-slate-500">SWAPS</div>
                      <div className="font-semibold text-emerald-300">
                        {plan.metrics.aircraftSwaps}AC/{plan.metrics.crewSwaps}CR
                      </div>
                    </div>
                    <div className="rounded bg-slate-900/80 px-2 py-1">
                      <div className="text-slate-500">STRANDED</div>
                      <div className="font-semibold text-violet-300">
                        {plan.metrics.paxStranded} pax
                      </div>
                    </div>
                  </div>

                  {/* Option Decay Timer + Key Actions */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] text-amber-300 tabular-nums">
                      <Clock className="h-3 w-3" />
                      <span>Expires in {formatCountdown(plan.expiresInMin)}</span>
                    </div>
                    <span className="truncate font-mono text-[10px] text-slate-500">
                      {plan.expiryReason}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="mt-3 space-y-2 border-t border-slate-800 pt-2.5">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                        Solver Execution Steps
                      </div>
                      <ul className="space-y-1">
                        {plan.keyActions.slice(0, 4).map((act, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-1.5 text-[11px] text-slate-300"
                          >
                            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        disabled={approving}
                        onClick={(e) => {
                          e.stopPropagation();
                          onApprovePlan(plan);
                        }}
                        className={`mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 font-mono text-xs font-semibold transition ${
                          isApproved
                            ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "bg-sky-500 text-slate-950 hover:bg-sky-400"
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {approving
                          ? "Publishing Dispatch & Pax Alerts..."
                          : isApproved
                          ? "Executed & Synced with PaxCare"
                          : "Approve & Execute Plan + Notify Pax"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/25 p-3 text-xs text-rose-200">
              <div className="flex items-center gap-2 font-mono font-semibold text-rose-300">
                <AlertOctagon className="h-4 w-4" />
                CONSTRAINT EXPLAINABILITY INSPECTOR
              </div>
              <p className="mt-1 text-slate-300">
                Siloed dispatch plans and illegal schedules below were automatically
                evaluated and <strong>rejected</strong> by the FAA Part 117 / EASA
                FTL / TSN legality verifier.
              </p>
            </div>

            {rejectedPlans.map((rej) => (
              <div
                key={rej.id}
                className="rounded-xl border border-rose-500/35 bg-[#120B12] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                      ILLEGAL · {rej.violations.length} VIOLATION
                      {rej.violations.length === 1 ? "" : "S"}
                    </span>
                    <h4 className="mt-1.5 font-display text-sm font-semibold text-slate-100">
                      {rej.name}
                    </h4>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-400 tabular-nums">
                    Est. ${rej.metrics.totalCostUsd.toLocaleString("en-US")}
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-400">{rej.summary}</p>

                <div className="mt-2.5 space-y-2 border-t border-rose-900/50 pt-2.5">
                  {rej.violations.slice(0, 5).map((v) => (
                    <div
                      key={v.id}
                      className="rounded-lg border border-rose-500/25 bg-black/35 p-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-bold text-rose-300">
                          {v.regulation} · {v.ruleCode}
                        </span>
                        <span className="text-rose-200 tabular-nums">
                          {v.actualValue} vs {v.limitValue}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-200">
                        {v.message}
                      </p>
                    </div>
                  ))}
                  {rej.violations.length > 5 && (
                    <div className="font-mono text-[10px] text-rose-300">
                      +{rej.violations.length - 5} additional regulatory violations
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
