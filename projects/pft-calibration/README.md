# PFT Calibration — Actuator and Reference Load-Cell Test Rig

**Developing a controlled compression fixture for testing a pedal force transducer (PFT).**

**Author:** [Sahil Ahamed Shaik](https://github.com/sahil86469)  
**Status:** bench prototype, sensor investigation and contact-head design

![Actuator and load-cell bench setup](../../assets/images/actuator.webp)

## Overview

The project combines a DC linear actuator, reference load cell and embedded control to investigate repeatable force application. Actuator travel alone does not determine contact force, so the measurement and mechanical load path are central to the design.

The intended workflow is to apply a selected compressive load, measure it independently, compare the PFT output and retract. Accurate closed-loop force control remains a development objective.

## My contribution

- Actuator and reference-sensor integration on the bench.
- Arduino motor-control and measurement experiments.
- Investigation of load-cell fluctuation and drift before controller tuning.
- Development of a retained sliding contact-head concept in CAD.
- Planning calibration, loading/unloading and repeatability checks.

## System architecture

```mermaid
flowchart TD
    A["Arduino Due and H-bridge"] --> B["DC linear actuator"]
    B --> C["Contact head and PFT"]
    C --> D["Reference load cell"]
    D --> E["HX711 measurement"]
    E --> F["Force comparison and logging"]
    F --> G["Closed-loop control: development"]
    G --> A
```

This is a functional signal-flow diagram. The precise mechanical compression path is described in [contact-head concept notes](docs/contact-head-concept.md).

## Hardware used in bench work

| Component | Purpose |
|---|---|
| Arduino Due | Motor commands and measurement acquisition |
| H-bridge motor shield | Actuator direction and speed control |
| Two-wire DC linear actuator | Applies and releases compression |
| Reference load cell | Measures load in the test fixture |
| HX711 module | Digitises the load-cell signal |
| Proposed captive contact head | Retains and guides the contact surface during retraction |

The final sensor, amplifier configuration, load capacity and mechanical interfaces require validation. The Arduino Due's I/O is 3.3 V; historical wiring is not published here as an approved wiring diagram.

## Current evidence

| Area | Status |
|---|---|
| Actuator direction control | Bench movement experiments performed |
| Load-cell acquisition | Raw readings obtained |
| Signal stability | Fluctuation and drift observed |
| Force scale | Provisional conversions are not a validated calibration |
| Contact-head design | Concept CAD developed |
| Repeatable calibrated force control | Not yet demonstrated |

The existing project record reports a motor-off test in which the averaged raw signal rose from **94,852 to 96,303 counts over 100 seconds**. That is a **1,451-count change**, not a known force error in newtons. A valid reference calibration is required before interpreting it as force.

See [measurement status](docs/measurement-status.md) for the evidence limits and next checks.

## Contact-head concept

A captive plunger and retaining cap keep the contact pad attached when the actuator retracts. During measurement, the retaining stop should be clear so force can pass through the intended sensor path. Guide friction, preload and stop contact may otherwise bias the result.

![Contact-head concept cutaway](../../assets/images/cutaway.png)

The CAD is illustrative. It is not released for manufacture and does not establish a 500 N or 850 N load rating.

## Repository contents

This folder contains a project overview, measurement notes and a mechanical concept description. Firmware, raw time-series logs and the CAD package have not been uploaded as part of this documentation update.

**Evidence basis:** existing portfolio bench-test record and the saved “Actuator_Head_Build_Guide.md” concept document, revision A. Design proposals are distinguished from completed physical tests.

[Portfolio](https://sahil86469.github.io/) · [Accelerometer orientation fixture](../accelerometer-calibration-gimbal/)
