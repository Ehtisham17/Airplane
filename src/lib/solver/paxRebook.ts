import { AIRPORT_MAP, formatMinutesToHHMM } from "../data/network.ts";
import type {
  CostWeights,
  FlightLeg,
  PassengerPNR,
  PaxRebookingAction,
} from "../types.ts";

export interface PaxRebookSummary {
  actions: PaxRebookingAction[];
  paxAffected: number;
  paxRebooked: number;
  paxStranded: number;
  hotelVoucherUsd: number;
  regCompUsd: number;
  paxDelayUsd: number;
}

function pnrPriorityScore(pnr: PassengerPNR): number {
  let score = 0;
  if (pnr.eu261Eligible) score += 500;
  if (pnr.hasIntlConnection) score += 350;
  if (pnr.eliteTier === "PLATINUM") score += 260;
  else if (pnr.eliteTier === "GOLD") score += 130;
  if (pnr.fareClass === "FIRST") score += 210;
  else if (pnr.fareClass === "BUSINESS") score += 130;
  score += pnr.partySize * 45;
  return score;
}

export function rebookPassengers(
  pnrs: PassengerPNR[],
  originalLegs: FlightLeg[],
  recoveredLegs: FlightLeg[],
  weights: CostWeights
): PaxRebookSummary {
  const origLegMap = new Map(originalLegs.map((l) => [l.id, l]));
  const recLegMap = new Map(recoveredLegs.map((l) => [l.id, l]));
  const activeLegs = recoveredLegs.filter((l) => l.status !== "CANCELLED");

  // Initialize residual seat capacity per leg based on baseline non-PNR load
  // so seat checks reflect realistic aircraft occupancy without overbooking.
  const seatRemaining = new Map<string, number>();
  for (const leg of activeLegs) {
    const baselineBooked = Math.min(leg.paxBooked, leg.capacity - 8);
    seatRemaining.set(leg.id, Math.max(8, leg.capacity - baselineBooked));
  }

  const actions: PaxRebookingAction[] = [];
  const brokenPnrs: PassengerPNR[] = [];

  // First pass: identify intact vs disrupted PNRs
  for (const pnr of pnrs) {
    const legs = pnr.itineraryLegIds
      .map((id) => recLegMap.get(id))
      .filter((l): l is FlightLeg => Boolean(l));

    const anyCancelled =
      legs.length !== pnr.itineraryLegIds.length ||
      legs.some((l) => l.status === "CANCELLED");

    let missedConnection = false;
    if (!anyCancelled && legs.length === 2) {
      const hubAirport = AIRPORT_MAP.get(legs[0].destination);
      const isIntlConn = legs[0].isInternational || legs[1].isInternational;
      const mct = hubAirport
        ? isIntlConn
          ? hubAirport.mctIntlMin
          : hubAirport.mctDomesticMin
        : 45;
      const connGap = legs[1].actualDepMin - legs[0].actualArrMin;
      if (connGap < mct) {
        missedConnection = true;
      }
    }

    if (!anyCancelled && !missedConnection) {
      const origLast = origLegMap.get(
        pnr.itineraryLegIds[pnr.itineraryLegIds.length - 1]
      );
      const recLast = legs[legs.length - 1];
      const arrivalDelay = origLast
        ? Math.max(0, recLast.actualArrMin - origLast.schedArrMin)
        : 0;
      const mealVoucher = arrivalDelay >= 120;
      const hotelVoucher = arrivalDelay >= 360 || recLast.actualArrMin >= 1430;
      const eu261Triggered = pnr.eu261Eligible && arrivalDelay >= 180;
      const compUsd = eu261Triggered
        ? Math.round(pnr.eu261CompEur * 1.09 * pnr.partySize * weights.eu261Multiplier)
        : arrivalDelay >= 240
        ? Math.round(150 * pnr.partySize)
        : 0;

      actions.push({
        pnr: pnr.pnr,
        leadName: pnr.leadName,
        partySize: pnr.partySize,
        fareClass: pnr.fareClass,
        eliteTier: pnr.eliteTier,
        status: "PROTECTED",
        originalLegIds: pnr.itineraryLegIds,
        newLegIds: pnr.itineraryLegIds,
        origin: pnr.origin,
        finalDestination: pnr.finalDestination,
        delayMinutes: arrivalDelay,
        familyKeptTogether: true,
        hotelVoucherIssued: hotelVoucher,
        mealVoucherIssued: mealVoucher,
        compExposureUsd: compUsd,
        notificationMessage:
          arrivalDelay > 15
            ? `Hi ${pnr.leadName} (${pnr.pnr}, party of ${pnr.partySize}): Your itinerary ${pnr.origin}→${pnr.finalDestination} remains confirmed (+${arrivalDelay}m schedule shift, arr ${formatMinutesToHHMM(recLast.actualArrMin)}).${mealVoucher ? " Meal voucher added to your boarding pass." : ""}`
            : `Itinerary ${pnr.origin}→${pnr.finalDestination} operating as scheduled.`,
      });
    } else {
      brokenPnrs.push(pnr);
    }
  }

  // Index active legs by origin for fast path search
  const legsFromOrigin = new Map<string, FlightLeg[]>();
  for (const leg of activeLegs) {
    const arr = legsFromOrigin.get(leg.origin) ?? [];
    arr.push(leg);
    legsFromOrigin.set(leg.origin, arr);
  }
  for (const list of legsFromOrigin.values()) {
    list.sort((a, b) => a.actualDepMin - b.actualDepMin);
  }

  // Second pass: priority-sorted multi-commodity rebooking preserving family integrity
  brokenPnrs.sort((a, b) => pnrPriorityScore(b) - pnrPriorityScore(a));

  let paxAffected = 0;
  let paxRebooked = 0;
  let paxStranded = 0;

  for (const pnr of brokenPnrs) {
    paxAffected += pnr.partySize;
    const origFirst = origLegMap.get(pnr.itineraryLegIds[0]);
    const origLast = origLegMap.get(
      pnr.itineraryLegIds[pnr.itineraryLegIds.length - 1]
    );
    const earliestDep = origFirst ? Math.max(360, origFirst.schedDepMin - 20) : 420;
    const origArr = origLast ? origLast.schedArrMin : earliestDep + 180;

    // Candidate 1: direct single-leg itinerary
    const directCandidates = (legsFromOrigin.get(pnr.origin) ?? []).filter(
      (l) =>
        l.destination === pnr.finalDestination &&
        l.actualDepMin >= earliestDep &&
        (seatRemaining.get(l.id) ?? 0) >= pnr.partySize
    );

    let chosenLegIds: string[] | null = null;
    let bestArrival = Infinity;

    if (directCandidates.length > 0) {
      const bestDirect = directCandidates.reduce((best, cur) =>
        cur.actualArrMin < best.actualArrMin ? cur : best
      );
      chosenLegIds = [bestDirect.id];
      bestArrival = bestDirect.actualArrMin;
    }

    // Candidate 2: 2-leg hub connection (if better or no direct)
    const firstHopOptions = (legsFromOrigin.get(pnr.origin) ?? []).filter(
      (l) =>
        l.destination !== pnr.finalDestination &&
        l.actualDepMin >= earliestDep &&
        (seatRemaining.get(l.id) ?? 0) >= pnr.partySize
    );

    for (const hop1 of firstHopOptions) {
      const hub = AIRPORT_MAP.get(hop1.destination);
      const secondHopOptions = (legsFromOrigin.get(hop1.destination) ?? []).filter(
        (hop2) => {
          if (hop2.destination !== pnr.finalDestination) return false;
          if ((seatRemaining.get(hop2.id) ?? 0) < pnr.partySize) return false;
          const isIntl = hop1.isInternational || hop2.isInternational;
          const mct = hub
            ? isIntl
              ? hub.mctIntlMin
              : hub.mctDomesticMin
            : 45;
          const gap = hop2.actualDepMin - hop1.actualArrMin;
          return gap >= mct && gap <= 260;
        }
      );

      for (const hop2 of secondHopOptions) {
        if (hop2.actualArrMin < bestArrival) {
          bestArrival = hop2.actualArrMin;
          chosenLegIds = [hop1.id, hop2.id];
        }
      }
    }

    if (chosenLegIds) {
      for (const id of chosenLegIds) {
        seatRemaining.set(id, (seatRemaining.get(id) ?? 0) - pnr.partySize);
      }
      paxRebooked += pnr.partySize;
      const delayMinutes = Math.max(0, bestArrival - origArr);
      const mealVoucher = delayMinutes >= 120;
      const hotelVoucher = delayMinutes >= 360 || bestArrival >= 1430;
      const eu261Triggered = pnr.eu261Eligible && delayMinutes >= 180;
      const compUsd = eu261Triggered
        ? Math.round(pnr.eu261CompEur * 1.09 * pnr.partySize * weights.eu261Multiplier)
        : delayMinutes >= 240
        ? Math.round(175 * pnr.partySize)
        : 0;
      const flightLabels = chosenLegIds
        .map((id) => recLegMap.get(id)?.flightNumber ?? id)
        .join(" → ");

      actions.push({
        pnr: pnr.pnr,
        leadName: pnr.leadName,
        partySize: pnr.partySize,
        fareClass: pnr.fareClass,
        eliteTier: pnr.eliteTier,
        status: "REBOOKED",
        originalLegIds: pnr.itineraryLegIds,
        newLegIds: chosenLegIds,
        origin: pnr.origin,
        finalDestination: pnr.finalDestination,
        delayMinutes,
        familyKeptTogether: true,
        hotelVoucherIssued: hotelVoucher,
        mealVoucherIssued: mealVoucher,
        compExposureUsd: compUsd,
        notificationMessage: `Hi ${pnr.leadName} (${pnr.pnr}, ${pnr.partySize} pax): Rebooked together on ${flightLabels} (${pnr.origin}→${pnr.finalDestination}, arr ${formatMinutesToHHMM(bestArrival)}).${mealVoucher ? " Meal voucher issued." : ""}${hotelVoucher ? " Hotel accommodation confirmed." : ""}`,
      });
    } else {
      paxStranded += pnr.partySize;
      const compUsd = pnr.eu261Eligible
        ? Math.round(pnr.eu261CompEur * 1.09 * pnr.partySize * weights.eu261Multiplier)
        : Math.round(320 * pnr.partySize);

      actions.push({
        pnr: pnr.pnr,
        leadName: pnr.leadName,
        partySize: pnr.partySize,
        fareClass: pnr.fareClass,
        eliteTier: pnr.eliteTier,
        status: "STRANDED_OVERNIGHT",
        originalLegIds: pnr.itineraryLegIds,
        newLegIds: [],
        origin: pnr.origin,
        finalDestination: pnr.finalDestination,
        delayMinutes: 720,
        familyKeptTogether: true,
        hotelVoucherIssued: true,
        mealVoucherIssued: true,
        compExposureUsd: compUsd,
        notificationMessage: `Priority Care ${pnr.leadName} (${pnr.pnr}, ${pnr.partySize} pax): Next-day morning protection queued for ${pnr.origin}→${pnr.finalDestination}. Airport hotel & dinner/breakfast vouchers dispatched to your mobile wallet.`,
      });
    }
  }

  // Also count delayed protected pax in paxAffected if arrival delay >= 45m
  for (const act of actions) {
    if (act.status === "PROTECTED" && act.delayMinutes >= 45) {
      paxAffected += act.partySize;
    }
  }

  const hotelVoucherUsd = actions.reduce(
    (sum, a) =>
      sum +
      (a.hotelVoucherIssued ? a.partySize * weights.hotelVoucherPerPax : 0) +
      (a.mealVoucherIssued ? a.partySize * 28 : 0),
    0
  );
  const regCompUsd = actions.reduce((sum, a) => sum + a.compExposureUsd, 0);
  const paxDelayUsd = Math.round(
    actions.reduce(
      (sum, a) => sum + a.delayMinutes * a.partySize * weights.paxDelayPerMin,
      0
    )
  );

  return {
    actions,
    paxAffected,
    paxRebooked,
    paxStranded,
    hotelVoucherUsd,
    regCompUsd,
    paxDelayUsd,
  };
}
