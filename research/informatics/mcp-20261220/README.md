# Universal Informatics · Stage 6 and Quantum evidence

[Open Quantum chat on staging](https://staging.universalmind.tv/informatics/?area=quantum&entry=research) · [Open Connect](https://staging.universalmind.tv/informatics/connect/) · [Review the 50 questions](answers.md)

## What the agent receives

The publication graph covers 1,621 distinct publications. A research question can retrieve examples by relevance, look up a publication and inspect indexed relationships. An active reader selection stays restricted to its own records and permitted passages.

Quantum chat and the Astra planning step use the same public evidence builder. It selects up to three ranked publication examples and up to three named Atlas records per initial request. It includes the research release, source hashes, target counts, native shape counts, matching periods, background references and the recorded experiment’s scope. M9 is explicitly labelled as the study reference when no modulus is named. Chat can retrieve further records and individual sections. An index tag, shared shape or period alone provides no evidence of a biological outcome.

Astra receives the bounded context through its existing authenticated memory route, alongside the original research stimulus. This leaves reviewed memories, literature, access controls and study budgets intact. The planning step receives evidence for the question. This does not grant the runner unrestricted tool access, train a model, launch an experiment or certify a hypothesis.

## A short proof

> How many publications are tagged OXTR in Informatics? Compare M9 and M18 on Pisano period, native chevrons and the unicursal hexagram. Does our recorded quantum experiment establish a biological effect? Cite the index, Atlas and experiment.

The [staged Quantum reply](quantum-answer.json) cited five sources. 71 publications carry the OXTR tag. M9 and M18 share a period of 24 and one native chevron each. M9 has one indexed unicursal hexagram and M18 has none. A biological effect remains unestablished. The shape counts describe the Atlas drawing rules.

| Evidence | Scope |
| --- | --- |
| [Quantum integration](ontology.json) | Offline test with synthetic authentication, database rows and embeddings, real graph data and the project’s Python excerpt function. All original planning inputs survived. No live authenticated study was submitted. |
| [Native geometry](quantum.json) | Read-only MCP checks of public study, periods and five native shapes per modulus, plus a signed-out check on the protected memory endpoint. |
| [Atlas](atlas.json) | M1 through M1001, all record hashes and periods, and the M9 E8 geometry version. Full detail remains accessible with `get_atlas_record`. |
| [Reader](reader.json) and [Connect](connect.json) | Muted headless Chromium with 390 and 1440 pixel viewports. Frontiers and Nature conversations used their actual reader selections. |
| [MCP results](staging.json) and [comparison](comparison.json) | Ordered publication IDs for 50 questions, 279 returned citation checks, 48 saved Universal One answers and two new publisher answers. [Briefs](answers.md) were written from the results. This is a retrieval and reference audit. It does not measure answer quality for every possible MCP client. |
| [Parallel work allocation](snapshot.json) | Four verified public downloads. 1,000 local partitions cover 1,622,621 possible publication and modulus pairs exactly once. No agents were launched or load tested. |
| [Music experiment](music.json) | Local LangGraph 1.3.5 workflow. Only fixed public research searches went to MCP. No source records, scores, private prompts or listener information went to the public service. |

## Music findings

The Notion schema exposed 187 properties. The local profiles vary by medium. The first comparison used 37 shared score fields, with 1,338 matched values across 30 DJ sets, 12 radio stations and two videos. Of 68 local items, 23 in review and one without a mirror link were excluded. Seven score discrepancies were confined to records under review.

For DJ sets the Calm and Recovery scores correlated at 0.924. Grouping by credited artist gave 0.912 across 23 groups. Keeping each distinct score pair once gave 0.871 across 12 pairs. These are exploratory editorial patterns across many comparisons. No listener response was measured. The workflow makes no catalogue, recommendation or Notion changes.

## Reproduction notes

Run from the repository root. Use Node 24 for the JS checks. The MCP transport is [the staging endpoint](https://informatics-universal-one-staging.universalmind.workers.dev/mcp). Browser scripts require the dedicated muted Playwright runtime. Model-backed chat scripts submit real requests.

```sh
qa=research/informatics/mcp-20261220
node tools/build-quantum-geometry.mjs --check
node --experimental-test-module-mocks "$qa/ontology.mjs"
node "$qa/verify.mjs"
node "$qa/verify.mjs" --staging
node "$qa/compare.mjs" "${APPROVED_ANSWER_ARCHIVE}"
node "$qa/atlas.mjs"
node "$qa/quantum-check.mjs"
python3 "$qa/snapshot.py"
```

The optional comparison step takes the prior approved answer archive with its review file and saved responses. The archive stays outside this release. The compact comparison above preserves counts and source IDs.

Regenerate the compact geometry index with `node tools/build-quantum-geometry.mjs` when the published Atlas changes. Keep the approved music projection outside source control. The optional private workflow takes a JSON file with `field_count` and `records` containing source URL, media class, approval status, permission scope and comparable numeric scores. Run `music_research.py` with the input and output file paths. No private export is needed for public retrieval.

## Staging record

The staged connector and Atlas commits are `223c750d` and `ae5e337c`. The Quantum evidence source is `ca8a5bcc`. Panthur uploaded only the Connect HTML and script. The final staging research Worker version is `167581b7-c9dc-4359-8f6a-762da7873679`. No production or compute service deployment formed part of this proof.
