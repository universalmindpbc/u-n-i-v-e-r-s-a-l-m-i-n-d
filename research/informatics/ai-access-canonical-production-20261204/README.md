# Production research indexing correction — 4 December 2026

The shared navigation script removed chapter identifiers from the canonical URL after page load. Google then treated the chapter as an alternative of the research index. The approved correction retains the chapter and record identifiers while excluding tracking and presentation parameters.

Approved staging source: `6230efccd52f02239b19ddf96d314d9906b476a8`.
Runtime cache version: `f469034e4158`.

## Release

Ben explicitly requested production deployment and QA. The existing Panthur `research-routing` deployment published exactly 21 committed assets. This audit and the production manifest are the only changes added after the approved source commit. Page content, styling and trust-cross presentation were preserved.

## Production verification

- All 37 chapter URLs retain their correct canonical after JavaScript runs in both the outer page and iframe.
- Four mobile chapter-navigation journeys pass.
- All 21 released assets return HTTP 200; both JavaScript files match the committed bytes and all 19 HTML entry points carry the new runtime token.
- Eighteen supporting reading, export, Connect and LLM-wiki routes return HTTP 200.
- Google Search Console live inspection fetched Sound chapter 1 successfully and reported the correct chapter canonical. Google accepted the indexing request. Its older indexed copy still used the research root; refreshed indexing remains pending.
- Local canonical cases cover 37 chapters, 1,621 unique records and four collections. Portal regression checks cover 14 legacy routes, 29 chapters and three maps.

## Ordinary consumer chat QA

Only public URLs and questions were supplied. No agent mode, source upload, connector, deep research or pasted research content was used.

| Interface | Observed result |
| --- | --- |
| ChatGPT guest web | Pass for the sample: all four collections and 37 chapter titles, plus eight accurate publication titles and individual trust scores across four chapters. |
| Gemini web, signed in | Partial: all 37 chapter titles and two accurate General chapter papers. It reported fetch errors for Sound, Vision and Language, including their static reading-room alternatives. |
| Google AI Mode web, signed in | Partial: four correct chapter names, but no requested paper titles or scores. Its claim of retrieval alone is insufficient for a pass. |
| Perplexity guest | Sign-up gate after prompt submission; no research answer. This result does not diagnose a website fetch failure. |
| Claude / Grok | No fresh test in this correction release. Prior security-verification and guest-signup gates remain recorded in the earlier release. |

The native iPhone Google Search app was not operated. Successful direct HTTP access and a Google live crawl do not establish successful retrieval inside every provider. Provider-specific causes remain unverified. Google recrawling and a future ordinary-chat retry can establish whether discovery improves after the corrected canonical is indexed.

The release contains no OpenAI API code change. The browser process was launched with audio disabled before navigation, and all automated media pages were paused and closed after checking.
