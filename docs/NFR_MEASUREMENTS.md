# NFR measurements

How the non-functional figures are measured, and the figures so far. The evidence
is the **handset** column. The development-machine column is a floor and a
regression check, not evidence: a laptop is several times faster than an
entry-level Android.

---

## Targets

**Not stated anywhere in this repository.** The code cites NFR2 (the home screen
renders without aggregating the ledger; search latency is logged), NFR3
(offline-first), NFR4 (credentials), NFR6 (privacy), NFR7 (100 000+ SKUs) and
NFR8 (collision detection), but no document here gives a millisecond figure for
any of them.

**Decided (28 Sep 2026): the figures are reported raw, with no pass or fail.**
No threshold is set here until the SRS figures are supplied. A threshold chosen
after the measurement would be one picked to pass, which is worse than none; the
measured figures stand on their own. The targets go in this table when the SRS
numbers arrive, and not before.

| Measure | Target | Source |
| --- | --- | --- |
| Cold start | — | SRS figure needed |
| Search, both paths | — | SRS figure needed (NFR2) |
| Allocation save | — | SRS figure needed |
| Migration | — | SRS figure needed |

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
the catalogue's 410 rows.

**Onboarding write.** The one transaction that turns onboarding's five steps into
a month: student, five pockets, allowance, split.

**Allocation save.** `saveAllocation` as Allocate calls it — validation (BR-01,
BR-09) and the write — with the split changing on every run.

**Search, local path.** What Shop does with no signal: synonym expansion, the
three-pass catalogue search, ranking and reasons, limited to Shop's twenty rows.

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
| Search, local path | | | 24 | |
| Search, AI path | | | 8 | |

### Development machine (floor only — not evidence)

Measured 28 Sep 2026 by `BENCH=1 npx vitest run src/bench/local.bench.test.ts
--silent=false`, which runs `src/bench/plan.ts` — the same work as the handset
run — over `node:sqlite`. Machine: Intel Core i5-1155G7 (8 threads), Node
22.17, on a busy desktop (a browser and an editor open, swap full). Three runs;
the table gives the range of each run's median and p95.

| Measure | Median | p95 | n per run |
| --- | --- | --- | --- |
| Migration, fresh install | 4.7–6.2 ms | 7.1–8.9 ms | 10 |
| Onboarding write | 2.1–2.7 ms | 9.6–12 ms | 10 |
| Allocation save | 0.7–0.9 ms | 1.0–1.4 ms | 20 |
| Search, local path | 0.9–1.0 ms | 3.6–5.3 ms | 24 |
| Search, AI path | not run | — | — |
| Cold start | not run | — | — |

**Why these are a floor and nothing more:**

- The test database is **in memory**, so these figures include no storage cost
  at all. On the phone every write goes to flash, and that cost is left out
  here entirely.
- Migration here is the harness applying the journal's SQL, not drizzle's expo
  migrator. The SQL is the same, including the catalogue's rows; the bookkeeping
  around it is not.
- The CPU is a laptop's. The JavaScript runs in V8 under Node, not in Hermes on
  a phone.
- There is no AI-path figure because that figure is a network round trip from a
  student's connection, and a desk on fibre would flatter it. There is no
  cold-start figure because there is no app launch to time.

What they are good for is a regression check. Rerun the command after changing
the schema, the search or the allocation path, and compare with this table: a
change that moves a desk figure will move the handset's too.
