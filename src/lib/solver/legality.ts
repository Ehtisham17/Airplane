import { formatMinutesToHHMM } from "../data/network.ts";
import type {
  Aircraft,
  ConstraintViolation,
  CrewPairing,
  DisruptionEvent,
  FlightLeg,
} from "../types.ts";

/**
 * Simplified FAA Part 117 Table B Flight Duty Period (FDP) limit (hours)
 * based on report time of day and number of flight segments.
 */
export function computeFaaMaxFdpHours(reportMin: number, segments: number): number {
  const hour = Math.floor(((reportMin % 1440) + 1440) % 1440 / 60);
  let base: number;
  if (hour >= 7 && hour < 13) base = 14.0;
  else if (hour >= 5 && hour < 7) base = 13.0;
  else if (hour >= 13 && hour < 17) base = 12.5;
  else if (hour >= 17 && hour < 22) base = 12.0;
  else base = 10.5;

  const segPenalty = Math.max(0, segments - 2) * 0.5;
  return Math.max(9.0, Number((base - segPenalty).toFixed(2)));
}

export interface LegalityResult {
  feasible: boolean;
  violations: ConstraintViolation[];
  crewOvertimeHours: number;
  legalCrewCount: number;
  totalActiveCrews: number;
}

export function validateScheduleLegality(
  legs: FlightLeg[],
  aircraftList: Aircraft[],
  crews: CrewPairing[],
  disruptions: DisruptionEvent[]
): LegalityResult {
  const violations: ConstraintViolation[] = [];
  const acMap = new Map(aircraftList.map((a) => [a.id, a]));
  const crewMap = new Map(crews.map((c) => [c.id, c]));
  let vIdx = 1;

  const activeLegs = legs.filter((l) => l.status !== "CANCELLED");

  // 1. Airport Weather Closure checks
  const closures = disruptions.filter(
    (d) => d.type === "WEATHER_CLOSURE" && d.airportCode
  );
  for (const leg of activeLegs) {
    for (const cls of closures) {
      if (
        leg.origin === cls.airportCode &&
        leg.actualDepMin >= cls.startMin &&
        leg.actualDepMin < cls.endMin
      ) {
        violations.push({
          id: `V-${vIdx++}`,
          severity: "HARD_ILLEGAL",
          regulation: "AIRPORT_CLOSURE",
          entityType: "FLIGHT",
          entityId: leg.flightNumber,
          ruleCode: "ATC-GND-STOP",
          actualValue: `${formatMinutesToHHMM(leg.actualDepMin)} dep`,
          limitValue: `Closed ${formatMinutesToHHMM(cls.startMin)}-${formatMinutesToHHMM(cls.endMin)}`,
          message: `${leg.flightNumber} departs ${leg.origin} during active Ground Stop (${formatMinutesToHHMM(cls.startMin)}–${formatMinutesToHHMM(cls.endMin)}).`,
        });
      }
      if (
        leg.destination === cls.airportCode &&
        leg.actualArrMin > cls.startMin &&
        leg.actualArrMin < cls.endMin
      ) {
        violations.push({
          id: `V-${vIdx++}`,
          severity: "HARD_ILLEGAL",
          regulation: "AIRPORT_CLOSURE",
          entityType: "FLIGHT",
          entityId: leg.flightNumber,
          ruleCode: "ATC-ARR-STOP",
          actualValue: `${formatMinutesToHHMM(leg.actualArrMin)} arr`,
          limitValue: `Closed ${formatMinutesToHHMM(cls.startMin)}-${formatMinutesToHHMM(cls.endMin)}`,
          message: `${leg.flightNumber} arrives ${leg.destination} during active Ground Stop (${formatMinutesToHHMM(cls.startMin)}–${formatMinutesToHHMM(cls.endMin)}).`,
        });
      }
    }
  }

  // 2. Aircraft checks: AOG, Maintenance, Fleet Type, Continuity, Min Turnaround
  const legsByTail = new Map<string, FlightLeg[]>();
  for (const leg of activeLegs) {
    const arr = legsByTail.get(leg.aircraftId) ?? [];
    arr.push(leg);
    legsByTail.set(leg.aircraftId, arr);
  }

  const aogEvents = disruptions.filter((d) => d.type === "AOG_FAULT" && d.aircraftId);

  for (const [tailId, tailLegs] of legsByTail.entries()) {
    const ac = acMap.get(tailId);
    if (!ac) continue;
    tailLegs.sort((a, b) => a.actualDepMin - b.actualDepMin);

    // Check origin continuity from starting station
    if (tailLegs[0].origin !== ac.currentLocation) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "ROTATION_CONTINUITY",
        entityType: "AIRCRAFT",
        entityId: tailId,
        ruleCode: "AC-LOC-GAP",
        actualValue: `Starts @ ${tailLegs[0].origin}`,
        limitValue: `Positioned @ ${ac.currentLocation}`,
        message: `Tail ${tailId} is positioned at ${ac.currentLocation} but assigned ${tailLegs[0].flightNumber} departing ${tailLegs[0].origin}.`,
      });
    }

    for (let i = 0; i < tailLegs.length; i++) {
      const curr = tailLegs[i];

      if (curr.fleetType !== ac.fleetType) {
        violations.push({
          id: `V-${vIdx++}`,
          severity: "HARD_ILLEGAL",
          regulation: "FLEET_TYPE",
          entityType: "AIRCRAFT",
          entityId: tailId,
          ruleCode: "AC-TYPE-MISMATCH",
          actualValue: ac.fleetType,
          limitValue: curr.fleetType,
          message: `Tail ${tailId} (${ac.fleetType}) cannot operate ${curr.flightNumber} (requires ${curr.fleetType} capacity/range).`,
        });
      }

      // Check AOG conflicts
      for (const aog of aogEvents) {
        if (
          aog.aircraftId === tailId &&
          curr.actualDepMin < aog.endMin &&
          curr.actualArrMin > aog.startMin
        ) {
          violations.push({
            id: `V-${vIdx++}`,
            severity: "HARD_ILLEGAL",
            regulation: "AOG_CONFLICT",
            entityType: "AIRCRAFT",
            entityId: tailId,
            ruleCode: "MEL-AOG-GND",
            actualValue: `${curr.flightNumber} (${formatMinutesToHHMM(curr.actualDepMin)}-${formatMinutesToHHMM(curr.actualArrMin)})`,
            limitValue: `AOG until ${formatMinutesToHHMM(aog.endMin)}`,
            message: `Tail ${tailId} is grounded AOG (${aog.title}) through ${formatMinutesToHHMM(aog.endMin)} and cannot operate ${curr.flightNumber}.`,
          });
        }
      }

      // Check scheduled maintenance window
      if (
        ac.maintenanceWindow &&
        curr.actualDepMin < ac.maintenanceWindow.endMin &&
        curr.actualArrMin > ac.maintenanceWindow.startMin
      ) {
        violations.push({
          id: `V-${vIdx++}`,
          severity: "HARD_ILLEGAL",
          regulation: "AOG_CONFLICT",
          entityType: "AIRCRAFT",
          entityId: tailId,
          ruleCode: "MRO-ACHECK",
          actualValue: `${curr.flightNumber} ends ${formatMinutesToHHMM(curr.actualArrMin)}`,
          limitValue: `Maint @ ${formatMinutesToHHMM(ac.maintenanceWindow.startMin)}`,
          message: `${curr.flightNumber} overlaps mandatory maintenance window on ${tailId} at ${ac.maintenanceWindow.airport}.`,
        });
      }

      // Consecutive leg continuity & turnaround
      if (i > 0) {
        const prev = tailLegs[i - 1];
        if (prev.destination !== curr.origin) {
          violations.push({
            id: `V-${vIdx++}`,
            severity: "HARD_ILLEGAL",
            regulation: "ROTATION_CONTINUITY",
            entityType: "AIRCRAFT",
            entityId: tailId,
            ruleCode: "AC-ROT-BREAK",
            actualValue: `${prev.destination} -> ${curr.origin}`,
            limitValue: "Continuous leg chain",
            message: `Rotation break on ${tailId}: ${prev.flightNumber} lands ${prev.destination}, but ${curr.flightNumber} departs ${curr.origin}.`,
          });
        }
        const turnGap = curr.actualDepMin - prev.actualArrMin;
        if (turnGap < ac.minTurnaroundMin) {
          violations.push({
            id: `V-${vIdx++}`,
            severity: "HARD_ILLEGAL",
            regulation: "TURNAROUND_MIN",
            entityType: "AIRCRAFT",
            entityId: tailId,
            ruleCode: "MIN-TURN-VIOL",
            actualValue: `${turnGap}m`,
            limitValue: `${ac.minTurnaroundMin}m min`,
            message: `Tail ${tailId} has only ${turnGap}m turn between ${prev.flightNumber} and ${curr.flightNumber} at ${curr.origin} (min ${ac.minTurnaroundMin}m).`,
          });
        }
      }
    }
  }

  // 3. Crew Legality checks: FAA Part 117 & EASA FTL + Unavailability + Qualifications
  const legsByCrew = new Map<string, FlightLeg[]>();
  for (const leg of activeLegs) {
    const arr = legsByCrew.get(leg.crewId) ?? [];
    arr.push(leg);
    legsByCrew.set(leg.crewId, arr);
  }

  const crewUnavailEvents = disruptions.filter(
    (d) => d.type === "CREW_UNAVAILABLE" && d.crewId
  );

  let crewOvertimeHours = 0;
  let legalCrews = 0;

  for (const [crewId, crewLegs] of legsByCrew.entries()) {
    const crew = crewMap.get(crewId);
    if (!crew) continue;
    crewLegs.sort((a, b) => a.actualDepMin - b.actualDepMin);
    const vCountBefore = violations.length;

    // Unavailable check
    for (const ev of crewUnavailEvents) {
      if (ev.crewId === crewId) {
        const overlapping = crewLegs.find(
          (l) => l.actualDepMin < ev.endMin && l.actualArrMin > ev.startMin
        );
        if (overlapping) {
          violations.push({
            id: `V-${vIdx++}`,
            severity: "HARD_ILLEGAL",
            regulation: "FAA_PART_117",
            entityType: "CREW",
            entityId: crewId,
            ruleCode: "117.5-FIT-FOR-DUTY",
            actualValue: "Unfit / Unavailable",
            limitValue: "Fit for duty required",
            message: `Crew ${crewId} (${crew.captainName}) is marked unavailable (${ev.title}) and cannot operate ${overlapping.flightNumber}.`,
          });
        }
      }
    }

    // Rest check
    if (crew.restSinceLastDutyHours < 10.0) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "FAA_PART_117",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "117.25-MIN-REST",
        actualValue: `${crew.restSinceLastDutyHours.toFixed(1)}h`,
        limitValue: "10.0h min",
        message: `Crew ${crewId} has insufficient pre-duty rest (${crew.restSinceLastDutyHours.toFixed(1)}h < 10.0h FAA 117.25 minimum).`,
      });
    }

    // Qualification + spatial continuity
    if (crew.isStandby && crew.standbyAirport && crewLegs[0].origin !== crew.standbyAirport) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "ROTATION_CONTINUITY",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "CREW-POS-GAP",
        actualValue: `At ${crew.standbyAirport}`,
        limitValue: `Departs ${crewLegs[0].origin}`,
        message: `Standby crew ${crewId} is stationed at ${crew.standbyAirport} and cannot report for ${crewLegs[0].flightNumber} at ${crewLegs[0].origin} without deadhead positioning.`,
      });
    }

    for (let i = 0; i < crewLegs.length; i++) {
      const leg = crewLegs[i];
      if (!crew.qualifications.includes(leg.fleetType)) {
        violations.push({
          id: `V-${vIdx++}`,
          severity: "HARD_ILLEGAL",
          regulation: "FLEET_TYPE",
          entityType: "CREW",
          entityId: crewId,
          ruleCode: "TYPE-RATING",
          actualValue: crew.qualifications.join("/"),
          limitValue: leg.fleetType,
          message: `Crew ${crewId} lacks ${leg.fleetType} type rating for ${leg.flightNumber}.`,
        });
      }
      if (i > 0) {
        const prev = crewLegs[i - 1];
        if (prev.destination !== leg.origin) {
          violations.push({
            id: `V-${vIdx++}`,
            severity: "HARD_ILLEGAL",
            regulation: "ROTATION_CONTINUITY",
            entityType: "CREW",
            entityId: crewId,
            ruleCode: "CREW-MISCONN",
            actualValue: `${prev.destination} -> ${leg.origin}`,
            limitValue: "Connected pairing",
            message: `Crew ${crewId} ends ${prev.flightNumber} in ${prev.destination} and cannot operate ${leg.flightNumber} out of ${leg.origin}.`,
          });
        }
        const crewTurn = leg.actualDepMin - prev.actualArrMin;
        if (crewTurn < 30) {
          violations.push({
            id: `V-${vIdx++}`,
            severity: "HARD_ILLEGAL",
            regulation: "TURNAROUND_MIN",
            entityType: "CREW",
            entityId: crewId,
            ruleCode: "CREW-TURN-MIN",
            actualValue: `${crewTurn}m`,
            limitValue: "30m min",
            message: `Crew ${crewId} has only ${crewTurn}m between ${prev.flightNumber} and ${leg.flightNumber} (min 30m).`,
          });
        }
      }
    }

    // Duty & FDP limits
    const fdpStart = crew.isStandby
      ? crewLegs[0].actualDepMin - 45
      : Math.min(crew.dutyStartMin, crewLegs[0].actualDepMin - 45);
    const fdpEnd = crewLegs[crewLegs.length - 1].actualArrMin + 15;
    const fdpHours = (fdpEnd - fdpStart) / 60;
    const tableBMax = computeFaaMaxFdpHours(fdpStart, crewLegs.length);
    const effectiveMaxFdp = Math.min(crew.maxFdpHours, tableBMax);

    if (fdpHours > effectiveMaxFdp) {
      const over = fdpHours - effectiveMaxFdp;
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "FAA_PART_117",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "117.13-FDP-CAP",
        actualValue: `${fdpHours.toFixed(2)}h`,
        limitValue: `${effectiveMaxFdp.toFixed(2)}h`,
        message: `Crew ${crewId} (${crew.captainName}) exceeds FAA Part 117 FDP limit by +${over.toFixed(2)}h (${fdpHours.toFixed(2)}h > ${effectiveMaxFdp.toFixed(2)}h across ${crewLegs.length} legs).`,
      });
    } else if (fdpHours > 10.5) {
      crewOvertimeHours += fdpHours - 10.5;
    }

    // EASA FTL rolling duty caps
    const new7d = crew.duty7dHours + fdpHours;
    if (new7d > 60.0) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "EASA_FTL",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "ORO.FTL.210(a)(1)",
        actualValue: `${new7d.toFixed(1)}h / 7d`,
        limitValue: "60.0h / 7d",
        message: `Crew ${crewId} (${crew.captainName}) exceeds EASA 60h/7-day rolling duty cap by +${(new7d - 60.0).toFixed(1)}h (${new7d.toFixed(1)}h / 60.0h).`,
      });
    }

    const new14d = crew.duty14dHours + fdpHours;
    if (new14d > 110.0) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "EASA_FTL",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "ORO.FTL.210(a)(2)",
        actualValue: `${new14d.toFixed(1)}h / 14d`,
        limitValue: "110.0h / 14d",
        message: `Crew ${crewId} exceeds EASA 110h/14-day duty limit (${new14d.toFixed(1)}h / 110.0h).`,
      });
    }

    const new28d = crew.duty28dHours + fdpHours;
    if (new28d > 190.0) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "EASA_FTL",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "ORO.FTL.210(a)(3)",
        actualValue: `${new28d.toFixed(1)}h / 28d`,
        limitValue: "190.0h / 28d",
        message: `Crew ${crewId} exceeds EASA 190h/28-day duty limit (${new28d.toFixed(1)}h / 190.0h).`,
      });
    }

    const flight28d =
      crew.flight28dHours +
      crewLegs.reduce((acc, l) => acc + l.blockMin / 60, 0);
    if (flight28d > 100.0) {
      violations.push({
        id: `V-${vIdx++}`,
        severity: "HARD_ILLEGAL",
        regulation: "EASA_FTL",
        entityType: "CREW",
        entityId: crewId,
        ruleCode: "ORO.FTL.210(b)(1)",
        actualValue: `${flight28d.toFixed(1)}h / 28d`,
        limitValue: "100.0h / 28d",
        message: `Crew ${crewId} exceeds EASA 100h/28-day flight time cap (${flight28d.toFixed(1)}h / 100.0h).`,
      });
    }

    if (violations.length === vCountBefore) {
      legalCrews += 1;
    }
  }

  return {
    feasible: violations.filter((v) => v.severity === "HARD_ILLEGAL").length === 0,
    violations,
    crewOvertimeHours: Number(crewOvertimeHours.toFixed(2)),
    legalCrewCount: legalCrews,
    totalActiveCrews: legsByCrew.size,
  };
}
