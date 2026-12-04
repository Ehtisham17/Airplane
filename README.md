# VECTRA OCC — Integrated Airline Disruption & Crew Recovery Platform

**VECTRA OCC** solves aircraft rotations, **FAA Part 117 / EASA FTL** crew legality, and closed-loop passenger re-accommodation simultaneously on a unified Time-Space Network (TSN), eliminating the siloed recovery failures that strand passengers and cause mid-route crew timeouts.

## Core Capabilities

- **Joint Time-Space Network (TSN) Optimization (`/api/solve`):** Evaluates 12 airports (3 hubs + 9 spokes/transatlantic), 34 aircraft (30 active + 4 standby spares), 69 crew pairings (including 9 hub reserves), 108 daily legs, and 410 passenger PNRs in `<20ms`, producing ranked costed recovery portfolios with live option-decay countdowns.
- **Constraint-Level Explainability Inspector ("Why Rejected?"):** Explicitly flags and blocks siloed/illegal dispatcher traps (e.g., swapping a tail cleanly while pushing pilots over FAA 117 FDP or EASA 60h/7d rolling duty limits) with exact rule codes and actual-vs-limit telemetry.
- **Human-in-the-Loop What-If Simulator (`/api/validate`):** Click any flight leg in the Aircraft/Crew Gantt to reassign tails, swap crew pairings, shift departure times, or cancel legs with sub-10ms full joint legality re-validation and cost-delta feedback.
- **Closed-Loop Passenger Care & Comms:** Priority-weighted multi-commodity PNR rebooking enforcing seat capacity, Minimum Connection Time (MCT), and **family integrity** (`familyKeptTogether`), paired with digital hotel/meal vouchers, EU261/DOT compensation tracking, and unified passenger notifications.
- **48h Predictive Disruption Radar & Regulatory Audit Ledger (`/api/audit`, `/api/approve`):** Pre-positioning recommendations for storm/fatigue waves plus exportable compliance logs.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS (Precision Aviation Dark Telemetry UI)
- **Solver & Engine:** Deterministic Time-Space Network + Joint Legality Verifier (`src/lib/solver/`)

## Local Development & Verification

```bash
npm install
npm run test:solver
npm run dev
```

Open `http://localhost:3000`.
