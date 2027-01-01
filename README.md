# Register Bench · Engineering Desk

[Open the project](https://fuyazhou.github.io/engineering-desk/) or open docs/index.html offline. Select an engineering review scope, check input requirements, try a synthetic example and export an acceptance checklist. All work happens in the current browser. Keep hardware identifiers and private information out of links.

An exported brief records an intended scope. It cannot validate a device, authorize field work or certify an installation. Check any supplied evidence and acceptance criteria independently before using a report.

## Reproduce a register conflict

Select Register map check and expand **Reproduce the overlap at offset 1**. Compare the two affected rows with the findings CSV and run both pairs in the [worksheet](https://fuyazhou.github.io/one-person-company-lab/map-review/#worksheet). The exercise uses synthetic data.

The synthetic map example now uses example.diagnosticRows.rows and example.issues.rows alongside source links and worksheet checks. This replaces the previous normalized array and flat issues list. The project brief format is unchanged.

## Try a reader fault

Open [RTU regression suite](https://fuyazhou.github.io/engineering-desk/?plan=suite) and switch on **Simulate a missing CRC check**. The temperature still matches, but the example reader accepts one corrupted reply. Expand **Replay files and results** and load suite.json followed by readings.json in [Modbus Proof](https://fuyazhou.github.io/modbus-proof/observations.html). Inspect negative.json and rejections.json separately for the four fault checks.

These files are fixed synthetic examples. No user form data enters the test files. Confirm one model, one configuration and up to ten points for the RTU scope. TCP and saved exchange investigations require a custom review.
