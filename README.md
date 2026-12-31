<p align="center">
  <img src="docs/branding/gpu-rack-power-logo.png" width="112" height="112" alt="GPU Rack Power Simulator logo">
</p>
<h1 align="center">GPU Rack Power Simulator</h1>
<p align="center">Plan GPU server power across racks and simulate A/B feed failures.</p>
<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#documentation">Documentation</a>
</p>

## Simulator preview

[![English simulator interface showing a 14.3 kW NVIDIA DGX B200, four PDUs, and six PSUs](docs/screenshots/dgx-b200-simulator.webp)](docs/screenshots/dgx-b200-simulator.webp)

*Illustrative NVIDIA DGX B200 scenario with two racks and four PDUs. The diagram traces each PSU to its power source. Use **Lose A** or **Lose B** to inspect the surviving path.*

## Why we built it

When one feed drops, a GPU server can lose full-load operation even if the surviving PDUs have enough combined nameplate capacity. The remaining PSU count, the wiring to each PDU, and individual phase limits can each constrain the load. Built with OpenAI Codex for data center engineering, this simulator makes those constraints visible before chassis selection and rack installation.

## Features

- Model HGX B200, B300, and other GPU servers using manufacturer profiles or custom chassis and power inputs.
- Configure AC demand, PSU count and rating, voltage, power factor, and the full-load failover requirement.
- Define single- or three-phase rack and PDU layouts. Map each PSU to its PDU and phase.
- Compare normal operation with A or B feed loss. Inspect remaining capacity, utilization, and overloads in the wiring diagram and scenario results.
- Save scenarios in the browser and export a report or CSV for review.

## Quick start

Install Python 3.10 or later with OpenSSL scrypt support. From the repository root, run:

```bash
cd RackVolt-3.2.0
python3 serve.py --change-password
python3 serve.py
```

Create a local username and a unique password of at least 12 characters when prompted. Open [the simulator in Chrome](http://127.0.0.1:8765/?lang=en). Stop it with Ctrl+C, or use `python3 serve.py --port 8875` when port 8765 is occupied.

## How it works

1. **Set the server demand.** Choose a chassis and review its AC demand source and PSU ratings. Enter a catalog or configuration-specific value when available.
2. **Map the wiring.** Enter rack and PDU limits, then assign each PSU to a feed, PDU, and phase where applicable.
3. **Run both outage cases.** Compare the required load with the surviving capacity and inspect any constrained PSU, PDU, or phase.

For example, two 10 kW PDUs on a surviving feed offer 20 kW of nominal capacity. At 18.6 kW, the pair has 1.4 kW of nominal headroom before considering PSU limits, load distribution, or upstream constraints. Check both outage directions and confirm the OEM-supported power arrangement before approving the installation.

The steady-state model assumes equal load sharing among active PSUs. The [model documentation](docs/MODEL.md) explains the assumptions and identifies where engineering validation is needed.

## Documentation

| Location | Contents |
| --- | --- |
| [Application](RackVolt-3.2.0/) | v3.2.0 Python server, browser UI, and example inputs |
| [Operations](docs/OPERATIONS.md) | Local setup, private HTTPS hosting, and deployment checks |
| [Power model](docs/MODEL.md) | Calculation inputs, assumptions, and failover limits |
| [Security](SECURITY.md) | Authentication, credential handling, and reporting |
| [Changelog](CHANGELOG.md) | Release baseline and repository changes |

The repository contains the v3.2.0 source baseline. The separate Linux deployment under `/rack/` has its own subpath and English-only changes. See the operations guide before updating an existing deployment.
