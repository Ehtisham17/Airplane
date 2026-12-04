import type {
  Aircraft,
  Airport,
  CrewPairing,
  DisruptionScenario,
  FleetType,
  FlightLeg,
  NetworkSnapshot,
  PassengerPNR,
} from "../types.ts";

export const AIRPORTS: Airport[] = [
  {
    code: "SEA",
    name: "Seattle-Tacoma Intl",
    city: "Seattle",
    region: "US",
    isHub: false,
    lat: 47.45,
    lon: -122.31,
    svgX: 95,
    svgY: 96,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 42,
  },
  {
    code: "SFO",
    name: "San Francisco Intl",
    city: "San Francisco",
    region: "US",
    isHub: false,
    lat: 37.62,
    lon: -122.38,
    svgX: 78,
    svgY: 228,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 48,
  },
  {
    code: "LAX",
    name: "Los Angeles Intl",
    city: "Los Angeles",
    region: "US",
    isHub: false,
    lat: 33.94,
    lon: -118.41,
    svgX: 122,
    svgY: 298,
    mctDomesticMin: 40,
    mctIntlMin: 60,
    hourlySlotCapacity: 60,
  },
  {
    code: "DEN",
    name: "Denver Intl",
    city: "Denver",
    region: "US",
    isHub: false,
    lat: 39.86,
    lon: -104.67,
    svgX: 278,
    svgY: 222,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 56,
  },
  {
    code: "DFW",
    name: "Dallas/Fort Worth Intl",
    city: "Dallas",
    region: "US",
    isHub: true,
    lat: 32.9,
    lon: -97.04,
    svgX: 378,
    svgY: 334,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 74,
  },
  {
    code: "ORD",
    name: "Chicago O'Hare Intl",
    city: "Chicago",
    region: "US",
    isHub: true,
    lat: 41.97,
    lon: -87.91,
    svgX: 492,
    svgY: 186,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 78,
  },
  {
    code: "ATL",
    name: "Hartsfield-Jackson Atlanta",
    city: "Atlanta",
    region: "US",
    isHub: false,
    lat: 33.64,
    lon: -84.43,
    svgX: 545,
    svgY: 318,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 68,
  },
  {
    code: "MIA",
    name: "Miami Intl",
    city: "Miami",
    region: "US",
    isHub: false,
    lat: 25.79,
    lon: -80.29,
    svgX: 602,
    svgY: 432,
    mctDomesticMin: 40,
    mctIntlMin: 60,
    hourlySlotCapacity: 46,
  },
  {
    code: "JFK",
    name: "John F. Kennedy Intl",
    city: "New York",
    region: "US",
    isHub: true,
    lat: 40.64,
    lon: -73.78,
    svgX: 682,
    svgY: 202,
    mctDomesticMin: 40,
    mctIntlMin: 60,
    hourlySlotCapacity: 72,
  },
  {
    code: "BOS",
    name: "Boston Logan Intl",
    city: "Boston",
    region: "US",
    isHub: false,
    lat: 42.36,
    lon: -71.01,
    svgX: 722,
    svgY: 162,
    mctDomesticMin: 35,
    mctIntlMin: 55,
    hourlySlotCapacity: 44,
  },
  {
    code: "LHR",
    name: "London Heathrow",
    city: "London",
    region: "EU",
    isHub: false,
    lat: 51.47,
    lon: -0.45,
    svgX: 892,
    svgY: 118,
    mctDomesticMin: 45,
    mctIntlMin: 60,
    hourlySlotCapacity: 64,
  },
  {
    code: "FRA",
    name: "Frankfurt Airport",
    city: "Frankfurt",
    region: "EU",
    isHub: false,
    lat: 50.03,
    lon: 8.57,
    svgX: 944,
    svgY: 162,
    mctDomesticMin: 45,
    mctIntlMin: 60,
    hourlySlotCapacity: 58,
  },
];

export const AIRPORT_MAP = new Map<string, Airport>(
  AIRPORTS.map((a) => [a.code, a])
);

const BLOCK_TABLE: Record<string, [number, number]> = {
  "ORD-JFK": [135, 1190],
  "JFK-ORD": [145, 1190],
  "ORD-DFW": [140, 1290],
  "DFW-ORD": [135, 1290],
  "ORD-DEN": [145, 1430],
  "DEN-ORD": [140, 1430],
  "ORD-ATL": [115, 975],
  "ATL-ORD": [120, 975],
  "ORD-BOS": [135, 1390],
  "BOS-ORD": [145, 1390],
  "ORD-LAX": [250, 2805],
  "LAX-ORD": [235, 2805],
  "ORD-SFO": [260, 2970],
  "SFO-ORD": [245, 2970],
  "ORD-SEA": [250, 2760],
  "SEA-ORD": [235, 2760],
  "ORD-MIA": [180, 1925],
  "MIA-ORD": [185, 1925],
  "DFW-LAX": [195, 1985],
  "LAX-DFW": [185, 1985],
  "DFW-DEN": [115, 1030],
  "DEN-DFW": [115, 1030],
  "DFW-ATL": [125, 1175],
  "ATL-DFW": [130, 1175],
  "DFW-MIA": [165, 1805],
  "MIA-DFW": [170, 1805],
  "DFW-JFK": [205, 2235],
  "JFK-DFW": [220, 2235],
  "DFW-SFO": [220, 2355],
  "SFO-DFW": [205, 2355],
  "JFK-BOS": [75, 300],
  "BOS-JFK": [80, 300],
  "JFK-ATL": [140, 1220],
  "ATL-JFK": [135, 1220],
  "JFK-MIA": [175, 1755],
  "MIA-JFK": [170, 1755],
  "JFK-LAX": [345, 3980],
  "LAX-JFK": [320, 3980],
  "JFK-SFO": [360, 4160],
  "SFO-JFK": [330, 4160],
  "JFK-LHR": [410, 5540],
  "LHR-JFK": [450, 5540],
  "JFK-FRA": [445, 6200],
  "FRA-JFK": [485, 6200],
  "ORD-LHR": [455, 6360],
  "LHR-ORD": [495, 6360],
  "DFW-LHR": [520, 7640],
  "LHR-DFW": [560, 7640],
};

export function getRouteTiming(origin: string, destination: string): { blockMin: number; distanceKm: number } {
  const key = `${origin}-${destination}`;
  if (BLOCK_TABLE[key]) {
    return { blockMin: BLOCK_TABLE[key][0], distanceKm: BLOCK_TABLE[key][1] };
  }
  const a = AIRPORT_MAP.get(origin);
  const b = AIRPORT_MAP.get(destination);
  if (!a || !b) return { blockMin: 150, distanceKm: 1400 };
  const dLat = (b.lat - a.lat) * 111;
  const dLon = (b.lon - a.lon) * 85;
  const dist = Math.max(350, Math.round(Math.sqrt(dLat * dLat + dLon * dLon)));
  const block = Math.max(70, Math.round(dist / 13.2 + 35));
  return { blockMin: block, distanceKm: dist };
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const CAPTAIN_NAMES = [
  "Capt. M. Vance", "Capt. R. Delgado", "Capt. S. Lindqvist", "Capt. D. Okafor",
  "Capt. K. Takahashi", "Capt. E. Moreau", "Capt. J. Mercer", "Capt. A. Kowalski",
  "Capt. L. Haddad", "Capt. T. Callahan", "Capt. N. Patel", "Capt. C. Novak",
  "Capt. H. Lind", "Capt. B. Alvarez", "Capt. P. Reid", "Capt. G. Rossi",
  "Capt. W. Brooks", "Capt. Y. Chen", "Capt. F. Weber", "Capt. I. Sorokin",
  "Capt. R. Al-Mansoor", "Capt. K. O'Connor", "Capt. M. Tanaka", "Capt. D. Santos",
  "Capt. J. Park", "Capt. S. Fischer", "Capt. A. Mensah", "Capt. E. Solberg",
  "Capt. T. Gallagher", "Capt. C. Silva", "Capt. L. Bergstrom", "Capt. N. Kapoor",
  "Capt. H. Kim", "Capt. B. Jensen", "Capt. P. Laurent", "Capt. G. Costa",
  "Capt. W. Bennett", "Capt. Y. Sato", "Capt. F. Hoffman", "Capt. I. Morales",
];

const FO_NAMES = [
  "FO J. Reyes", "FO A. Lind", "FO K. Mensah", "FO M. Dubois",
  "FO S. Cho", "FO R. Byrne", "FO T. Nguyen", "FO E. Rossi",
  "FO D. Grant", "FO L. Hoffman", "FO C. Navarro", "FO P. Singh",
  "FO H. Larsen", "FO N. Alvarez", "FO B. Walsh", "FO G. Costa",
  "FO W. Park", "FO Y. Lin", "FO F. Becker", "FO I. Petrov",
];

const PAX_LAST_NAMES = [
  "Kowalski", "Patel", "Chen", "Morales", "Okafor", "Lindholm", "Takahashi",
  "Alvarez", "Mercer", "Haddad", "Sullivan", "Nakamura", "Rossi", "Brooks",
  "Silva", "Weber", "Sorokin", "Kapoor", "Jensen", "Gallagher", "Berg",
  "Vargas", "Kim", "Bennett", "Laurent", "Fernandez", "Gupta", "Fischer",
];

interface RotationTemplate {
  tail: string;
  fleet: FleetType;
  base: string;
  routeCycle: string[]; // e.g., ["ORD", "JFK", "ORD", "DEN", "ORD"] -> 4 legs
  startDepMin: number;
  duty7dHours: number;
  nearFdpLimit?: boolean;
}

const ROTATION_TEMPLATES: RotationTemplate[] = [
  // ORD Hub Narrowbodies (A320neo & B737-8)
  { tail: "N401VA", fleet: "A320neo", base: "ORD", routeCycle: ["ORD", "JFK", "ORD", "DEN", "ORD"], startDepMin: 390, duty7dHours: 51.5 },
  { tail: "N402VA", fleet: "A320neo", base: "ORD", routeCycle: ["ORD", "BOS", "ORD", "ATL", "ORD"], startDepMin: 410, duty7dHours: 56.8, nearFdpLimit: true },
  { tail: "N403VA", fleet: "A320neo", base: "ORD", routeCycle: ["ORD", "DFW", "ORD", "MIA", "ORD"], startDepMin: 430, duty7dHours: 58.2, nearFdpLimit: true },
  { tail: "N404VA", fleet: "A320neo", base: "ORD", routeCycle: ["ORD", "LAX", "ORD", "BOS", "ORD"], startDepMin: 450, duty7dHours: 46.0 },
  { tail: "N405VA", fleet: "A320neo", base: "ORD", routeCycle: ["ORD", "DEN", "ORD", "JFK", "ORD"], startDepMin: 480, duty7dHours: 49.5 },
  { tail: "N406VA", fleet: "B737-8", base: "ORD", routeCycle: ["ORD", "ATL", "ORD", "DFW", "ORD"], startDepMin: 400, duty7dHours: 57.4, nearFdpLimit: true },
  { tail: "N407VA", fleet: "B737-8", base: "ORD", routeCycle: ["ORD", "SFO", "ORD", "ATL", "ORD"], startDepMin: 440, duty7dHours: 44.2 },
  { tail: "N408VA", fleet: "B737-8", base: "ORD", routeCycle: ["ORD", "SEA", "ORD", "DEN", "ORD"], startDepMin: 470, duty7dHours: 48.0 },
  { tail: "N409VA", fleet: "A320neo", base: "ORD", routeCycle: ["DEN", "ORD", "JFK", "ORD", "ATL"], startDepMin: 420, duty7dHours: 52.0 },
  { tail: "N410VA", fleet: "B737-8", base: "ORD", routeCycle: ["ATL", "ORD", "MIA", "ORD", "DFW"], startDepMin: 460, duty7dHours: 55.5 },

  // DFW Hub Narrowbodies
  { tail: "N501VA", fleet: "B737-8", base: "DFW", routeCycle: ["DFW", "DEN", "DFW", "ATL", "DFW"], startDepMin: 385, duty7dHours: 57.9, nearFdpLimit: true },
  { tail: "N502VA", fleet: "B737-8", base: "DFW", routeCycle: ["DFW", "LAX", "DFW", "ORD", "DFW"], startDepMin: 415, duty7dHours: 53.0 },
  { tail: "N503VA", fleet: "B737-8", base: "DFW", routeCycle: ["DFW", "MIA", "DFW", "JFK", "DFW"], startDepMin: 435, duty7dHours: 49.0 },
  { tail: "N504VA", fleet: "A320neo", base: "DFW", routeCycle: ["DFW", "ORD", "DFW", "SFO", "DFW"], startDepMin: 455, duty7dHours: 56.2, nearFdpLimit: true },
  { tail: "N505VA", fleet: "A320neo", base: "DFW", routeCycle: ["DFW", "ATL", "DFW", "DEN", "DFW"], startDepMin: 490, duty7dHours: 43.5 },
  { tail: "N506VA", fleet: "B737-8", base: "DFW", routeCycle: ["DFW", "JFK", "DFW", "MIA", "DFW"], startDepMin: 510, duty7dHours: 47.0 },
  { tail: "N507VA", fleet: "A320neo", base: "DFW", routeCycle: ["LAX", "DFW", "ORD", "DFW", "DEN"], startDepMin: 405, duty7dHours: 54.0 },
  { tail: "N508VA", fleet: "B737-8", base: "DFW", routeCycle: ["MIA", "DFW", "DEN", "DFW", "ATL"], startDepMin: 445, duty7dHours: 58.5, nearFdpLimit: true },

  // JFK Hub Narrowbodies
  { tail: "N601VA", fleet: "A320neo", base: "JFK", routeCycle: ["JFK", "BOS", "JFK", "ATL", "JFK"], startDepMin: 395, duty7dHours: 50.0 },
  { tail: "N602VA", fleet: "A320neo", base: "JFK", routeCycle: ["JFK", "MIA", "JFK", "ORD", "JFK"], startDepMin: 425, duty7dHours: 57.1, nearFdpLimit: true },
  { tail: "N603VA", fleet: "A320neo", base: "JFK", routeCycle: ["JFK", "ORD", "JFK", "BOS", "JFK"], startDepMin: 465, duty7dHours: 45.5 },
  { tail: "N604VA", fleet: "B737-8", base: "JFK", routeCycle: ["JFK", "ATL", "JFK", "MIA", "JFK"], startDepMin: 405, duty7dHours: 52.8 },
  { tail: "N605VA", fleet: "B737-8", base: "JFK", routeCycle: ["JFK", "DFW", "JFK", "BOS", "JFK"], startDepMin: 445, duty7dHours: 48.3 },
  { tail: "N606VA", fleet: "A320neo", base: "JFK", routeCycle: ["BOS", "JFK", "MIA", "JFK", "ORD"], startDepMin: 485, duty7dHours: 56.4 },

  // Widebodies (B787-9 Transcon & Transatlantic EU261)
  { tail: "N701VA", fleet: "B787-9", base: "JFK", routeCycle: ["JFK", "LAX", "JFK"], startDepMin: 450, duty7dHours: 44.0 },
  { tail: "N702VA", fleet: "B787-9", base: "JFK", routeCycle: ["JFK", "LHR", "JFK"], startDepMin: 570, duty7dHours: 51.0 },
  { tail: "N703VA", fleet: "B787-9", base: "JFK", routeCycle: ["JFK", "FRA", "JFK"], startDepMin: 610, duty7dHours: 48.0 },
  { tail: "N704VA", fleet: "B787-9", base: "ORD", routeCycle: ["ORD", "LHR", "ORD"], startDepMin: 590, duty7dHours: 53.5 },
  { tail: "N705VA", fleet: "B787-9", base: "DFW", routeCycle: ["DFW", "LHR", "DFW"], startDepMin: 630, duty7dHours: 46.5 },
  { tail: "N706VA", fleet: "B787-9", base: "JFK", routeCycle: ["JFK", "SFO", "JFK"], startDepMin: 495, duty7dHours: 49.0 },
];

function buildNetwork(): NetworkSnapshot {
  const rand = seededRand(20261204);
  const aircraft: Aircraft[] = [];
  const crews: CrewPairing[] = [];
  const legs: FlightLeg[] = [];
  const pnrs: PassengerPNR[] = [];

  let flightNumCounter = 101;

  ROTATION_TEMPLATES.forEach((tpl, idx) => {
    const cap = tpl.fleet === "B787-9" ? 296 : tpl.fleet === "A320neo" ? 180 : 178;
    const minTurn = tpl.fleet === "B787-9" ? 65 : 35;

    aircraft.push({
      id: tpl.tail,
      tailNumber: tpl.tail,
      fleetType: tpl.fleet,
      capacity: cap,
      homeBase: tpl.base,
      currentLocation: tpl.routeCycle[0],
      minTurnaroundMin: minTurn,
      status: "ACTIVE",
      maintenanceWindow:
        idx % 7 === 3
          ? {
              startMin: 1410,
              endMin: 1560,
              airport: tpl.base,
              reason: "Scheduled A-Check overnight line inspection",
            }
          : null,
    });

    const crewId = `CP-${101 + idx * 2}`;
    const pmCrewId = `CP-${102 + idx * 2}`;
    const legIdsAll: string[] = [];
    let cursorMin = tpl.startDepMin;

    for (let s = 0; s < tpl.routeCycle.length - 1; s++) {
      const origin = tpl.routeCycle[s];
      const destination = tpl.routeCycle[s + 1];
      const { blockMin, distanceKm } = getRouteTiming(origin, destination);
      const isIntl =
        origin === "LHR" || origin === "FRA" || destination === "LHR" || destination === "FRA";
      const legId = `VA-${flightNumCounter}`;
      const dep = cursorMin;
      const arr = dep + blockMin;
      const loadFactor = 0.72 + rand() * 0.21;
      const paxBooked = Math.min(cap - 4, Math.round(cap * loadFactor));

      // Split 4-leg rotations (AM crew legs 0-1, PM crew legs 2-3) and 2-leg widebodies (outbound/inbound crews)
      const useSecondCrew =
        tpl.fleet === "B787-9" ? s >= 1 : s >= 2;
      const assignedCrew = useSecondCrew ? pmCrewId : crewId;

      legs.push({
        id: legId,
        flightNumber: `VA ${flightNumCounter}`,
        origin,
        destination,
        schedDepMin: dep,
        schedArrMin: arr,
        blockMin,
        aircraftId: tpl.tail,
        crewId: assignedCrew,
        fleetType: tpl.fleet,
        isInternational: isIntl,
        distanceKm,
        paxBooked,
        capacity: cap,
        status: "ON_TIME",
        actualDepMin: dep,
        actualArrMin: arr,
        delayMin: 0,
      });

      legIdsAll.push(legId);
      flightNumCounter += 1;
      const turnaroundPadding = minTurn + 15 + Math.floor(rand() * 15);
      cursorMin = arr + turnaroundPadding;
    }

    const amLegs = legs.filter((l) => l.crewId === crewId);
    const pmLegs = legs.filter((l) => l.crewId === pmCrewId);

    const makeCrewPairing = (
      cId: string,
      cLegs: FlightLeg[],
      nameOffset: number,
      priorTargetTotal7d: number,
      tightFdp: boolean
    ) => {
      if (cLegs.length === 0) return;
      const fdpStart = cLegs[0].schedDepMin - 45;
      const fdpEnd = cLegs[cLegs.length - 1].schedArrMin + 15;
      const todayDutyH = (fdpEnd - fdpStart) / 60;
      const prior7d = Number(Math.max(18, priorTargetTotal7d - todayDutyH).toFixed(1));
      const maxFdp = tightFdp
        ? Number((todayDutyH + 0.65).toFixed(2))
        : tpl.fleet === "B787-9"
        ? 14.0
        : 12.5;

      crews.push({
        id: cId,
        captainName: CAPTAIN_NAMES[(idx + nameOffset) % CAPTAIN_NAMES.length],
        foName: FO_NAMES[(idx + nameOffset) % FO_NAMES.length],
        base: cLegs[0].origin === "LHR" || cLegs[0].origin === "FRA" ? tpl.base : cLegs[0].origin,
        qualifications:
          (idx + nameOffset) % 4 === 0 && tpl.fleet !== "B787-9"
            ? ["A320neo", "B737-8"]
            : [tpl.fleet],
        isStandby: false,
        dutyStartMin: fdpStart,
        restSinceLastDutyHours: tightFdp ? 10.5 : 14.0,
        duty7dHours: prior7d,
        duty14dHours: Number((prior7d * 1.65).toFixed(1)),
        duty28dHours: Number((prior7d * 2.65).toFixed(1)),
        flight28dHours: Number((prior7d * 1.25).toFixed(1)),
        maxFdpHours: maxFdp,
        assignedLegIds: cLegs.map((l) => l.id),
      });
    };

    makeCrewPairing(crewId, amLegs, 0, tpl.duty7dHours, Boolean(tpl.nearFdpLimit));
    makeCrewPairing(
      pmCrewId,
      pmLegs,
      7,
      tpl.nearFdpLimit ? 58.4 : Math.max(38, tpl.duty7dHours - 4),
      Boolean(tpl.nearFdpLimit)
    );
  });

  // Add 4 Standby Spare Aircraft at Hubs
  const spares: Array<{ tail: string; fleet: FleetType; base: string }> = [
    { tail: "N499VA", fleet: "A320neo", base: "ORD" },
    { tail: "N599VA", fleet: "B737-8", base: "DFW" },
    { tail: "N699VA", fleet: "A320neo", base: "JFK" },
    { tail: "N799VA", fleet: "B787-9", base: "JFK" },
  ];
  spares.forEach((sp) => {
    aircraft.push({
      id: sp.tail,
      tailNumber: sp.tail,
      fleetType: sp.fleet,
      capacity: sp.fleet === "B787-9" ? 296 : sp.fleet === "A320neo" ? 180 : 178,
      homeBase: sp.base,
      currentLocation: sp.base,
      minTurnaroundMin: sp.fleet === "B787-9" ? 65 : 35,
      status: "STANDBY",
      maintenanceWindow: null,
    });
  });

  // Add 9 Standby Reserve Crew Pairings at Hubs (plus 1 near-limit reserve trap crew)
  const reserveConfigs: Array<{
    id: string;
    base: string;
    quals: FleetType[];
    duty7d: number;
    maxFdp: number;
    rest: number;
  }> = [
    { id: "CP-R01", base: "ORD", quals: ["A320neo", "B737-8"], duty7d: 28.0, maxFdp: 13.5, rest: 18.0 },
    { id: "CP-R02", base: "ORD", quals: ["A320neo", "B737-8"], duty7d: 31.5, maxFdp: 13.5, rest: 16.0 },
    { id: "CP-R03", base: "ORD", quals: ["B787-9"], duty7d: 26.0, maxFdp: 14.5, rest: 22.0 },
    { id: "CP-R04", base: "DFW", quals: ["B737-8", "A320neo"], duty7d: 29.0, maxFdp: 13.5, rest: 17.5 },
    { id: "CP-R05", base: "DFW", quals: ["B737-8", "A320neo"], duty7d: 34.0, maxFdp: 13.0, rest: 15.0 },
    { id: "CP-R06", base: "JFK", quals: ["A320neo", "B737-8"], duty7d: 25.0, maxFdp: 13.5, rest: 20.0 },
    { id: "CP-R07", base: "JFK", quals: ["B787-9"], duty7d: 30.5, maxFdp: 14.5, rest: 24.0 },
    { id: "CP-R08", base: "JFK", quals: ["B787-9"], duty7d: 33.0, maxFdp: 14.5, rest: 19.0 },
    { id: "CP-R09", base: "DFW", quals: ["B787-9"], duty7d: 27.5, maxFdp: 14.5, rest: 21.0 },
  ];

  reserveConfigs.forEach((rc, i) => {
    crews.push({
      id: rc.id,
      captainName: CAPTAIN_NAMES[(30 + i) % CAPTAIN_NAMES.length],
      foName: FO_NAMES[(10 + i) % FO_NAMES.length],
      base: rc.base,
      qualifications: rc.quals,
      isStandby: true,
      standbyAirport: rc.base,
      dutyStartMin: 540,
      restSinceLastDutyHours: rc.rest,
      duty7dHours: rc.duty7d,
      duty14dHours: Number((rc.duty7d * 1.75).toFixed(1)),
      duty28dHours: Number((rc.duty7d * 2.9).toFixed(1)),
      flight28dHours: Number((rc.duty7d * 1.35).toFixed(1)),
      maxFdpHours: rc.maxFdp,
      assignedLegIds: [],
    });
  });

  // Build Passenger PNRs (Connecting & Point-to-Point, Families & Elites)
  let pnrSeq = 8100;
  const hubs = new Set(["ORD", "DFW", "JFK"]);

  // 1) Create realistic 2-leg hub-connecting PNRs
  for (const inbound of legs) {
    if (!hubs.has(inbound.destination)) continue;
    const hub = inbound.destination;
    const candidates = legs.filter(
      (out) =>
        out.origin === hub &&
        out.destination !== inbound.origin &&
        out.schedDepMin - inbound.schedArrMin >= 45 &&
        out.schedDepMin - inbound.schedArrMin <= 130
    );
    if (candidates.length === 0) continue;

    const connectionsToMake = Math.min(2, candidates.length);
    for (let c = 0; c < connectionsToMake; c++) {
      const outbound = candidates[(c * 3 + Math.floor(rand() * candidates.length)) % candidates.length];
      const partySize = rand() < 0.35 ? (rand() < 0.5 ? 2 : 3) : 1;
      const isIntl = inbound.isInternational || outbound.isInternational;
      const eu261 = isIntl;
      pnrSeq += 1;
      pnrs.push({
        pnr: `PNR-${pnrSeq}`,
        leadName: `${PAX_LAST_NAMES[pnrSeq % PAX_LAST_NAMES.length]}`,
        partySize,
        fareClass: rand() < 0.14 ? "FIRST" : rand() < 0.36 ? "BUSINESS" : "ECONOMY",
        eliteTier: rand() < 0.18 ? "PLATINUM" : rand() < 0.42 ? "GOLD" : "NONE",
        itineraryLegIds: [inbound.id, outbound.id],
        origin: inbound.origin,
        finalDestination: outbound.destination,
        hasIntlConnection: isIntl,
        eu261Eligible: eu261,
        eu261CompEur: eu261 ? 600 : 0,
        specialNote: partySize >= 3 ? "Family group — keep seated together" : isIntl ? "Intl connection" : undefined,
      });
    }
  }

  // 2) Add Point-to-Point PNRs on every leg so passenger impact counts are rich and authentic
  for (const leg of legs) {
    const p2pCount = leg.isInternational ? 5 : 3;
    for (let k = 0; k < p2pCount; k++) {
      const partySize = k === 0 ? 3 : k === 1 ? 2 : 1;
      const eu261 = leg.isInternational;
      pnrSeq += 1;
      pnrs.push({
        pnr: `PNR-${pnrSeq}`,
        leadName: `${PAX_LAST_NAMES[(pnrSeq + k) % PAX_LAST_NAMES.length]}`,
        partySize,
        fareClass: k === 0 && leg.isInternational ? "BUSINESS" : rand() < 0.15 ? "FIRST" : "ECONOMY",
        eliteTier: rand() < 0.2 ? "PLATINUM" : rand() < 0.45 ? "GOLD" : "NONE",
        itineraryLegIds: [leg.id],
        origin: leg.origin,
        finalDestination: leg.destination,
        hasIntlConnection: leg.isInternational,
        eu261Eligible: eu261,
        eu261CompEur: eu261 ? 600 : 0,
        specialNote: partySize >= 3 ? "Family itinerary" : undefined,
      });
    }
  }

  const scenarios: DisruptionScenario[] = [
    {
      id: "storm-ord",
      name: "ORD Severe Thunderstorm & Ground Stop",
      tagline: "Convective squall line halts O'Hare ops 11:00–13:00 followed by 75m GDP",
      events: [
        {
          id: "evt-ord-closure",
          type: "WEATHER_CLOSURE",
          title: "ORD Ground Stop (Thunderstorm Cell)",
          description: "Severe convective cell over Chicago O'Hare stops arrivals & departures for 120m.",
          severity: "CRITICAL",
          airportCode: "ORD",
          startMin: 660, // 11:00
          endMin: 780,   // 13:00
          slotReductionPct: 100,
        },
        {
          id: "evt-ord-gdp",
          type: "WEATHER_GDP",
          title: "ORD Post-Storm Arrival GDP",
          description: "FAA ATC Ground Delay Program metering ORD arrival slots (-45% capacity).",
          severity: "HIGH",
          airportCode: "ORD",
          startMin: 780, // 13:00
          endMin: 960, // 16:00
          delayFactorMin: 55,
          slotReductionPct: 45,
        },
      ],
    },
    {
      id: "aog-jfk",
      name: "JFK Widebody AOG + Transatlantic Risk",
      tagline: "N702VA hydraulic actuator AOG grounds JFK-LHR rotation + JFK GDP",
      events: [
        {
          id: "evt-jfk-aog",
          type: "AOG_FAULT",
          title: "N702VA Hydraulic Actuator AOG",
          description: "B787-9 N702VA grounded at JFK for unscheduled hydraulic manifold replacement (09:00–17:30).",
          severity: "CRITICAL",
          airportCode: "JFK",
          aircraftId: "N702VA",
          startMin: 540,
          endMin: 1050,
        },
        {
          id: "evt-jfk-gdp",
          type: "WEATHER_GDP",
          title: "JFK East Coast ATC Metering",
          description: "Flow-control restriction adding +35m departure holds on JFK outbound waves.",
          severity: "MODERATE",
          airportCode: "JFK",
          startMin: 600,
          endMin: 840,
          delayFactorMin: 35,
          slotReductionPct: 30,
        },
      ],
    },
    {
      id: "crew-dfw",
      name: "DFW Crew Unavailability & Duty Cliff",
      tagline: "3 DFW pairings call unfit + afternoon storms push active crews past FAA/EASA caps",
      events: [
        {
          id: "evt-dfw-crew1",
          type: "CREW_UNAVAILABLE",
          title: "CP-122 Captain Medical Unfit",
          description: "DFW-based crew pairing CP-122 grounded prior to afternoon bank.",
          severity: "HIGH",
          airportCode: "DFW",
          crewId: "CP-122",
          startMin: 580,
          endMin: 1380,
        },
        {
          id: "evt-dfw-crew2",
          type: "CREW_UNAVAILABLE",
          title: "CP-128 Fatigue Self-Report (FRMS)",
          description: "DFW-based crew pairing CP-128 unavailable under fatigue risk protocol.",
          severity: "HIGH",
          airportCode: "DFW",
          crewId: "CP-128",
          startMin: 600,
          endMin: 1380,
        },
        {
          id: "evt-dfw-gdp",
          type: "WEATHER_GDP",
          title: "DFW Convective Flow Program",
          description: "Thunderstorm build-up south of DFW imposes +50m departure delays.",
          severity: "HIGH",
          airportCode: "DFW",
          startMin: 720,
          endMin: 960,
          delayFactorMin: 50,
          slotReductionPct: 40,
        },
      ],
    },
    {
      id: "dual-hub",
      name: "Compound Storm: ORD Closure + JFK AOG",
      tagline: "Simultaneous Midwest ground stop and JFK A320neo AOG stress-testing network recovery",
      events: [
        {
          id: "evt-dual-ord",
          type: "WEATHER_CLOSURE",
          title: "ORD Ground Stop",
          description: "Severe hail/thunderstorm closes ORD operations 10:30–12:15.",
          severity: "CRITICAL",
          airportCode: "ORD",
          startMin: 630,
          endMin: 735,
          slotReductionPct: 100,
        },
        {
          id: "evt-dual-aog",
          type: "AOG_FAULT",
          title: "N602VA Avionics Fault @ JFK",
          description: "A320neo N602VA AOG at JFK until 18:00.",
          severity: "CRITICAL",
          airportCode: "JFK",
          aircraftId: "N602VA",
          startMin: 520,
          endMin: 1080,
        },
        {
          id: "evt-dual-jfk-gdp",
          type: "WEATHER_GDP",
          title: "JFK Corridor Delay",
          description: "NE corridor congestion adds +40m delays at JFK.",
          severity: "HIGH",
          airportCode: "JFK",
          startMin: 660,
          endMin: 900,
          delayFactorMin: 40,
          slotReductionPct: 35,
        },
      ],
    },
  ];

  return {
    airports: AIRPORTS,
    aircraft,
    crews,
    legs,
    pnrs,
    scenarios,
  };
}

let cachedSnapshot: NetworkSnapshot | null = null;

export function getNetworkSnapshot(): NetworkSnapshot {
  if (!cachedSnapshot) {
    cachedSnapshot = buildNetwork();
  }
  return cachedSnapshot;
}

export function formatMinutesToHHMM(min: number): string {
  const normalized = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  const dayPlus = min >= 1440 ? "+1" : "";
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}${dayPlus}`;
}
