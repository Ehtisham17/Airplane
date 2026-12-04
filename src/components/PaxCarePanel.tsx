"use client";

import React, { useMemo, useState } from "react";
import {
  BedDouble,
  CheckCircle2,
  MailCheck,
  Search,
  Send,
  Users,
  Utensils,
} from "lucide-react";
import type { FlightLeg, PaxRebookingAction } from "@/lib/types";

interface PaxCarePanelProps {
  paxActions: PaxRebookingAction[];
  legs: FlightLeg[];
  onDispatchAllComms: (count: number, voucherCount: number) => void;
  commsDispatched: boolean;
}

export default function PaxCarePanel({
  paxActions,
  legs,
  onDispatchAllComms,
  commsDispatched,
}: PaxCarePanelProps) {
  const [filter, setFilter] = useState<
    "DISRUPTED" | "REBOOKED" | "STRANDED" | "FAMILIES" | "EU261"
  >("DISRUPTED");
  const [query, setQuery] = useState("");
  const [selectedPnr, setSelectedPnr] = useState<string | null>(null);

  const legMap = useMemo(() => new Map(legs.map((l) => [l.id, l])), [legs]);

  const counts = useMemo(() => {
    const rebooked = paxActions.filter((a) => a.status === "REBOOKED");
    const stranded = paxActions.filter((a) => a.status === "STRANDED_OVERNIGHT");
    const delayedProt = paxActions.filter(
      (a) => a.status === "PROTECTED" && a.delayMinutes >= 30
    );
    const families = paxActions.filter(
      (a) => a.partySize >= 2 && a.status !== "PROTECTED"
    );
    const eu261 = paxActions.filter((a) => a.compExposureUsd > 0);
    const vouchers = paxActions.filter(
      (a) => a.hotelVoucherIssued || a.mealVoucherIssued
    );
    return {
      disrupted: rebooked.length + stranded.length + delayedProt.length,
      rebooked: rebooked.length,
      stranded: stranded.length,
      families: families.length,
      eu261: eu261.length,
      vouchers: vouchers.length,
    };
  }, [paxActions]);

  const filtered = useMemo(() => {
    return paxActions
      .filter((a) => {
        if (filter === "REBOOKED") return a.status === "REBOOKED";
        if (filter === "STRANDED") return a.status === "STRANDED_OVERNIGHT";
        if (filter === "FAMILIES")
          return a.partySize >= 2 && (a.status !== "PROTECTED" || a.delayMinutes >= 30);
        if (filter === "EU261") return a.compExposureUsd > 0;
        return a.status !== "PROTECTED" || a.delayMinutes >= 30;
      })
      .filter((a) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          a.pnr.toLowerCase().includes(q) ||
          a.leadName.toLowerCase().includes(q) ||
          a.origin.toLowerCase().includes(q) ||
          a.finalDestination.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [paxActions, filter, query]);

  const activeComms =
    paxActions.find((a) => a.pnr === selectedPnr) ?? filtered[0] ?? null;

  const formatItinerary = (ids: string[]) =>
    ids.length === 0
      ? "Next-Day Morning Protection"
      : ids
          .map((id) => {
            const l = legMap.get(id);
            return l ? `${l.flightNumber} (${l.origin}→${l.destination})` : id;
          })
          .join(" + ");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.45fr_1fr]">
      {/* Left: PNR Re-Accommodation Manifest */}
      <div className="rounded-xl border border-slate-800/90 bg-[#080E18] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-400" />
            <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
              Closed-Loop Passenger Re-Accommodation
            </span>
          </div>

          <div className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search PNR, name, airport..."
              className="w-full sm:w-60 rounded-lg border border-slate-800 bg-[#0B1220] py-1.5 pl-8 pr-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800/60 px-4 py-2 font-mono text-[11px]">
          {[
            { id: "DISRUPTED", label: `All Affected (${counts.disrupted})` },
            { id: "REBOOKED", label: `Auto-Rebooked (${counts.rebooked})` },
            { id: "STRANDED", label: `Overnight Stranded (${counts.stranded})` },
            { id: "FAMILIES", label: `Families Kept Together (${counts.families})` },
            { id: "EU261", label: `EU261 / Comp Risk (${counts.eu261})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id as typeof filter)}
              className={`rounded-md border px-2.5 py-1 transition ${
                filter === f.id
                  ? "border-violet-400/60 bg-violet-500/20 text-violet-200"
                  : "border-slate-800 bg-[#0B1220] text-slate-400 hover:text-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* PNR Table */}
        <div className="max-h-[430px] divide-y divide-slate-800/60 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-8 text-center font-mono text-xs text-slate-500">
              No affected PNRs match the current filter.
            </div>
          ) : (
            filtered.map((item) => {
              const isSelected = activeComms?.pnr === item.pnr;
              return (
                <button
                  key={item.pnr}
                  type="button"
                  onClick={() => setSelectedPnr(item.pnr)}
                  className={`w-full px-4 py-3 text-left transition ${
                    isSelected ? "bg-violet-500/10" : "hover:bg-slate-900/50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-100">
                        {item.pnr}
                      </span>
                      <span className="text-xs font-medium text-slate-200">
                        {item.leadName}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {item.partySize} pax
                        {item.partySize >= 2 && item.familyKeptTogether
                          ? " · Family Together ✓"
                          : ""}
                      </span>
                      {item.eliteTier !== "NONE" && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                          {item.eliteTier}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      {item.mealVoucherIssued && (
                        <span className="flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">
                          <Utensils className="h-3 w-3" /> Meal
                        </span>
                      )}
                      {item.hotelVoucherIssued && (
                        <span className="flex items-center gap-1 rounded bg-violet-500/20 px-1.5 py-0.5 text-violet-200">
                          <BedDouble className="h-3 w-3" /> Hotel
                        </span>
                      )}
                      <span
                        className={`rounded px-1.5 py-0.5 font-bold ${
                          item.status === "REBOOKED"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : item.status === "STRANDED_OVERNIGHT"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                    <span className="truncate">
                      {item.origin} → {item.finalDestination} |{" "}
                      <span className="text-slate-300">
                        {formatItinerary(item.newLegIds)}
                      </span>
                    </span>
                    <span className="tabular-nums text-slate-300">
                      +{item.delayMinutes}m
                      {item.compExposureUsd > 0 && (
                        <span className="ml-2 text-amber-300">
                          Comp ${item.compExposureUsd.toLocaleString("en-US")}
                        </span>
                      )}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Unified Passenger Comms & Voucher Dispatch */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#080E18] p-4 shadow-2xl">
        <div>
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <MailCheck className="h-4 w-4 text-violet-400" />
              <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
                Unified PaxCare Comms Preview
              </span>
            </div>
            <span className="rounded bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-300">
              SYNCED TO APP · SMS · GATE
            </span>
          </div>

          {activeComms ? (
            <div className="mt-3 space-y-3">
              <div className="rounded-lg border border-slate-800 bg-[#0B1220] p-3 font-mono text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>PNR / LEAD</span>
                  <span className="text-slate-100 font-bold">
                    {activeComms.pnr} · {activeComms.leadName} ({activeComms.partySize} pax)
                  </span>
                </div>
                <div className="mt-1.5 flex justify-between text-slate-400">
                  <span>ORIGINAL</span>
                  <span className="text-slate-300">
                    {formatItinerary(activeComms.originalLegIds)}
                  </span>
                </div>
                <div className="mt-1.5 flex justify-between text-slate-400">
                  <span>RECOVERED</span>
                  <span className="text-emerald-300">
                    {formatItinerary(activeComms.newLegIds)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-violet-500/30 bg-[#110E22] p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                  Auto-Generated Push / SMS Notification
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">
                  {activeComms.notificationMessage}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 font-mono text-[10px]">
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                    Seat Capacity Verified ✓
                  </span>
                  {activeComms.partySize >= 2 && (
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                      Party Seated Together ✓
                    </span>
                  )}
                  {activeComms.hotelVoucherIssued && (
                    <span className="rounded border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-violet-200">
                      Digital Hotel QR Attached
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-xs text-slate-500">
              Select a PNR to inspect generated itinerary & voucher dispatch.
            </p>
          )}
        </div>

        <div className="mt-4 border-t border-slate-800 pt-3">
          <div className="mb-2.5 flex justify-between font-mono text-[11px] text-slate-400">
            <span>Pending Notifications: {counts.disrupted} PNRs</span>
            <span>Digital Vouchers: {counts.vouchers}</span>
          </div>
          <button
            type="button"
            onClick={() => onDispatchAllComms(counts.disrupted, counts.vouchers)}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-mono text-xs font-semibold transition ${
              commsDispatched
                ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "bg-violet-500 text-white hover:bg-violet-400"
            }`}
          >
            {commsDispatched ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                All Pax Rebookings & Vouchers Dispatched
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Dispatch Rebookings & Vouchers to All Channels
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
