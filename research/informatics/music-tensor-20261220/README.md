# Music Tensor Kernel in Universal One

[Quantum chat](https://staging.universalmind.tv/informatics/?area=quantum&entry=research) · [Staging inventory](https://informatics-universal-one-staging.universalmind.workers.dev/api/v1/inventory) · [Music Atlas](https://staging.universalmind.tv/informatics/music-atlas/music-atlas.json)

## Source of truth

The research Worker imports the same adaptive music catalogue JSON and station JSON as I AM. Both hashes match the Panthur manifest. The radio filename retains its historical export name. Runtime retrieval uses no Notion calls or credentials. Each Worker release bundles the committed JSON snapshot. New catalogue data takes effect on the next build and deployment of that service.

The catalogue already contains the DJ sets. Each item enters once. The catalogue's list of station IDs determines which radio entries enter the index. No private listener profiles, playback URLs, editorial notes or individual score vectors appear in the returned music evidence.

| Medium | Indexed | Approved in JSON |
| --- | ---: | ---: |
| Music videos | 25 | 2 |
| DJ sets | 30 | 30 |
| Radio stations | 13 | 13 |
| Total | 68 | 45 |

The 23 items under review count toward coverage only. The earlier mirror comparison omitted a supplemental radio station. This index includes it because the I AM JSON includes it. Catalogue approval describes editorial status and grants no new playback or distribution rights.

The graph records which profile groups are present and uses 37 numeric scoring dimensions. It finds 1,350 observed scores on approved items, preserving missing values. It does not assume that every item has 144 populated fields.

## Linked evidence

- The planning route can compare a named pair of scores within each medium with at least eight complete, varying pairs. These are exploratory associations between editorial judgements. No listener outcome was measured.
- The Sound index contains 132 publications with a music mention, including seven with an HRV mention and 18 indexed for anxiety. The terms supply research leads. They do not establish that a paper tested any catalogue recording.
- The six Music Atlas models describe mathematical structures. The published phrase rotation matches the displayed M9 Beta cycle of 4, 8, 7, 5, 1, 2. No automatic match to the audio of a recording is asserted.
- MCP clients can read `get_inventory.musicTensor`, use its filters with `graph_search`, and follow the research IDs via `graph_publication`. Public responses contain aggregate information. Filtered reader conversations remain inside their selected publications.

## Verification

The [planning test](planner.json) used the actual graph, memory route and Python excerpt function with synthetic authentication, database results and embeddings. No live study or hardware request was made. [Staging checks](staging.json) exercised MCP, source hashes, anonymous denial on the private memory route, and the Music Atlas and M9 data. [I AM guide](portal.json) and [Quantum chat](chat.json) capture live replies and the rendered transcript or citations in separate muted browser sessions.

The initial HRV test hit the QA spending ceiling while preloading unrelated biofeedback material. The revised routing keeps explicit biofeedback research accessible. The [repeat](chat-hrv.json) uses the original prompt and spending ceiling.

The staging source commits are `8a81f943` and `af755e12`. The final research Worker version is `69ea98e9-540c-4d3f-81f8-e4cbcb934e04`. The Panthur Informatics workflow checked 21,307 tracked assets with zero changed uploads.

Run the offline checks from the repository root using Node 24.

```sh
node research/informatics/music-tensor-20261220/verify.mjs
node --experimental-test-module-mocks research/informatics/music-tensor-20261220/planner.mjs
```

Use `verify.mjs --staging` for public read checks. The model-backed browser scripts use the project's dedicated muted Chromium runtime.
