# US12824497 -- FIELD comparison

**Title:** Differential encoding for time series with complex payload
**Grant date:** 2026-12-08
**Assignee:** Dynatrace LLC
**Total claims:** 20  
**Independent claims:** 3 (1, 11, 18)

> **Auto-generated heuristic analysis. ATTORNEY REVIEW REQUIRED.**  
> Each row matches the claim element text against FIELD architectural  
> features in `.github/field-features.yml`. Verdicts are starting  
> points for the attorney conversation, not legal conclusions.

## Strongest non-infringement arguments (auto-detected)

None auto-detected. Manual review required.

## Elements needing human review (14)

Elements where no FIELD-feature rule matched. Add new rules to `.github/field-features.yml` if patterns emerge:

- **preamble**: A computer-implemented method for encoding monitored data in a distributed computing network, comprising
- **1.a**: receiving, by a computer processor, two or more aggregation records in a sequence of aggregation records, each aggregation record represents measur...
- **1.b**: constructing a data stream for the sequence of aggregation records, the data stream having a header section and a payload section
- **1.c**: storing the data stream in a non-transitory memory, wherein, for each of the two or more aggregation records, extracting the observation count from...
- **preamble**: A computer-implemented method for encoding monitored data in a distributed computing network, comprising
- **11.a**: receiving, by a computer processor, two or more observation records in a sequence of observation records, each observation record represents measur...
- **11.b**: constructing a data stream for the sequence of observation records, the data stream having a header section and a payload section
- **11.c**: storing the data stream in a non-transitory memory, wherein, for each of the two or more observation records, processing a given observation record...
- **preamble**: A computer-implemented method for encoding monitored data in a distributed computing network, comprising
- **18.a**: receiving, by a computer processor, a histogram record representing measures of a performance metric and the performance metric indicates performan...
- ... and 4 more (see table below)

## Attorney conversation prompts

1. Are the auto-detected NON_INFRINGEMENT elements present in EVERY independent claim, or only some? (Critical for full-claim avoidance.)
2. Could the patent holder argue claim construction broadening to capture FIELD's architecture? (e.g., 'monitoring node' read broadly.)
3. What dependent claims would survive even if the independent claims are avoided? (Independent != only relevant.)
4. Does the patent file history (prosecution) show the applicant explicitly disclaiming what FIELD does?

## Claim 1 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 1.preamble | A computer-implemented method for encoding monitored data in a distributed computing network, comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.a | receiving, by a computer processor, two or more aggregation records in a sequence of aggregation records, each aggregation record represents measures of a performance metric and includes an observa... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.b | constructing a data stream for the sequence of aggregation records, the data stream having a header section and a payload section | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.c | storing the data stream in a non-transitory memory, wherein, for each of the two or more aggregation records, extracting the observation count from a given aggregation record and, in response to th... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 11 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 11.preamble | A computer-implemented method for encoding monitored data in a distributed computing network, comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 11.a | receiving, by a computer processor, two or more observation records in a sequence of observation records, each observation record represents measures of at least two performance metrics, where meas... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 11.b | constructing a data stream for the sequence of observation records, the data stream having a header section and a payload section | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 11.c | storing the data stream in a non-transitory memory, wherein, for each of the two or more observation records, processing a given observation record by compressing the measurement value for the one ... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 18 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 18.preamble | A computer-implemented method for encoding monitored data in a distributed computing network, comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.a | receiving, by a computer processor, a histogram record representing measures of a performance metric and the performance metric indicates performance of the computer network during a period of time... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.b | applying a first compression variant to the histogram record by compressing the bucket index values of the plurality of histogram tuples using delta compression | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.c | applying a second compression variant to the histogram record by compressing the multiplicity values of the plurality of histogram tuples using delta compression | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.d | selecting one of the first compression variant or the second compression variant, where the selected compression variant requires less storage space | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.e | forming a data stream from compressed data of the selected compression variant | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

