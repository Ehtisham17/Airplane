import OccCommandCenter from "@/components/OccCommandCenter";
import { getNetworkSnapshot } from "@/lib/data/network";
import { getAuditEntries, getPredictiveRiskRadar } from "@/lib/solver/auditStore";
import { solveIntegratedRecovery } from "@/lib/solver/tsnSolver";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const snapshot = getNetworkSnapshot();
  const initialScenario = snapshot.scenarios[0];
  const initialSolve = solveIntegratedRecovery(
    snapshot,
    initialScenario.id,
    initialScenario.events
  );
  const initialAudit = getAuditEntries();
  const predictiveRadar = getPredictiveRiskRadar();

  return (
    <OccCommandCenter
      airports={snapshot.airports}
      aircraft={snapshot.aircraft}
      crews={snapshot.crews}
      baselineLegs={snapshot.legs}
      scenarios={snapshot.scenarios}
      initialSolve={initialSolve}
      initialAudit={initialAudit}
      predictiveRadar={predictiveRadar}
    />
  );
}
