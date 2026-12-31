# RackVolt

RackVolt is a self-hosted power planning simulator for GPU servers. It was built with OpenAI Codex for a data center engineering need: compare rack power layouts and see what happens when either A or B loses power before choosing a chassis or wiring the rack.

## Why we built it

A rack can have enough nominal PDU capacity and still fail a full-load failover. A surviving feed may power too few PSUs, or two of those PSUs may share a PDU or phase that cannot carry the resulting load. RackVolt evaluates these limits together and shows the wiring and limiting component for each scenario.

![RackVolt with an illustrative DGX B200, two racks, four PDUs and six PSUs](docs/screenshots/dgx-b200-simulator.webp)

*Example configuration at 14.3 kW in normal operation. Select Lose A or Lose B to evaluate a full feed outage.*

## Run locally

Use Python 3.10 or later with OpenSSL scrypt support. No Python packages are required for local use. From the repository root:

```bash
cd RackVolt-3.2.0
python3 serve.py --change-password
python3 serve.py
```

Create a local username and a unique password of at least 12 characters when prompted. Open [RackVolt in English](http://127.0.0.1:8765/?lang=en). Stop the process with Ctrl+C. Use `--port 8875` if port 8765 is occupied.

## How it works

1. Select a GPU family and a server chassis. Review the PSU count, output rating and demand source against the vendor documentation.
2. Enter AC demand, voltage, power factor and rack/PDU limits. Assign each PSU to a feed and PDU, with phase allocation where applicable.
3. Compare **Normal**, **Lose A** and **Lose B**. Check usable capacity, margin, overloads and whether the required load can continue.
4. Save the scenario locally in your browser. Use the simulator's report or CSV export when sharing a result.

Use engineering review and vendor confirmation before approving an installation. RackVolt uses a steady-state calculation with equal load sharing among active PSUs. Manufacturer restrictions and assumptions affect the results.

## Project layout

| Path | Purpose |
| --- | --- |
| [RackVolt-3.2.0/](RackVolt-3.2.0/) | Versioned Python application, browser UI and example inputs |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Local operation, private HTTPS hosting and deployment checks |
| [docs/MODEL.md](docs/MODEL.md) | Inputs, failover calculation and limitations |
| [docs/screenshots/](docs/screenshots/) | Screenshot from an illustrative scenario |
| [CHANGELOG.md](CHANGELOG.md) | Repository documentation and release history |
| [SECURITY.md](SECURITY.md) | Authentication, secrets and reporting |

The repository documents the v3.2.0 source baseline. The Linux service mounted at `/rack/` has separately applied subpath and English-only changes. Review those changes before replacing the deployed files with a repository checkout.
