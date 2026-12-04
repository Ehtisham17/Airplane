import { NextRequest, NextResponse } from "next/server";
import { getNetworkSnapshot } from "@/lib/data/network";
import { appendAuditEntry } from "@/lib/solver/auditStore";
import { applyWhatIfMutations } from "@/lib/solver/tsnSolver";
import {
  CostWeights,
  DEFAULT_COST_WEIGHTS,
  DisruptionEvent,
  FlightLeg,
  WhatIfMutation,
} from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const snapshot = getNetworkSnapshot();
    const legs: FlightLeg[] = body.legs ?? snapshot.legs;
    const disruptions: DisruptionEvent[] = body.disruptions ?? [];
    const mutations: WhatIfMutation[] = body.mutations ?? [];
    const weights: CostWeights = {
      ...DEFAULT_COST_WEIGHTS,
      ...(body.weights ?? {}),
    };

    const { plan, evalTimeMs } = applyWhatIfMutations(
      legs,
      snapshot,
      disruptions,
      mutations,
      weights
    );

    appendAuditEntry({
      actor: "AOCC Duty Controller",
      actionType: "WHAT_IF_VALIDATED",
      summary: `What-If validation (${mutations.length} edit${mutations.length === 1 ? "" : "s"}) completed in ${evalTimeMs}ms — ${plan.feasible ? "LEGAL" : `ILLEGAL (${plan.violations.length} violations)`}`,
      details: plan.feasible
        ? `Total cost $${plan.metrics.totalCostUsd.toLocaleString("en-US")}, ${plan.metrics.paxStranded} stranded pax.`
        : plan.violations.map((v) => `${v.ruleCode}: ${v.message}`).join(" | "),
    });

    return NextResponse.json({ plan, evalTimeMs });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "What-if validation failed" },
      { status: 400 }
    );
  }
}
