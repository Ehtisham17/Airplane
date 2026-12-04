import { NextResponse } from "next/server";
import { getNetworkSnapshot } from "@/lib/data/network";

export async function GET() {
  const snapshot = getNetworkSnapshot();
  return NextResponse.json({
    airports: snapshot.airports,
    aircraft: snapshot.aircraft,
    crews: snapshot.crews,
    legs: snapshot.legs,
    pnrCount: snapshot.pnrs.length,
    totalPassengers: snapshot.pnrs.reduce((sum, p) => sum + p.partySize, 0),
    scenarios: snapshot.scenarios,
  });
}
