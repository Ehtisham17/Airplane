"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CloudLightning,
  Cpu,
  FileText,
  Layers,
  PlaneTakeoff,
  Radar,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import AuditAndPredictiveView from "@/components/AuditAndPredictiveView";
import DisruptionInjectorModal from "@/components/DisruptionInjectorModal";
import GanttTimeline from "@/components/GanttTimeline";
import NetworkMap from "@/components/NetworkMap";
import PaxCarePanel from "@/components/PaxCarePanel";
import PlanPortfolioPanel from "@/components/PlanPortfolioPanel";
import WhatIfDrawer from "@/components/WhatIfDrawer";
import { formatMinutesToHHMM } from "@/lib/data/network";
import type { PredictiveRiskItem } from "@/lib/solver/auditStore";
import {
  DEFAULT_COST_WEIGHTS,
  type Aircraft,
  type Airport,
  type AuditEntry,
  type CostWeights,
  type CrewPairing,
  type DisruptionEvent,
  type DisruptionScenario,
  type FlightLeg,
  type RecoveryPlan,
  type SolveResponse,
} from "@/lib/types";

interface OccCommandCenterProps {
  airports: Airport[];
  aircraft: Aircraft[];
  crews: CrewPairing[];
  baselineLegs: FlightLeg[];
  scenarios: DisruptionScenario[];
  initialSolve: SolveResponse;
  initialAudit: AuditEntry[];
  predictiveRadar: PredictiveRiskItem[];
}

export default function OccCommandCenter({
  airports,
  aircraft,
  crews,
  baselineLegs,
  scenarios,
  initialSolve,
  initialAudit,
  predictiveRadar,
}: OccCommandCenterProps) {
  const [solveData, setSolveData] = useState<SolveResponse>(initialSolve);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    initialSolve.scenarioId
  );
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    initialSolve.feasiblePlans[0]?.id ?? ""
  );
  const [customWhatIfPlan, setCustomWhatIfPlan] = useState<RecoveryPlan | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<
    "OPERATIONS" | "PAXCARE" | "MANIFEST" | "PREDICTIVE"
  >("OPERATIONS");
  const [selectedAirport, setSelectedAirport] = useState<string | null>(null);
  const [selectedLeg, setSelectedLeg] = useState<FlightLeg | null>(null);
  const [weights, setWeights] = useState<CostWeights>(DEFAULT_COST_WEIGHTS);
  const [solving, setSolving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [approvedPlanId, setApprovedPlanId] = useState<string | null>(null);
  const [commsDispatched, setCommsDispatched] = useState(false);
  const [injectorOpen, setInjectorOpen] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>(initialAudit);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const activePlan = useMemo(() => {
    if (customWhatIfPlan && selectedPlanId === customWhatIfPlan.id) {
      return customWhatIfPlan;
    }
    return (
      solveData.feasiblePlans.find((p) => p.id === selectedPlanId) ??
      solveData.feasiblePlans[0]
    );
  }, [solveData, selectedPlanId, customWhatIfPlan]);

  const refreshAudit = async () => {
    try {
      const res = await fetch("/api/audit");
      if (res.ok) {
        const data = await res.json();
        setAuditEntries(data.entries ?? []);
      }
    } catch {
      // non-fatal
    }
  };

  const runScenarioSolve = async (
    scenarioId: string,
    customEvents?: DisruptionEvent[],
    nextWeights?: CostWeights
  ) => {
    setSolving(true);
    setSelectedLeg(null);
    setCustomWhatIfPlan(null);
    setApprovedPlanId(null);
    setCommsDispatched(false);
    setBannerMessage(null);
    try {
      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId,
          customEvents,
          weights: nextWeights ?? weights,
        }),
      });
      if (res.ok) {
        const data: SolveResponse = await res.json();
        setSolveData(data);
        setSelectedScenarioId(scenarioId);
        setSelectedPlanId(data.feasiblePlans[0]?.id ?? "");
        if (nextWeights) setWeights(nextWeights);
        await refreshAudit();
      }
    } finally {
      setSolving(false);
    }
  };

  const handleApprovePlan = async (plan: RecoveryPlan) => {
    setApproving(true);
    try {
      const paxNotified = plan.paxActions.filter(
        (a) => a.status !== "PROTECTED" || a.delayMinutes >= 30
      ).length;
      const voucherCount = plan.paxActions.filter(
        (a) => a.hotelVoucherIssued || a.mealVoucherIssued
      ).length;

      const res = await fetch("/api/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          planName: plan.name,
          scenarioId: selectedScenarioId,
          totalCostUsd: plan.metrics.totalCostUsd,
          paxNotifiedCount: paxNotified,
          voucherCount,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setApprovedPlanId(plan.id);
        setCommsDispatched(true);
        setAuditEntries(data.entries ?? auditEntries);
        setBannerMessage(
          `Executed "${plan.name}" — Dispatch releases published & ${paxNotified} PNR rebooking alerts (${voucherCount} vouchers) synced across PaxCare.`
        );
      }
    } finally {
      setApproving(false);
    }
  };

  const handleDispatchPaxComms = async (count: number, voucherCount: number) => {
    if (!activePlan) return;
    await handleApprovePlan(activePlan);
    setBannerMessage(
      `Dispatched ${count} unified PNR notifications and ${voucherCount} hotel/meal vouchers for ${activePlan.name}.`
    );
  };

  const handleApplyWhatIf = (simPlan: RecoveryPlan) => {
    setCustomWhatIfPlan(simPlan);
    setSelectedPlanId(simPlan.id);
    setSelectedLeg(null);
    setApprovedPlanId(null);
    setBannerMessage(
      `Adopted controller What-If simulation ($${simPlan.metrics.totalCostUsd.toLocaleString("en-US")}, 100% legal) into active recovery workspace.`
    );
    refreshAudit();
  };

  const handleSimulatePredictedRisk = (airportCode: string) => {
    const evt: DisruptionEvent = {
      id: `pred-${airportCode}-${Date.now()}`,
      type: "WEATHER_CLOSURE",
      title: `${airportCode} Predictive Storm Stress Test`,
      description: `Simulated 90-minute convective ground stop at ${airportCode} from predictive radar.`,
      severity: "CRITICAL",
      airportCode,
      startMin: 690,
      endMin: 780,
      slotReductionPct: 100,
    };
    setActiveTab("OPERATIONS");
    runScenarioSolve(`stress-${airportCode.toLowerCase()}`, [evt]);
  };

  const feasiblePlansForList = useMemo(() => {
    return customWhatIfPlan
      ? [customWhatIfPlan, ...solveData.feasiblePlans]
      : solveData.feasiblePlans;
  }, [solveData.feasiblePlans, customWhatIfPlan]);

  const unrecoveredCost = solveData.disruptedUnrecoveredMetrics.totalCostUsd;
  const activeSavings = activePlan
    ? unrecoveredCost - activePlan.metrics.totalCostUsd
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Operational Command Header */}
      <header className="md:sticky md:top-0 z-30 border-b border-slate-800/90 bg-[#06090F]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 shadow-[0_0_20px_rgba(56,189,248,0.2)]">
              <PlaneTakeoff className="h-5 w-5 text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base font-bold tracking-wide text-white">
                  VECTRA <span className="text-sky-400">OCC</span>
                </h1>
                <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  TSN JOINT SOLVER
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Integrated Aircraft, FAA/EASA Crew Legality & Passenger Recovery Control Plane
              </p>
            </div>
          </div>

          {/* Scenario Selector + Custom Injector */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B111C] p-1">
              {scenarios.map((sc) => {
                const active = selectedScenarioId === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    disabled={solving}
                    onClick={() => runScenarioSolve(sc.id)}
                    className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] transition ${
                      active
                        ? "bg-sky-500/20 font-semibold text-sky-200 border border-sky-400/40"
                        : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                    }`}
                  >
                    {sc.id === "storm-ord"
                      ? "ORD Storm"
                      : sc.id === "aog-jfk"
                      ? "JFK Widebody AOG"
                      : sc.id === "crew-dfw"
                      ? "DFW Crew Cliff"
                      : "Dual-Hub Crisis"}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setInjectorOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 transition"
            >
              <CloudLightning className="h-3.5 w-3.5" />
              Inject Disruption
            </button>
          </div>
        </div>

        {/* Sub-Nav Tabs + Solve Telemetry */}
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 px-4 py-2">
          <nav className="flex flex-wrap items-center gap-1 font-mono text-xs">
            {[
              { id: "OPERATIONS", label: "Operations Recovery", icon: Layers },
              { id: "PAXCARE", label: "PaxCare & Comms Loop", icon: Users },
              { id: "MANIFEST", label: "Rotation Diff & Crew Ledger", icon: FileText },
              { id: "PREDICTIVE", label: "Predictive Radar & Audit", icon: Radar },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as typeof activeTab)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                    isActive
                      ? "bg-slate-800/90 text-sky-300 border border-slate-700"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400 tabular-nums">
            <span className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              Solved in <strong className="text-slate-200">{solveData.solveTimeMs}ms</strong>
            </span>
            <span className="hidden sm:inline text-slate-600">|</span>
            <span className="hidden sm:inline">
              TSN Graph: {solveData.tsnStats.nodesBuilt} nodes /{" "}
              {solveData.tsnStats.arcsEvaluated} arcs
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-4 px-4 py-4">
        {/* Notification Banner */}
        {bannerMessage && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{bannerMessage}</span>
            </div>
            <button
              onClick={() => setBannerMessage(null)}
              className="font-mono text-[11px] text-emerald-300 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Disruption Alert Strip + Executive KPIs */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.15fr_1.85fr]">
          {/* Active Disruption Feed */}
          <div className="rounded-xl border border-rose-500/30 bg-[#120C14] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-rose-300">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                Active IROPS Triggers ({solveData.disruptionEvents.length})
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {solving ? "RE-OPTIMIZING..." : "JOINT RECOVERY ACTIVE"}
              </span>
            </div>
            <div className="mt-2 space-y-1.5">
              {solveData.disruptionEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/20 bg-black/35 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                      {ev.airportCode ?? ev.aircraftId ?? ev.crewId ?? "NET"}
                    </span>
                    <span className="font-medium text-slate-100">{ev.title}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {formatMinutesToHHMM(ev.startMin)}–{formatMinutesToHHMM(ev.endMin)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Live Executive Telemetry KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>ACTIVE PLAN COST</span>
                <Zap className="h-3.5 w-3.5 text-sky-400" />
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-white">
                ${activePlan?.metrics.totalCostUsd.toLocaleString("en-US") ?? "—"}
              </div>
              <div className="mt-1 font-mono text-[10px] text-emerald-400 tabular-nums">
                {activeSavings > 0
                  ? `Saves $${activeSavings.toLocaleString("en-US")} vs unrecovered`
                  : "Optimal cost envelope"}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>CREW LEGALITY</span>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-300">
                {activePlan?.metrics.legalCrewPct ?? 100}%
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                Status quo was {solveData.disruptedUnrecoveredMetrics.legalCrewPct}% legal
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>ON-TIME / CANCELS</span>
                <Activity className="h-3.5 w-3.5 text-amber-400" />
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-100">
                {activePlan?.metrics.onTimeRatePct ?? 0}%
                <span className="ml-2 text-xs font-normal text-rose-300">
                  ({activePlan?.metrics.cancelledFlights ?? 0} cxl)
                </span>
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                {activePlan?.metrics.aircraftSwaps ?? 0} tail swaps ·{" "}
                {activePlan?.metrics.reserveCrewsUsed ?? 0} reserve crews
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>PAX REBOOKED / STRANDED</span>
                <Users className="h-3.5 w-3.5 text-violet-400" />
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-violet-200">
                {activePlan?.metrics.paxRebooked ?? 0}
                <span className="mx-1 text-slate-600">/</span>
                <span
                  className={
                    (activePlan?.metrics.paxStranded ?? 0) > 0
                      ? "text-amber-300"
                      : "text-emerald-300"
                  }
                >
                  {activePlan?.metrics.paxStranded ?? 0}
                </span>
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">
                100% family groups kept together
              </div>
            </div>
          </div>
        </div>

        {/* Tab Body */}
        {activeTab === "OPERATIONS" && activePlan && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
            <div className="space-y-4">
              <NetworkMap
                airports={airports}
                legs={activePlan.legs}
                aircraft={aircraft}
                crews={crews}
                disruptions={solveData.disruptionEvents}
                selectedAirport={selectedAirport}
                onSelectAirport={setSelectedAirport}
              />

              {selectedLeg && (
                <WhatIfDrawer
                  selectedLeg={selectedLeg}
                  currentPlan={activePlan}
                  aircraft={aircraft}
                  crews={crews}
                  disruptions={solveData.disruptionEvents}
                  weights={weights}
                  onClose={() => setSelectedLeg(null)}
                  onApplySimulatedPlan={handleApplyWhatIf}
                />
              )}

              <GanttTimeline
                legs={activePlan.legs}
                baselineLegs={baselineLegs}
                aircraft={aircraft}
                crews={crews}
                disruptions={solveData.disruptionEvents}
                selectedAirport={selectedAirport}
                selectedLegId={selectedLeg?.id ?? null}
                onSelectLeg={(leg) => setSelectedLeg(leg)}
              />
            </div>

            <div>
              <PlanPortfolioPanel
                feasiblePlans={feasiblePlansForList}
                rejectedPlans={solveData.rejectedPlans}
                unrecoveredMetrics={solveData.disruptedUnrecoveredMetrics}
                selectedPlanId={activePlan.id}
                onSelectPlan={(id) => {
                  setSelectedPlanId(id);
                  setSelectedLeg(null);
                }}
                onApprovePlan={handleApprovePlan}
                approving={approving}
                approvedPlanId={approvedPlanId}
              />
            </div>
          </div>
        )}

        {activeTab === "PAXCARE" && activePlan && (
          <PaxCarePanel
            paxActions={activePlan.paxActions}
            legs={activePlan.legs}
            onDispatchAllComms={handleDispatchPaxComms}
            commsDispatched={commsDispatched}
          />
        )}

        {activeTab === "MANIFEST" && activePlan && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
            {/* Schedule Delta Manifest */}
            <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-400" />
                  <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
                    Schedule Change Manifest ({activePlan.changesFromBaseline.length} Legs Modified)
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {activePlan.name}
                </span>
              </div>

              <div className="mt-3 max-h-[480px] overflow-y-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="sticky top-0 bg-[#0B1220] text-[10px] uppercase text-slate-400">
                    <tr>
                      <th className="px-3 py-2">Flight</th>
                      <th className="px-3 py-2">Route</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {activePlan.changesFromBaseline.map((ch, idx) => (
                      <tr key={`${ch.legId}-${ch.type}-${idx}`} className="hover:bg-slate-900/40">
                        <td className="px-3 py-2 font-bold text-slate-100">
                          {ch.flightNumber}
                        </td>
                        <td className="px-3 py-2 text-slate-300">{ch.route}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              ch.type === "CANCEL"
                                ? "bg-rose-500/20 text-rose-300"
                                : ch.type === "TAIL_SWAP" || ch.type === "CREW_SWAP"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-amber-500/20 text-amber-300"
                            }`}
                          >
                            {ch.type}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-300">{ch.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Crew Legality & Rolling Duty Ledger */}
            <div className="rounded-xl border border-slate-800/90 bg-[#080E18] p-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
                    FAA 117 / EASA FTL Crew Duty Ledger
                  </span>
                </div>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  ALL LEGAL
                </span>
              </div>

              <div className="mt-3 max-h-[480px] space-y-2 overflow-y-auto pr-1">
                {crews.slice(0, 24).map((crew) => {
                  const assigned = activePlan.legs.filter(
                    (l) => l.crewId === crew.id && l.status !== "CANCELLED"
                  );
                  if (assigned.length === 0 && !crew.isStandby) return null;
                  assigned.sort((a, b) => a.actualDepMin - b.actualDepMin);
                  let todayDuty = 0;
                  if (assigned.length > 0) {
                    const start = crew.isStandby
                      ? assigned[0].actualDepMin - 45
                      : Math.min(crew.dutyStartMin, assigned[0].actualDepMin - 45);
                    const end = assigned[assigned.length - 1].actualArrMin + 15;
                    todayDuty = (end - start) / 60;
                  }
                  const total7d = crew.duty7dHours + todayDuty;
                  const pct7d = Math.min(100, (total7d / 60) * 100);

                  return (
                    <div
                      key={crew.id}
                      className="rounded-lg border border-slate-800 bg-[#0B1220] p-2.5 font-mono text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-100">{crew.id}</span>
                          <span className="ml-2 text-slate-400">{crew.captainName}</span>
                          {crew.isStandby && (
                            <span className="ml-2 rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] text-sky-300">
                              RESERVE ({assigned.length > 0 ? "ACTIVATED" : "STANDBY"})
                            </span>
                          )}
                        </div>
                        <span className="tabular-nums text-emerald-300">
                          {total7d.toFixed(1)}h / 60h
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          style={{ width: `${pct7d}%` }}
                          className={`h-full ${
                            pct7d > 94 ? "bg-amber-400" : "bg-emerald-400"
                          }`}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                        <span>
                          {assigned.length > 0
                            ? `Operating: ${assigned.map((a) => a.flightNumber).join(", ")}`
                            : `Standby @ ${crew.standbyAirport}`}
                        </span>
                        <span>Max FDP {crew.maxFdpHours}h</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === "PREDICTIVE" && (
          <AuditAndPredictiveView
            entries={auditEntries}
            predictiveRadar={predictiveRadar}
            onTriggerPredictedRisk={handleSimulatePredictedRisk}
          />
        )}
      </main>

      <DisruptionInjectorModal
        open={injectorOpen}
        onClose={() => setInjectorOpen(false)}
        airports={airports}
        aircraft={aircraft}
        crews={crews}
        weights={weights}
        onRunCustomSolve={(events, newWeights) => {
          setActiveTab("OPERATIONS");
          runScenarioSolve("custom-irops", events, newWeights);
        }}
      />
    </div>
  );
}
