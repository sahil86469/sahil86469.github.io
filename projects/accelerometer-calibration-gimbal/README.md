# Two-Axis Gimbal for Three-Axis Accelerometer Testing

**A motor-driven orientation fixture for moving a brake tester through gravity-referenced calibration poses.**

**Author:** [Sahil Ahamed Shaik](https://github.com/sahil86469)  
**Status:** prototype development and bench testing

![Printed fixture support](../../assets/images/fixture-support.webp)

## Overview

The fixture uses two nested motorised axes to orient an accelerometer-based device so that each of its three sensing axes can be aligned with gravity in both directions. It is a **two-axis mechanism**, not a three-motor gimbal.

The objective is to replace manual repositioning with a repeatable sequence, independent orientation measurement and a hold period for each test.

## My contribution

- Mechanical layout and CAD development of the nested frames, supports and device cradle.
- Integration of stepper motors, external drivers and Arduino control.
- BNO085 orientation sensing and comparison of commanded motion with measured orientation.
- Bench testing, axis-mapping investigation, clearance checks and mechanical iteration.

## System

| Component | Role |
|---|---|
| Outer axis: NEMA 23 | Tilts the outer frame |
| Inner axis: powered NEMA 17 | Rotates the device cradle |
| Additional unpowered NEMA 17 | Counterbalancing arrangement in the prototype |
| Arduino UNO R4 WiFi | Motion sequencing and sensor interface |
| Two TB6600 drivers | STEP/DIR motor control |
| BNO085 IMU | Independent orientation measurement |
| Bearings, shafts, hubs and printed frame | Support and transmit motion |

The supplied presentation describes a roughly **300 g prototype payload**. Earlier work also considered a 2.8 kg device; those scopes must not be treated as the same validated load capacity.

## Control architecture

```mermaid
flowchart TD
    A["Target pose"] --> B["Arduino motion sequence"]
    B --> C["Outer and inner stepper drivers"]
    C --> D["Nested gimbal and device"]
    D --> E["BNO085 orientation"]
    E --> F["Compare with target"]
    F --> G["Correction controller: planned"]
    G --> B
```

The intended sequence moves the outer axis before the inner, verifies orientation and holds the pose. Feedback correction is a development objective: the presentation's latest status explicitly says **PID was not running yet**.

## Targets and evidence

| Item | Current interpretation |
|---|---|
| Positioning target | Approximately ±0.5°; not independently verified across all poses |
| Routine tilt range | Presentation gives a ±70° target |
| Six-face calibration | Sequence design includes larger 90°/180° orientations; full mechanical clearance remains to be validated |
| Simulated sequence | Presentation reports an end-to-end motor sequence with five-second holds |
| Real sensor check | All six orientation stages recognised during a hand-held, unlevelled check |
| Closed-loop correction | Pending implementation and physical validation |

Read [bench results](docs/bench-results.md) and [mechanical development notes](docs/mechanical-notes.md) for the distinctions between targets, simulation and measured results.

## What I learned

A commanded stepper angle is not proof of the device's orientation. Shaft slip, frame compliance, sensor mounting and coordinate conventions all affect the result. Six-face testing also requires care near Euler-angle singularities and adequate cable clearance.

## Repository contents

This folder currently publishes project documentation and transcribed sensor-check results. Arduino firmware and original CAD have not been supplied for this project import and are not represented as available.

**Source:** user-supplied presentation, “2-axis gimbal – project summary”, December 2026. Its reported observations are documented here; they have not been independently repeated.

[Portfolio](https://sahil86469.github.io/) · [PFT calibration project](../pft-calibration/)
