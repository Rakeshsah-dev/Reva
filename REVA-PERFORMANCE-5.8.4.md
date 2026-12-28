# Reva 5.8.4 performance candidate
Based on Reva 5.8.3 (Vega 6.0.1 provider contract), not Flicks. No public release is changed by this branch.
## Performance changes
- Catalogue deduplication uses per-provider sets instead of repeated JSON encoding. The isolated Fast Anything v4.0.1 verification (17 runs per version) measured 1.113 s vs 481.5 ms (2.31x, 56.7% less time) in a deterministic synthetic catalogue workload. Peak memory was 67.0 vs 67.3 MiB. 168 tool-replayed calls, 3/3 planted errors and 1,003 independent equivalence cases matched. This is not a full application or phone-speed measurement.
- Home no longer redundantly deduplicates already-normalized row data. Duplicate catalogue filters share one first-page request per load, while retaining row order/titles, cancellation, and bounded concurrency.
- Background provider auto-update is deferred until idle after the initial render; update checks skip redundant initial manifest refresh. Manual checks remain immediate.
- Searches reuse only recent successful exact-query results for same provider source and version, bounded to 16 entries and 160 results per entry for 90 seconds; no errors, empty results, settings-enabled providers or cancelled requests are cached. Clear Cache clears the memory cache. Search row lookup uses maps instead of scanning all rows repeatedly.
- Home and search exclude providers that cannot support the requested operation, honoring explicit Vega 6 capability metadata; legacy providers retain prior behavior.
- Artwork dimensions share in-flight native requests and bounded LRU memory (256 URL entries); hero selections cap at 32 providers; inactive Home/hero queries expire from RAM after 10 minutes instead of an hour. Existing persistent data remains.
- Existing Home virtualized list, TV focus, casting, downloads, provider sandbox and independent signing remain.
## Privacy
Advertising identifier/ad-services and unused overlay permissions blocked in standalone Android manifest. Firebase collection defaults off, retaining opt-in for configured builds. This is limited hardening, not a full dependency upgrade or malware-free certification.
## Verification limitations
Native Android startup, scrolling smoothness, memory, download and playback require physical-device measurement. No claim that a remote server or decoder is faster. Candidate APK uses signed version 5.8.4 (236).
