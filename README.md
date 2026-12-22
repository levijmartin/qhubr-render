## H200 holographic fleet lab

Open `/h200/lab.html` from the Overview link. Imported scenario calculations from the local qhub-demo lab, with an original rotating wireframe chip/tetrahedron, drag and keyboard-accessible rotation controls, pause/reset, and reduced-motion support. The illustration is not a physical chip layout. All energy outputs remain assumptions, not measured results or hardware control. No original branded artwork or private references are deployed.

# QHUB:R — local development and Render

This repository preserves the supplied browser dashboard and its calculations.
It adds a dependency-free Node.js build, local server, smoke tests, and a Render
Static Site Blueprint. No database, account system, or backend API is included.

## Local programming

Install Node.js 22 or newer. Open this folder in your editor, then run:

    npm run check
    npm test
    npm run build
    npm start

On Windows PowerShell, use npm.cmd instead of npm if execution policy blocks npm.ps1.

Open http://127.0.0.1:3000. Edit index.html, css/style.css, or js/*.js,
then restart npm start to rebuild. No npm install is needed: there are no packages.
PORT overrides the local port; HOST overrides the default loopback interface.

## GitHub and Render

1. Create a GitHub repository (private recommended), and upload/commit the
   source files in this folder, with render.yaml at the repository root.
   Do not upload private-reference, dist, telemetry, or secrets.
2. In Render select New > Blueprint and connect that GitHub repository.
3. Review the qhubr-dashboard static site and apply the Blueprint.
4. Alternatively choose New > Static Site with these settings:
   - Branch: main
   - Build command: npm run check && npm test && npm run build
   - Publish directory: dist
   - Environment variables: none required
5. Open the resulting Render URL. Check Overview, Metrics, Lab status,
   Alerts, and System. In Lab, change an energy slider and verify that the
   chart and verdict update. This public interaction must still be verified
   after deployment; a local build is not a successful Render deployment.

No start command or paid GPU service is needed for this static dashboard.
Navigation uses URL hashes, so no SPA rewrite is needed. Google Fonts is the
only external presentation dependency; the CSS has local fallback fonts.
The build copies only the explicitly allowlisted public dashboard and H200 lab files into dist.
Render Blueprint fields checked against https://render.com/docs/blueprint-spec.

## Scope and safety

- H200 readings on Render remain simulated. No live GPU connection is deployed.
- Optional Python utilities are retained as supplied, but are not executed,
  installed, validated, or exposed by the web build.
- Do not run the power orchestrator against real hardware: the supplied code
  has known cooling-interlock and diagnostic limitations listed below.
- Original design images are retained locally in Git-ignored private-reference/design;
  their reuse rights are not established, and they are not needed by the UI.
- Tests are functional smoke tests, not certification of the physics or safety.
- No license for the complete application was supplied; confirm redistribution
  rights before making the repository public. Existing source notices remain.

## Original project documentation

# QHUB:R

A research dashboard with five tabs: Overview, Metrics, Lab status (the 3D holographic desk), Alerts and System. It runs in any browser, with no build step, server or database.

```
index.html                          page structure, start here
css/style.css                       all styling
js/engine.js                        physics, gate and power calculations
js/app.js                           dashboard, charts, 3D holograms, tabs
python/qhub_geometric_engine.py     PyTorch integration engine
python/qhub_h200_orchestrator.py    GPU power controller, simulation by default
python/h200_collector.py            read-only H200 telemetry for the dashboard
python/requirements.txt             Python packages
data/                               the collector writes h200.json here
private-reference/design/           original concept pictures (their numbers are made up)
```

Double-click `index.html` to open the site. Keep the folders together.

## Show real H200 data

On the machine with the GPUs:

    pip install nvidia-ml-py
    python python/h200_collector.py --serve

Open http://127.0.0.1:8000. The H200 card switches from simulated to real. Add `--virtual` for virtual H200s. Virtual GPUs may not report power, and the card then says "Not reported".

The collector only reads. Ask whoever runs the university GPUs before using it, and before showing the data in public. GitHub Pages has no live connection to the GPUs, so the public site stays on simulated data.

## Publish on GitHub Pages

1. Create a GitHub repository and upload the contents of this folder, so `index.html` is at the top level of the repository.
2. Open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. GitHub shows the site's address on that page once it is live.

Never commit passwords, API keys or a Neon connection string.

## Status

| Module | Status |
| --- | --- |
| Black hole orbit | Live: timelike Kerr geodesics in the browser |
| Energy check | Live: velocity Verlet, RK4 and Forest-Ruth |
| Shape gate | Live: distance to the walls of a tetrahedron. Not a certified proof |
| GPU power | Simulated in the lab. The Overview card shows real data when the collector runs |
| WarpVM | Concept drawing only |

## Fixes made to the Python

- Engine: the error estimate used a half kick where a full kick was needed, so nearly every step was rejected and the simulation barely moved.
- Orchestrator: simulated GPUs now remember their power limits, so the control loop can settle.
- Orchestrator: GPU names are read correctly with both old and new `pynvml` versions.

## Known issues

- `syntropy_score` drops when an object simply has momentum, even with zero error. It should use the change in momentum.
- `noether_residual` with the default symmetry returns 1 for every state.
- `useful_flops_per_watt` equals GPU utilization. Power cancels out of the formula.
- `water_loop_ok` is only logged. Losing cooling does not reduce power. Do not run this on real GPUs until it does.
- `recommend_profile` is never called.
