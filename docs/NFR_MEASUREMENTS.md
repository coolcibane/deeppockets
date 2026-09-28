# NFR measurements

How the non-functional figures are measured, and the figures so far. The evidence
is the **handset** column. The development-machine column is a floor and a
regression check, not evidence: a laptop is several times faster than an
entry-level Android.

---

## Targets

**NFR2, from the SFEN301 deck:** search queries under **500 ms**, local database
retrievals under **300 ms**. Supplied 2026-09-28. Until then no target existed in
the repository and the figures were reported raw, with no pass or fail — a
threshold chosen after measuring would have been one picked to pass.

Judged by the **p95**, not the median, and strictly under: a figure most runs
beat is not the figure a student notices. Everything else here has no target in
the deck and is reported raw.

| Measure | Target | Source |
| --- | --- | --- |
| Search, local path | < 500 ms | Deck, NFR2 |
| Search, AI path | < 500 ms | Deck, NFR2 — **known exceedance**, below |
| Local reads | < 300 ms | Deck, NFR2 ("local database retrievals") |
| Cold start | — | none in the deck |
| Allocation save, onboarding write | — | none in the deck (writes) |
| Migration | — | none in the deck |

**The AI path is a known exceedance.** The local path is inside budget; the AI
path costs ~750 ms and degrades to local when unavailable. Measured from a
development machine on 2026-09-28, the `search-enrich` round trip alone was 575–999
ms (median 749 ms, p95 999 ms, n 8), before the local search runs. It is a model
call on Groq through an Edge Function; the app waits up to 4 s for it and then
searches locally, so a search never waits longer than that and never fails for
want of it. Progressively refining the local results when the AI answer lands
was considered and not built: results reordering after they appear is a worse
experience than a one-second wait, and it needs design the system does not have.

---

## What each figure is

**Cold start — bundle start to first usable screen.** Metro stamps
`__BUNDLE_START_TIME__` on the native monotonic clock the instant the app's
JavaScript starts; the first screen a student can act on (the PIN lock, Home,
sign-in or onboarding) stamps again when it has rendered with its data
(`src/lib/startupTiming.ts`). It **does not include** the native process starting
or, in Expo Go, Expo Go loading the project — those happen before any of the
app's code exists. With the lock on, it ends when the lock is on screen, not when
the student has typed their PIN. Every launch is kept (the last twenty); the
figure is the median over several cold launches.

**Migration — fresh install.** A new database brought to the current schema by the
same migrator the app runs at startup: every migration in the journal, including
the catalogue's 415 rows (6 shops, 75 products, 334 prices).

**Onboarding write.** The one transaction that turns onboarding's five steps into
a month: student, five pockets, allowance, split.

**Allocation save.** `saveAllocation` as Allocate calls it — validation (BR-01,
BR-09) and the write — with the split changing on every run.

**Search, local path.** What Shop does with no signal: synonym expansion, the
three-pass catalogue search, ranking and reasons, limited to Shop's twenty rows.

**Local reads.** NFR2's "local database retrievals": the reads the screens make —
Home's month and pockets, a pocket's lines, the Lists tab, the goals and the sync
pill's recount — twenty times each, as one set of samples.

**Search, AI path.** The same, after the `search-enrich` round trip, from the
phone's own connection. A query that fell back to the local path is counted
separately and left out of the figure, because it did not measure the AI path.

All timing samples are summarised as the **median and the 95th percentile**
(nearest rank, so every figure is a run that really happened — `src/bench/stats.ts`).

---

## How to measure on a handset

1. Install the publish on the phone (Expo Go, as for testing).
2. **Cold start:** close the app fully (swipe it away from recents) and open it.
   Do this at least five times. Each launch adds a figure.
3. Profile → Settings → **Measure performance**. The cold-start median is at the top.
4. Tap **Run the benchmarks**, with signal. It runs against a scratch database
   made for the run and deleted after — the student's own pockets are not touched.
5. Tap **Copy results** and paste them here. The paste includes the build and
   device block, so every figure is tied to a phone and a publish.

---

## Figures

### Handset

**Not yet measured.** No handset is reachable from the development machine; these
come from Settings → Measure performance on the phone.

| Measure | Median | p95 | n | Phone, build |
| --- | --- | --- | --- | --- |
| Cold start | | | | |
| Migration, fresh install | | — | 1 | |
| Onboarding write | | — | 1 | |
| Allocation save | | | 20 | |
| Local reads (< 300 ms) | | | 100 | |
| Search, local path (< 500 ms) | | | 24 | |
| Search, AI path (< 500 ms) | | | 8 | |

### Development machine (floor only — not evidence)

Measured 28 Sep 2026 by `BENCH=1 npx vitest run src/bench/local.bench.test.ts
--silent=false`, which runs `src/bench/plan.ts` — the same work as the handset
run — over `node:sqlite`. Machine: Intel Core i5-1155G7 (8 threads), Node
22.17, on a busy desktop. Three runs; the table gives the range of each run's
median and p95.

| Measure | Median | p95 | n per run | NFR2 (by p95) |
| --- | --- | --- | --- | --- |
| Migration, fresh install | 3.8–4.2 ms | 5.7–6.5 ms | 10 | no target |
| Onboarding write | 1.5–1.8 ms | 7.6–8.3 ms | 10 | no target |
| Allocation save | 0.5 ms | 0.6–1.2 ms | 20 | no target |
| Local reads | 0.2–0.3 ms | 2.2–2.8 ms | 100 | under 300 ms |
| Search, local path | 0.5–0.6 ms | 2.6–2.7 ms | 24 | under 500 ms |
| Search, AI path (round trip only, this machine's connection) | 749 ms | 999 ms | 8 | **over 500 ms** |
| Cold start | not run | — | — | no target |

A year of data (1 800 spends, twelve closed months) read the same way stays in
single milliseconds on this machine: Home 0.5 ms, the Lists tab 1.1 ms, the
sync pill's recount of a whole year left unsent 17 ms (p95 23 ms).

### At 100 000 products (NFR7)

The deck's NFR7 asks for an architecture that holds 100 000+ SKUs; NFR2's 500 ms
is the bar a search there has to clear. Measured with the scale test —
`BENCH_SCALE=1 npx vitest run src/bench/local.bench.test.ts --silent=false` on the
desk, *Run at 100 000 products* on the phone — which grows a scratch catalogue by
100 000 products in which every product carries a word no other has: the worst
case for the misspelling search, whose remembered per-word scores then buy
nothing.

| Measure (desk, two runs) | Median | p95 | NFR2 (by p95) |
| --- | --- | --- | --- |
| Search, local path (8 queries) | 55–62 ms | 178–208 ms | under 500 ms |
| Misspelt ("mielie meel") | 53–57 ms | 54–62 ms | under 500 ms |
| Matching nothing ("xylophone") | 287–313 ms | 299–321 ms | under 500 ms |

**Before the fix** the same no-match query took 968 ms (p95 1 107 ms) on the same
machine, with a catalogue far kinder to it (twenty words repeated): the fuzzy pass
read every product's whole row into JavaScript and re-derived the query's and
every word's trigrams for each product. It now reads only ids and search text,
works out the query once, scores each distinct word once, and loads whole rows
for the hits alone — the scores unchanged, which a test holds against the old
algorithm. The aisle pass is a SQL filter instead of a second full read.

**The handset figure is the one that matters and is not measured yet.** A phone
is several times slower than this laptop, and 300 ms here is not far enough
under 500 ms to promise the phone clears it. If *Run at 100 000 products* comes
back over, the next step is to bound the pass, and that is a decision about which
misspellings go unfound.

| Handset | Median | p95 | Phone, build |
| --- | --- | --- | --- |
| Search, local path | | | |
| Misspelt | | | |
| Matching nothing | | | |

**Why these are a floor and nothing more:**

- The test database is **in memory**, so these figures include no storage cost
  at all. On the phone every write goes to flash, and that cost is left out
  here entirely.
- Migration here is the harness applying the journal's SQL, not drizzle's expo
  migrator. The SQL is the same, including the catalogue's rows; the bookkeeping
  around it is not.
- The CPU is a laptop's. The JavaScript runs in V8 under Node, not in Hermes on
  a phone.
- The AI-path figure is this machine's connection to Groq through the Edge
  Function, and a student's res Wi-Fi or mobile data will not be quicker; it
  is over the target already, so it is recorded as the known exceedance above
  rather than as a floor. There is no cold-start figure because there is no
  app launch to time.

What they are good for is a regression check. Rerun the command after changing
the schema, the search or the allocation path, and compare with this table: a
change that moves a desk figure will move the handset's too.
