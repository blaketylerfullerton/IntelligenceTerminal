# Intelligence Terminal

An ambient intelligence observatory built for a continuously running 16:9 display. All telemetry, inference activity, system events, and market prices are simulated locally. No accounts, API keys, or external services are required.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. For a wall display, open the page in a WebGL-capable browser and press **F** for fullscreen.

## Production

```sh
npm run typecheck
npm run build
npm start
```

The build creates a static site in `out/`, ready for any static web server. `npm start` serves that production export at http://localhost:3000; set `PORT` to choose another port. The build uses Webpack to support environments that restrict Turbopack's process and port creation.

## Controls

| Key | Action |
| --- | --- |
| **1–5** | Select Neural, Latent Space, Architecture, Markets, or Infrastructure |
| **Space** | Pause/resume the 90-second mode cycle |
| **F** | Enter/exit fullscreen |
| **H** | Hide/show surrounding data panels |
| **?** | Open/close display settings |
| **Esc** | Dismiss settings / exit fullscreen |

The settings button also controls rendering quality and reduced motion. System reduced-motion preferences are respected. The cursor disappears after seven seconds of pointer inactivity, and settings dismiss after inactivity. Drag a 3D scene to inspect it.

## Structure

- `lib/simulation.ts`: centralized seeded simulation, bounded smooth telemetry, related compute metrics, bounded price histories and event logs. Its shared timer stops when no consumers remain.
- `components/VisualScene.tsx`: React Three Fiber scenes, procedural brain particles and connections, shader activation waves, moving signal particles, semantic embedding clusters, transformer architecture, and compute topology. Low/balanced/high settings use 1,800/4,000/6,500 particles.
- `components/Panels.tsx`: compute nodes, model registry, token stream, interactive market watchlist, Recharts visualizations, and system events.
- `components/Terminal.tsx`: mode orchestration, 90-second cycling, crossfades, fullscreen, local time, keyboard controls, preferences, and ticker.
- `app/globals.css`: display-scaled design system, viewport layout, responsive variants, and reduced-motion behavior.

The application scales proportionally between 1920×1080 and 3840×2160. Compact layouts adapt to smaller screens by reducing secondary panels. Text uses locally bundled Geist fonts. Rendering and telemetry do not make runtime network requests; only local application assets are loaded.

Actual frame rate depends on display resolution, GPU, and browser. Choose Low on lower-power controllers. Browser fullscreen requires user interaction and may be unavailable inside embedded previews.
