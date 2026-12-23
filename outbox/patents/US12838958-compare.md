# US12838958 -- FIELD comparison

**Title:** Method and system for computing aggregable and aligned fingerprints of sets for fast cardinality, overlap and similarity computation
**Grant date:** 2026-12-22
**Assignee:** Dynatrace LLC
**Total claims:** 22  
**Independent claims:** 3 (1, 13, 14)

> **Auto-generated heuristic analysis. ATTORNEY REVIEW REQUIRED.**  
> Each row matches the claim element text against FIELD architectural  
> features in `.github/field-features.yml`. Verdicts are starting  
> points for the attorney conversation, not legal conclusions.

## Strongest non-infringement arguments (auto-detected)

- **1.b**: receiving, by a monitoring server, a plurality of observation events resulting from transactions executed in the distributed computing environment,...  
  -> FIELD runs entirely client-side. PM-26-O measures CLS in-browser and exposes the result via ?clsdebug=1 panel. No remote monitoring server. No data transfer to any backend.

## Elements needing human review (15)

Elements where no FIELD-feature rule matched. Add new rules to `.github/field-features.yml` if patterns emerge:

- **preamble**: A computer-implemented method for determining a performance metric in a distributed computing environment, comprising
- **1.a**: setting values of configuration parameters for a first sketching data structure, where the first sketching data structure is partitioned into a plu...
- **1.c**: determining, for each observation event in the plurality of observation events, a target set to which the observation event belongs using the data ...
- **1.d**: extracting, for each observation event in the plurality of observation events, a value for a data element from the given observation event
- **1.e**: updating, for each observation event associated with the target set, the first sketching data structure based on the value of the data element from...
- **1.f**: estimating cardinality of data in the target set using data stored in the first sketching data structure
- **preamble**: A computer-implemented method for determining a performance metric in a distributed computing environment, comprising
- **13.a**: setting values of a configuration parameters for a first sketching data structure, where the first sketching data structure is partitioned into a p...
- **13.b**: a as rate of an exponential distribution and a recording parameter, b, that controls recording of data into the first sketching data structure
- **13.c**: receiving, by a data recorder, a plurality of observation events resulting from activities executed in the distributed computing environment, where...
- ... and 5 more (see table below)

## Attorney conversation prompts

1. Are the auto-detected NON_INFRINGEMENT elements present in EVERY independent claim, or only some? (Critical for full-claim avoidance.)
2. Could the patent holder argue claim construction broadening to capture FIELD's architecture? (e.g., 'monitoring node' read broadly.)
3. What dependent claims would survive even if the independent claims are avoided? (Independent != only relevant.)
4. Does the patent file history (prosecution) show the applicant explicitly disclaiming what FIELD does?

## Claim 1 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 1.preamble | A computer-implemented method for determining a performance metric in a distributed computing environment, comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.a | setting values of configuration parameters for a first sketching data structure, where the first sketching data structure is partitioned into a plurality of registers and the configuration paramete... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.b | receiving, by a monitoring server, a plurality of observation events resulting from transactions executed in the distributed computing environment, where each observation event includes data that a... | NON_INFRINGEMENT | HIGH | FIELD runs entirely client-side. PM-26-O measures CLS in-browser and exposes the result via ?clsdebug=1 panel. No remote monitoring server. No data... |
| 1.c | determining, for each observation event in the plurality of observation events, a target set to which the observation event belongs using the data that associates the observation event with the tar... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.d | extracting, for each observation event in the plurality of observation events, a value for a data element from the given observation event | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.e | updating, for each observation event associated with the target set, the first sketching data structure based on the value of the data element from the given observation event and in accordance wit... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.f | estimating cardinality of data in the target set using data stored in the first sketching data structure | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 13 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 13.preamble | A computer-implemented method for determining a performance metric in a distributed computing environment, comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.a | setting values of a configuration parameters for a first sketching data structure, where the first sketching data structure is partitioned into a plurality of registers and the configuration parame... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.b | a as rate of an exponential distribution and a recording parameter, b, that controls recording of data into the first sketching data structure | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.c | receiving, by a data recorder, a plurality of observation events resulting from activities executed in the distributed computing environment, where each observation event includes data that associa... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.d | determining, for each observation event in the plurality of observation events, a target set to which the observation event belongs using the data that associates the observation event with the giv... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.e | determining, for each observation event in the plurality of observation events, an update value for the first sketching data structure, where the update value is derived from a logarithm of a speci... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.f | selectively updating, for each observation event in the plurality of observation events, the first sketching data structure based on the update value and in accordance with the recording parameter,... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 13.g | estimating cardinality of data in the target set using data stored in the first sketching data structure | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 14 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 14.preamble | The method of 13 where register values are only updated with an update value when the update value is greater than the value currently stored in the register; where a first update value derived fro... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

