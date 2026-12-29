# Measurement status and validation plan

## Observed drift

The current portfolio records a motor-off test with averaged raw readings of 94,852 and 96,303 counts separated by 100 seconds. The difference is 1,451 counts.

The underlying timestamped log, averaging window, reference load, temperature and complete calibration record are not included. These two reported observations do not establish a drift rate valid across other conditions.

Earlier force conversion coefficients were provisional. No counts-per-newton factor is approved for reuse here, and no kN reading or force-control accuracy is claimed.

## What remains to be established

- Repeatability of zero with the final mounting and load path.
- Stable acquisition with the motor idle and moving.
- Calibration against known reference loads over the intended working range.
- Loading/unloading hysteresis, creep, settling and temperature sensitivity.
- Agreement between the reference load cell and PFT.
- Force overshoot, hold behaviour and repeatability after a trustworthy force scale exists.

## Suggested recording fields

Record time, raw count, averaging method, reference load, converted force, PFT output, actuator command, supply conditions, temperature when available, and notes about mounting or settling.

## Validation sequence

1. Establish and repeat the unloaded baseline with no commanded motion.
2. Apply known reference loads using the final mounting arrangement.
3. Compare loading and unloading cycles and quantify repeatability.
4. Investigate stability while the actuator electronics are active.
5. Only then evaluate force feedback, overshoot and hold behaviour.

The repository does not contain an independently verified final calibration curve or a completed uncertainty budget.
