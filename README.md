# UGV Interface

A Vue 3 + TypeScript interface prototype for controlling an Unmanned Ground Vehicle (UGV). It features an interactive Leaflet map, engine control, smooth directional movement via keyboard, waypoint management, and animated navigation.

## Live Demo

[https://sandersirge.github.io/ugv_test_assignment/](https://sandersirge.github.io/ugv_test_assignment/)

## Project Setup

### Prerequisites

- [Node.js](https://nodejs.org/) 22.12 or newer (CI runs Node 22 and 24)
- npm (comes with Node.js)

### Installation

```bash
git clone https://github.com/sandersirge/ugv_test_assignment.git
cd ugv_test_assignment
npm install
```

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

### Testing

```bash
npm run test          # single run
npm run test:watch    # watch mode
```

### Docker

Build and run with Docker:

```bash
docker build -t ugv-interface .
docker run -p 8080:80 ugv-interface
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

## Features

- **Interactive map** — Leaflet-based map centered on Tallinn with a distinct blue UGV marker and red waypoint pins
- **Smooth movement** — Keyboard controls with interpolated animation for fluid UGV motion
- **Engine toggle** — Start/stop engine via the bottom-left button; movement keys are disabled when the engine is off
- **Waypoint placement** — Long-press anywhere on the map to create a waypoint (works even with engine off)
- **Drive-to navigation** — UGV rotates to face the target waypoint and drives there; longer trips take longer (0.4–8 s), and the map only follows when the UGV nears the edge, so you can pan freely
- **Touch controls** — On touch screens and narrow windows an on-screen pad (▲ ▼ ⟲ ⟳) drives the UGV; hold a button to repeat
- **Waypoint management** — Save, rename, delete, and clear waypoints; persisted in localStorage across sessions
- **Saved waypoint markers** — All saved waypoints are displayed as persistent markers on the map; hover for the name, click to open its options

## Project Structure

```text
src/
├── App.vue                        # Root component
├── main.ts                        # App entry point
├── style.css                      # Global styles
├── assets/
│   ├── arrow.svg                  # UGV marker icon (blue)
│   └── waypoint.svg               # Waypoint marker icon (red)
├── components/
│   ├── UGVMap.vue                 # Main map orchestrator
│   ├── EngineButton.vue           # Engine toggle button
│   ├── DrivePad.vue               # On-screen drive controls for touch screens
│   ├── WaypointPopup.vue          # Drive/Save/Discard popup for new waypoints
│   ├── SavedWaypointsList.vue     # Saved waypoints sidebar panel
│   └── WaypointOptionsPopup.vue   # Drive/Rename/Delete popup for saved waypoints
├── ts/
│   ├── useEngineControl.ts        # Engine state composable
│   ├── useUGVMap.ts               # Map, markers, movement & animation composable
│   └── useWPManager.ts            # Waypoint CRUD & localStorage composable
└── __tests__/                     # Vitest unit tests for composables & components
```

## Deployment

The app auto-deploys to GitHub Pages on every push to `main` via the workflow in `.github/workflows/deploy.yml`.

## Usage

The initial location is in the city of Tallinn.

Start the engine using the button in the bottom-left corner before moving the UGV. Every way of moving it (arrow keys, the drive pad, and Drive buttons) needs the engine running.

Use **arrow keys** to control the UGV (marked by a blue arrow). Up/Down move forward/backward by ~5 meters with smooth animation. Left/Right rotate the heading by 3 degrees. Hold keys for continuous movement.

**Long-press** (hold still for 1.5 s) on the map to place a temporary waypoint. Dragging or pinch-zooming cancels it. Use the popup to drive to it, save it, or discard it.

Manage saved waypoints via the panel in the top-right corner (collapsible, collapsed by default on phones) — drive to, rename, or delete individual waypoints. New waypoints continue the numbering of saved ones, and arrow keys typed into the rename box do not move the UGV.

The demo videos are in the `demo/` directory.
