# Simulation model

RackVolt evaluates a user-entered AC demand in normal operation and with either feed disconnected. It uses the configured rack and PDU budgets, phase currents, PSU wiring and output limits to estimate steady-state headroom. Manufacturer behavior is shown where verified for a chassis. An unknown value or assumption still needs engineering validation.

| Input | What it controls |
| --- | --- |
| GPU platform, server model and demand basis | Example or manufacturer values, manual demand, or a catalog/LOM-based scenario |
| Supply voltage and power factor | Current required for the assigned AC load |
| PSU count, output limit and efficiency | Estimated AC capacity of the remaining PSU set |
| PDU rating, phase and rack budget | Electrical limits between the feed and server |
| Full-load operation on failover | Whether losing one feed must preserve the original requested demand |

In a two-rack arrangement with two 10 kW PDUs per side, each side has 20 kW of nominal PDU capacity. After losing a feed, 20 kW is an upstream sum. An individual PDU, phase or the remaining PSU set can become the limiting factor. Read the per-component status and the full-load outcome together.

The chassis catalog links to manufacturer material. Review the manual for the exact model and supply conditions. The cooling airflow estimate is a planning aid, and firmware behavior, transfer transients, actual cabling, upstream protection, environmental factors and OEM validation remain part of the engineering review. The app uses illustrative inputs and does not require a connection to live infrastructure.
