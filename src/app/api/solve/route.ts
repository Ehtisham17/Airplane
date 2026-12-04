import { NextRequest, NextResponse } from "next/server";
import { getNetworkSnapshot } from "@/lib/data/network";
import { appendAuditEntry } from "@/lib/solver/auditStore";
import { solveIntegratedRecovery } from "@/lib/solver/tsnSolver";
import { CostWeights, DEFAULT_COST_WEIGHTS, DisruptionEvent } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const snapshot = getNetworkSnapshot();
    const scenarioId: string = body.scenarioId ?? snapshot.scenarios[0].id;
    const scenario = snapshot.scenarios.find((s) => s.id === scenarioId);

    const events: DisruptionEvent[] =
      Array.isArray(body.customEvents) && body.customEvents.length > 0
        ? body.customEvents
        : scenario?.events ?? snapshot.scenarios[0].events;

    const weights: CostWeights = {
      ...DEFAULT_COST_WEIGHTS,
      ...(body.weights ?? {}),
    };

    const result = solveIntegratedRecovery(snapshot, scenarioId, events, weights);

    appendAuditEntry({
      actor: "VECTRA TSN Solver",
      actionType: "SOLVE_COMPLETED",
      summary: `Solved "${scenario?.name ?? scenarioId}" in ${result.solveTimeMs}ms — ${result.feasiblePlans.length} feasible, ${result.rejectedPlans.length} illegal blocked`,
      details: `Best feasible plan: ${result.feasiblePlans[0]?.name ?? "None"} ($${result.feasiblePlans[0]?.metrics.totalCostUsd.toLocaleString("en-US") ?? "N/A"}). Blocked ${result.rejectedPlans.reduce((s, r) => s + r.violations.length, 0)} regulatory violations.`,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run recovery solver" },
      { status: 400 }
    );
  }
}
