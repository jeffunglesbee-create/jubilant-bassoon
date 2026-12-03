# US12817827 -- FIELD comparison

**Title:** Asymmetric accelerated file replication service in a distributed computing environment
**Grant date:** 2026-12-01
**Assignee:** Akamai Technologies, Inc.
**Total claims:** 20  
**Independent claims:** 3 (1, 17, 18)

> **Auto-generated heuristic analysis. ATTORNEY REVIEW REQUIRED.**  
> Each row matches the claim element text against FIELD architectural  
> features in `.github/field-features.yml`. Verdicts are starting  
> points for the attorney conversation, not legal conclusions.

## Strongest non-infringement arguments (auto-detected)

None auto-detected. Manual review required.

## Elements needing human review (22)

Elements where no FIELD-feature rule matched. Add new rules to `.github/field-features.yml` if patterns emerge:

- **preamble**: A method for replicating a file from a source location to a destination location across a distributed set of nodes, each such node supporting a fil...
- **1.a**: responsive to publication of a job file, the job file having been created in association with receipt of the file at the source location, the job f...
- **1.b**: (b) upon determining that the file is not present in the destination location, determining whether a logical file representation of the file exists
- **1.c**: (c) upon determining that no logical file representation of the file exists, creating the logical file representation
- **1.d**: (d) determining whether the logical file representation created in step (c) is unique
- **1.e**: (e) upon determining that the logical file representation created in step (c) is not unique, resolving a conflict between the logical file represen...
- **1.f**: (f) thereafter, determining, based on the final logical file representation, what fragments are missing from the file at the destination location
- **1.g**: (g) upon determining that there is a missing fragment, retrieve the missing fragment from an available source, and transfer the missing fragment to...
- **1.h**: (h) repeating at least steps (f) and (g) until a determination is made that the file at the destination location is complete
- **1.i**: wherein the file transfer processes operate independently of one another
- ... and 12 more (see table below)

## Attorney conversation prompts

1. Are the auto-detected NON_INFRINGEMENT elements present in EVERY independent claim, or only some? (Critical for full-claim avoidance.)
2. Could the patent holder argue claim construction broadening to capture FIELD's architecture? (e.g., 'monitoring node' read broadly.)
3. What dependent claims would survive even if the independent claims are avoided? (Independent != only relevant.)
4. Does the patent file history (prosecution) show the applicant explicitly disclaiming what FIELD does?

## Claim 1 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 1.preamble | A method for replicating a file from a source location to a destination location across a distributed set of nodes, each such node supporting a file transfer process, the file comprising a set of f... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.a | responsive to publication of a job file, the job file having been created in association with receipt of the file at the source location, the job file including identification of the destination lo... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.b | (b) upon determining that the file is not present in the destination location, determining whether a logical file representation of the file exists | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.c | (c) upon determining that no logical file representation of the file exists, creating the logical file representation | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.d | (d) determining whether the logical file representation created in step (c) is unique | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.e | (e) upon determining that the logical file representation created in step (c) is not unique, resolving a conflict between the logical file representation and one or more other logical file represen... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.f | (f) thereafter, determining, based on the final logical file representation, what fragments are missing from the file at the destination location | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.g | (g) upon determining that there is a missing fragment, retrieve the missing fragment from an available source, and transfer the missing fragment to the destination location | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.h | (h) repeating at least steps (f) and (g) until a determination is made that the file at the destination location is complete | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 1.i | wherein the file transfer processes operate independently of one another | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 17 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 17.preamble | A file replication system operating between a source location and a destination location, comprising | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 17.a | a distributed set of nodes, wherein a node comprises at least one physical or virtual machine, and computer memory holding computer program instructions, the computer program instructions comprisin... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 17.b | wherein a set of file transfer processes across the distributed set of nodes operate independently of one another, wherein a behavior of a given file transfer process in the set of file transfer pr... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 17.c | the set of file transfer processes operating on a set of fragments instead of on the file, thereby replicating the file from the source location to the destination location | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

## Claim 18 (independent)

| # | Claim element | FIELD verdict | Confidence | Rationale |
|---|---|---|---|---|
| 18.preamble | A method for replicating a file from a source location to a destination location across a distributed set of nodes, each such node supporting a file transfer process, the file comprising a set of f... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.a | responsive to publication of a job file, the job file including identification of the destination location, and the set of fragments, performing the following sub-steps at each of a set of active f... | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.b | (b) upon determining that the file is not present in the destination location, obtaining a logical file representation from the destination location | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.c | (c) determining, based on the logical file representation, what fragments are missing from the file at the destination location | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.d | (d) upon determining that there is a missing fragment, retrieving the missing fragment from an available source | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.e | (e) upon verifying an integrity of the missing fragment retrieved from the available source, transferring the missing fragment to the destination location | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.f | (f) repeating at least steps (c) through (e) until a determination is made that the file at the destination location is complete | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |
| 18.g | wherein the file transfer processes in the set of active file transfer processes operate independently of one another | REVIEW | LOW | No FIELD-feature rule matched; needs human review. |

