import { NextResponse } from "next/server";
import { getAuditEntries, getPredictiveRiskRadar } from "@/lib/solver/auditStore";

export async function GET() {
  return NextResponse.json({
    entries: getAuditEntries(),
    predictiveRadar: getPredictiveRiskRadar(),
  });
}
