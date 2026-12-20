# Universal Informatics research graph

The public reader is the authority for identity, search, paper assessments and chapter placement. Run `node tools/build-research-graph.mjs` after a research revision. Run `node tools/build-research-graph.mjs --check` and `node tools/check-research-graph.mjs` before releasing the research service. The compiled lookup is read-only. This revision has no persistent visitor feedback or CRM connection.

## Representation

Each publication has one ID and a set of aliases. A placement joins a publication to a topic, its chapter and its collection. Chapter and topic Trust Factors stay on those nodes. Paper Trust, Jadad and design assessments remain on the publication. Unassessed, inapplicable and numeric scores are distinct. The 128 records without chapter links remain in the search index. The graph stores 155 topic definitions, of which 152 occur in the interactive topic selector.

The graph indexes molecular targets, measured genes, study families, approaches, community evidence, age scope and condition evidence. Study findings and limitations retain the publication ID and link. Mentions of an intervention, mechanism or measurement are discovery links. Every cross-publication path describes shared indexing. Causal or therapeutic claims need evidence from the underlying studies. Neither the number of shared tags nor the number of chapter appearances counts as an independent replication.

## Asking questions

In the research reader, open Search papers, select the filters and ask Universal One about the selection. Results combine alternatives within a facet and intersect different facets. Current filter constraints apply to subsequent graph and passage requests, even for an empty result. Clear the filters and select all collections to return to a whole-library question. General research questions can use the existing semantic and lexical retrieval, specialist tools and the graph together. Graph queries can inspect exact group totals and pair counts, then look up specific records to check their findings.

## Verification

The 50 cases in `tools/research-graph-cases.mjs` pair questions with reader selections. The offline comparison replays the fields preserved by the earlier request format against the same reader and compares the new graph with the actual reader predicate and sort. This tests selection fidelity only. The 50 live reader checks compare counts and first-page IDs. One live question checks the complete GPT response, both source cards and the selection count. A blinded assessment of 50 paired model answers, including scientific accuracy, contradictions, latency and cost, remains separate from these checks.

Staging used the existing research Worker and the Panthur Informatics scope. The recorded service version and uploaded paths are in `staging.json`. The release includes no production deployment.
