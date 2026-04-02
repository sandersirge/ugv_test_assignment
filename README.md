# UGV Interface

A Vue 3 + TypeScript interface prototype for controlling an Unmanned Ground Vehicle (UGV). It features an interactive Leaflet map, engine control, smooth directional movement via keyboard, waypoint management, and animated navigation.

## Project Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- npm (comes with Node.js)

### Installation

Clone the repository:

```bash
git clone https://github.com/sandersirge/ugv_test_assignment.git
cd ugv_test_assignment
```

Install dependencies:

```bash
npm install
```

Compile and Hot-Reload for Development:

```bash
npm run dev
```

Or compile for Production:

```bash
npm run build
```

Visit the given URL in your browser to see the project.

## Features

- **Interactive map** — Leaflet-based map centered on Tallinn with a distinct blue UGV marker and red waypoint pins
- **Smooth movement** — Keyboard controls with interpolated animation for fluid UGV motion
- **Engine toggle** — Start/stop engine via the bottom-left button; movement keys are disabled when the engine is off
- **Waypoint placement** — Long-press anywhere on the map to create a waypoint (works even with engine off)
- **Drive-to navigation** — UGV rotates to face the target waypoint and smoothly animates to its location
- **Waypoint management** — Save, rename, delete, and clear waypoints; persisted in localStorage across sessions
- **Saved waypoint markers** — All saved waypoints are displayed as persistent markers on the map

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
│   ├── WaypointPopup.vue          # Drive/Save/Discard popup for new waypoints
│   ├── SavedWaypointsList.vue     # Saved waypoints sidebar panel
│   └── WaypointOptionsPopup.vue   # Drive/Rename/Delete popup for saved waypoints
└── ts/
    ├── useEngineControl.ts        # Engine state composable
    ├── useUGVMap.ts               # Map, markers, movement & animation composable
    └── useWPManager.ts            # Waypoint CRUD & localStorage composable
```

## Usage

The initial location is in the city of Tallinn.

Start the engine using the button in the bottom-left corner before moving the UGV.

Use **arrow keys** to control the UGV (marked by a blue arrow). Up/Down move forward/backward by ~5 meters with smooth animation. Left/Right rotate the heading by 3 degrees. Hold keys for continuous movement.

**Long-press** on the map to place a temporary waypoint. Use the popup to drive to it, save it, or discard it.

Manage saved waypoints via the panel in the top-right corner — drive to, rename, or delete individual waypoints.

The demo videos are in the `demo/` directory.
