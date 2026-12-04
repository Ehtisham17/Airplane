import { NextRequest, NextResponse } from "next/server";
import { appendAuditEntry, getAuditEntries } from "@/lib/solver/auditStore";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { planName, scenarioId, totalCostUsd, paxNotifiedCount, voucherCount } = body;

    appendAuditEntry({
      actor: "AOCC Duty Manager",
      actionType: "PLAN_APPROVED",
      summary: `Executed ${planName} for scenario [${scenarioId}] ($${Number(totalCostUsd ?? 0).toLocaleString("en-US")})`,
      details: "Flight releases, tail swaps, and FAA Part 117 / EASA FTL crew pairing updates published to dispatch.",
    });

    appendAuditEntry({
      actor: "VECTRA PaxCare Loop",
      actionType: "PAX_NOTIFIED",
      summary: `Dispatched ${paxNotifiedCount ?? 0} unified PNR rebooking alerts & ${voucherCount ?? 0} digital hotel/meal vouchers`,
      details: "Call center, gate agents, and mobile app synchronized with approved recovery itinerary.",
    });

    return NextResponse.json({
      ok: true,
      approvedAt: new Date().toISOString(),
      entries: getAuditEntries(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to approve plan" },
      { status: 400 }
    );
  }
}
