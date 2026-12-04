import assert from "node:assert/strict";
import { getNetworkSnapshot } from "../../data/network.ts";
import { validateScheduleLegality } from "../legality.ts";
import { applyWhatIfMutations, solveIntegratedRecovery } from "../tsnSolver.ts";

const snapshot = getNetworkSnapshot();
console.log(
  `Network loaded: ${snapshot.airports.length} airports, ${snapshot.aircraft.length} aircraft, ${snapshot.crews.length} crews, ${snapshot.legs.length} legs, ${snapshot.pnrs.length} PNRs`
);

const baseLegality = validateScheduleLegality(
  snapshot.legs,
  snapshot.aircraft,
  snapshot.crews,
  []
);
assert.equal(baseLegality.feasible, true, `Baseline schedule must be legal: ${JSON.stringify(baseLegality.violations)}`);
console.log("Baseline legality: 100% FEASIBLE");

for (const sc of snapshot.scenarios) {
  const res = solveIntegratedRecovery(snapshot, sc.id, sc.events);
  console.log(
    `Scenario [${sc.id}]: solveTime=${res.solveTimeMs}ms | feasible=${res.feasiblePlans.length} | rejected=${res.rejectedPlans.length}`
  );
  for (const p of res.feasiblePlans) {
    console.log(
      `   #${p.rank} ${p.name} | cost=$${p.metrics.totalCostUsd.toLocaleString()} | delay=${p.metrics.totalDelayMin}m | cancel=${p.metrics.cancelledFlights} | swaps=${p.metrics.aircraftSwaps}/${p.metrics.crewSwaps} | paxStranded=${p.metrics.paxStranded}`
    );
  }
  for (const r of res.rejectedPlans.slice(0, 2)) {
    console.log(
      `   [REJECTED] ${r.name}: ${r.violations.length} violations -> ${r.violations[0]?.message}`
    );
  }
  assert.ok(res.feasiblePlans.length >= 2, `Expected >=2 feasible plans for ${sc.id}, got ${res.feasiblePlans.length}`);
  assert.ok(res.rejectedPlans.length >= 1, `Expected >=1 rejected plans for ${sc.id}`);
}

// Test What-If re-validation
const firstRes = solveIntegratedRecovery(snapshot, snapshot.scenarios[0].id, snapshot.scenarios[0].events);
const bestPlan = firstRes.feasiblePlans[0];
const sampleLeg = bestPlan.legs[0];
const whatIf = applyWhatIfMutations(bestPlan.legs, snapshot, snapshot.scenarios[0].events, [
  { legId: sampleLeg.id, delayDeltaMin: 30 },
]);
console.log(
  `What-If (+30m on ${sampleLeg.flightNumber}): feasible=${whatIf.plan.feasible}, time=${whatIf.evalTimeMs}ms, cost=$${whatIf.plan.metrics.totalCostUsd.toLocaleString()}`
);
