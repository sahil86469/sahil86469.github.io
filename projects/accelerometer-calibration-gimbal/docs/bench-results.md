# Initial orientation check

Transcribed from slide 17 of the supplied December 2026 presentation.

The sensor was held by hand on unlevelled surfaces. These are **orientation observations**, not measured motor-positioning accuracy or a calibration certificate.

| Stage | Outer angle | Inner angle | Reported tilt error | Acceleration magnitude |
|---|---:|---:|---:|---:|
| Cable at top | 89.21° | N/A | 0.89° | 0.993 g |
| Decal up | 0.46° | 0.09° | 0.47° | 0.991 g |
| Cable at bottom | −89.46° | N/A | 0.54° | 0.988 g |
| Display left | 0.93° | 96.13° | 6.20° | 0.996 g |
| Decal down | 179.32° | 4.04° | 4.10° | 1.002 g |
| Display right | 0.23° | −88.44° | 1.58° | 0.997 g |

The presentation reports recognition of all six stages, acceleration magnitude of 0.988–1.002 g and approximately zero gyro output while stationary. Magnetometer magnitude varied substantially and was marked unreliable in the experiment.

One recorded pose is below 0.5° reported tilt error; this does not establish ±0.5° fixture accuracy. No calibrated angle-reference uncertainty, repeated motor positioning, payload repeatability or complete error budget is available here.

## Interface and coordinate checks

The presentation documents a UART-RVC wiring option, while earlier bench work used I²C and quaternion/Game Rotation Vector reports. These are different output modes. Do not combine their wiring, firmware or angle assumptions without checking the actual sensor configuration.

The stage descriptions in the presentation contain inconsistent allocations of the 180° move to the inner versus outer axis. The table above preserves the reported measurement labels and does not resolve that inconsistency into a new motion command.

## Next validation

1. Level and secure the fixture, mount the sensor squarely and establish zero.
2. Confirm motor direction, axis signs and sensor-frame mapping.
3. Verify clearance manually before powered movement.
4. Compare each pose with an independent angle reference.
5. Repeat approaches from both directions and record settling, repeatability and payload conditions.
6. Validate one-axis correction before combining axes.

Machine-readable transcription: [initial-orientation-check.csv](initial-orientation-check.csv).
