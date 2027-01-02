# Reva 5.8.6 offline download candidate
Based on public 5.8.4 (not Cinema Rooms). Prism Android beta reviewed at
FortoGraphy/prism-download-manager commit 405f4b05d391d832f42b2f2d09f6a0388f8f1b68 (MIT).
Its engine's checkpoint barrier (segmented/writer.rs, job.rs, transfer.rs) motivates
a Kotlin adaptation: force the already-written bytes before committing the missing-range
map. Reva already has segmented HTTP transfers, adaptive backoff and resume; no duplicate
Rust runtime or extra native libraries are introduced. The implementation is independent.
No throughput improvement is claimed without device benchmarks.

For paused/interrupted supported downloads, Watch saved part offline produces a disposable
local MP4 snapshot. HTTP MP4 needs a durable contiguous prefix and readable front-loaded
metadata; HLS needs complete initial video/audio segments and init segments. No remote
stream fallback, no torrent or encrypted HLS preview, no completion/watched status change.
Preview input is bounded to 256 MiB; insufficient data or unsupported video format is
reported, never presented as a successful full download. Reopen after more data arrives
for a longer snapshot. Existing complete-download playback and in-app updater remain.
