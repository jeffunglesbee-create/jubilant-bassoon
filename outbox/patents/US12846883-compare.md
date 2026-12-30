# US12846883 -- FIELD comparison

**Title:** Devices, systems, and method for generating and using a queryable index in a cyber data model to enhance network security
**Grant date:** 2026-12-29
**Assignee:** BlueVoyant LLC
**Total claims:** 20  
**Independent claims:** 3 (1, 9, 16)

> **Auto-generated heuristic analysis. ATTORNEY REVIEW REQUIRED.**  
> Each row matches the claim element text against FIELD architectural  
> features in `.github/field-features.yml`. Verdicts are starting  
> points for the attorney conversation, not legal conclusions.

## Strongest non-infringement arguments (auto-detected)

None auto-detected. Manual review required.

## Elements needing human review (36)

Elements where no FIELD-feature rule matched. Add new rules to `.github/field-features.yml` if patterns emerge:

- **preamble**: A method for indexing cyber event data in a scalable database for constant-time queries, the method comprising
- **1.a**: receiving, by a processor, cyber event data from one or more data sources
- **1.b**: reformatting, by the processor, the cyber event data from one or more original datasets into a common intermediary format, consisting of accessible...
- **1.c**: generating, by the processor, a unique hash value for a cyber event
- **1.d**: generating, by the processor, one or more rowKey indexes corresponding to: the unique hash value for the cyber event, one or more asset identifiers...
- **1.e**: storing, by the processor, the reformatted cyber event data into a row entry of one or more rowKey databases, wherein the one or more rowKey databa...
- **1.f**: mapping, by the processor, the row entry in the one or more rowKey databases to the one or more original datasets
- **1.g**: receiving, by the processor, a rowKey query based on a parameter of rowKey fields
- **1.h**: returning, by the processor, the cyber event data as query results based on the rowKey query, wherein query results are returned at a constant-time...
- **1.i**: identifying, by the processor, a malicious behavior based on the returned query results
- ... and 26 more (see table below)

## Attorney conversation prompts

1. Are the auto-detected NON_INFRINGEMENT elements present in EVERY independent claim, or only some? (Critical for full-claim avoidance.)
2. Could the patent holder argue claim construction broadening to capture FIELD's architecture? (e.g., 'monitoring node' read broadly.)
3. What dependent claims would survive even if the independent claims are avoided? (Independent != only relevant.)
4. Does the patent file history (prosecution) show the applicant explicitly disclaiming what FIELD does?

## Claim 1 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 1.preamble | A method for indexing cyber event data in a scalable database for constant-time queries, the method comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.a | receiving, by a processor, cyber event data from one or more data sources | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.b | reformatting, by the processor, the cyber event data from one or more original datasets into a common intermediary format, consisting of accessible attributes including a timestamp of an event occu... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.c | generating, by the processor, a unique hash value for a cyber event | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.d | generating, by the processor, one or more rowKey indexes corresponding to: the unique hash value for the cyber event, one or more asset identifiers, and the timestamp of the event occurrence, where... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.e | storing, by the processor, the reformatted cyber event data into a row entry of one or more rowKey databases, wherein the one or more rowKey databases are organized according to contiguous rowKeys ... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.f | mapping, by the processor, the row entry in the one or more rowKey databases to the one or more original datasets | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.g | receiving, by the processor, a rowKey query based on a parameter of rowKey fields | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.h | returning, by the processor, the cyber event data as query results based on the rowKey query, wherein query results are returned at a constant-time regardless of a total number of row entries in th... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.i | identifying, by the processor, a malicious behavior based on the returned query results | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.j | implementing, by the processor, a security enhancement to mitigate the identified malicious behavior | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 9 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 9.preamble | A system for indexing cyber event data into a scalable distributed rowKey indexed database, the system comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.a | at least one processor | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.b | at least one memory communicatively coupled to the at least one processor | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.c | an input/output interface configured for accessing data from one or more external sources, each of the one or more external sources communicatively coupled to the at least one processor | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.d | a database residing in the at least one memory and configured to store the data, wherein the at least one memory is configured to store instructions executable by the at least one processor to: rec... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.e | reformat the cyber event data from one or more original datasets into a common intermediary format, consisting of accessible attributes including a timestamp of an event occurrence and one or more ... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.f | generate a unique hash value for a cyber event | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.g | generate one or more rowKey indexes corresponding to the unique hash value for the cyber event, the one or more asset identifiers, and the timestamp of the event occurrence, wherein the asset ident... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.h | store the reformatted cyber event data into a row entry of one or more rowKey databases, wherein the one or more rowKey databases are organized according to contiguous rowKeys indexes | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.i | map the row entry in the one or more rowKey databases to the one or more original datasets | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.j | receive a rowKey query based on a parameter of rowKey fields | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.k | return a portion of the cyber event data as query results based on the rowKey query, wherein the query results are returned at a constant-time regardless of a total number of row entries in the one... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.l | identify a malicious behavior based on the returned query results | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 9.m | implement a security enhancement to mitigate the identified malicious behavior | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 16 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 16.preamble | A method for indexing cyber event data in a scalable database for constant-time queries, the method comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.a | receiving, by a processor, cyber event data from one or more data sources | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.b | reformatting, by the processor, the cyber event data from a first dataset into a common intermediary format, consisting of accessible attributes including a timestamp of an event occurrence and one... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.c | generating, by the processor, a unique hash value for a cyber event | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.d | generating, by the processor, one or more rowKey indexes corresponding to: the unique hash value for the cyber event, one or more asset identifiers, and the timestamp of the event occurrence, where... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.e | storing, by the processor, the reformatted cyber event data into a row entry of one or more rowKey databases, wherein the one or more rowKey databases are organized according to contiguous rowKeys ... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.f | mapping, by the processor, the row entry in the one or more rowKey databases to the first dataset of the plurality of datasets | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.g | receiving, by the processor, a rowKey query based on a parameter of rowKey fields | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.h | returning, by the processor, the cyber event data as query results based on the rowKey query, wherein query results are returned at a constant-time regardless of a total number of row entries in th... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.i | identifying, by the processor, a malicious behavior based on the returned query results | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 16.j | implementing, by the processor, a security enhancement to mitigate the identified malicious behavior | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

