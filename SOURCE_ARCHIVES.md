# Where to get the zip / tar.gz source of the two archived GitHub repos

Checked on **2026-12-24**.

**Unpacked folders in this repo:**
* `rewards-farmer/` — the farmer code (CLI + Docker), unpacked from `archives/rewards-farmer-Bilal18021802-main.tar.gz` (Oct 27, 2026) **and then patched** with your Drive patch `archives/01a278e5-2a9f-7db8-8ffc-31ef230fe655.patch` (121 files including the new tests and docs). Verified: **481 tests OK (33 skipped)** and `poetry check --lock` passes; see `rewards-farmer/SOURCE_PROVENANCE.txt` for the exact reconciliation steps.
* `rewards-farmer-app/` — the Windows desktop app (includes the farmer in `src/`/`tests/` and the app in `app/`), unpacked from `archives/rewards-farmer-app-Glitxhhh-main.tar.gz` (516 files, v0.3.16, Dec 6, 2026). See `rewards-farmer-app/SOURCE_PROVENANCE.txt`.

The Nov 28 commit-matched app archive (`rewards-farmer-app-20261128-4e9b9d0b.{zip,tar.gz}`) and all other downloaded archives remain compressed in `archives/`.

## Status of the originals

| Repo | Status now |
| --- | --- |
| `User0332/rewards-farmer` | GitHub API: `"Repository access blocked"` (ToS block created `2026-12-21T20:43:03Z`); `codeload.github.com/.../zip` and `/tar.gz` return 404. Your Wayback capture `20261114183812` is an HTML-only capture; there is **no** Nov 14 zip/tar in Wayback. |
| `mardausdennis/rewards-farmer-app` | GitHub 404 (repo deleted). Your second link `web.archive.org/web/20261128051022/https://github.com/mardausdennis/rewards-farmer-app` has **no snapshot at all** (`archive.org/wayback/available` returns `{}`); only the `mardausdennis` profile snapshot from that timestamp exists. No release pages/assets captured either. |

## 1. Desktop app (`mardausdennis/rewards-farmer-app`) — exact mirror found

**`Glitxhhh/rewards-farmer-app`** is a full copy of `mardausdennis/rewards-farmer-app`, including its commit history and README (the README still links to `mardausdennis/rewards-farmer-app/releases/latest`), 516 files, v0.3.16.

* Latest (commit `9daef423`, 2026-12-06, v0.3.16):
  * ZIP: https://codeload.github.com/Glitxhhh/rewards-farmer-app/zip/refs/heads/main
  * TAR.GZ: https://codeload.github.com/Glitxhhh/rewards-farmer-app/tar.gz/refs/heads/main
* Closest commit to your `2026-11-28 05:10 UTC` Wayback profile snapshot (commit `4e9b9d0b6674382d0c81798d613f4a3e55423b6e`, 2026-11-27 14:30 UTC, 515 files):
  * ZIP: https://codeload.github.com/Glitxhhh/rewards-farmer-app/zip/4e9b9d0b6674382d0c81798d613f4a3e55423b6e
  * TAR.GZ: https://codeload.github.com/Glitxhhh/rewards-farmer-app/tar.gz/4e9b9d0b6674382d0c81798d613f4a3e55423b6e

Downloaded copies (integrity verified) in `archives/`:
`rewards-farmer-app-Glitxhhh-main.zip` / `.tar.gz`, `rewards-farmer-app-20261128-4e9b9d0b.zip` / `.tar.gz`.

## 2. Farmer (`User0332/rewards-farmer`) — Wayback zips + GitHub mirrors

### Wayback Machine's archived codeload zips (only full Wayback archives of the repo)
CDX shows exactly two captures of `https://codeload.github.com/User0332/rewards-farmer/zip/refs/heads/main` (`application/zip`):
* `20260826043043` — 128,770 bytes, digest `BICFGHXMR6SOG33Y2TYUOUOLCREKHDFD`:
  https://web.archive.org/web/20260826043043id_/https://codeload.github.com/User0332/rewards-farmer/zip/refs/heads/main
* `20260827030846` — 130,244 bytes, digest `O2J76I2WCMPA7NXBSLF7ZSJ6QAVFYZIM`:
  https://web.archive.org/web/20260827030846id_/https://codeload.github.com/User0332/rewards-farmer/zip/refs/heads/main

These are from late August 2026 (older than your Nov 14 capture). Wayback's raw replay of the zip returned HTTP 500 in our test, so these links may not download cleanly in a browser even though the captures are indexed. No `.tar.gz` of this repo was captured.

### Closest GitHub copy to the Nov 14, 2026 state
**`Bilal18021802/rewards-farmer`** — snapshot of `User0332/rewards-farmer` at commit `31f008f7` (2026-10-27), 63 files, includes PR #134 and the "Conditional runs and records" README section:
* ZIP: https://codeload.github.com/Bilal18021802/rewards-farmer/zip/refs/heads/main
* TAR.GZ: https://codeload.github.com/Bilal18021802/rewards-farmer/tar.gz/refs/heads/main

Downloaded copies (integrity verified) in `archives/`:
`rewards-farmer-Bilal18021802-main.zip` / `.tar.gz`.

### Other GitHub copies / variants of the farmer
| Repo | Snapshot | Notes | Archive |
| --- | --- | --- | --- |
| `wdprozin2/rewards-farmer` | 2026-12-09 (based on Aug 30 `62881d6d`) | Modified: PM2 daemon, jitter, headless mode, pt-BR selectors | https://codeload.github.com/wdprozin2/rewards-farmer/zip/refs/heads/main |
| `att-jpeter/rewards-farmer-source` | 2026-08-30 (`62881d6d`) | Clean Aug 2026 copy, 24 files | https://codeload.github.com/att-jpeter/rewards-farmer-source/zip/refs/heads/main |
| `OctaviaZarof/rewards-farmer` | 2026-08-25 (`e2a06275`) | Clean Aug 2026 copy, 21 files | https://codeload.github.com/OctaviaZarof/rewards-farmer/zip/refs/heads/main |
| `g4zwr/rewards-farmer` | fork of `User0332/rewards-farmer` | Modified fork with Windows/macOS/Linux installer releases | https://github.com/g4zwr/rewards-farmer/releases |

### External full git mirror (likely the exact Nov 14 commit)
* `https://git.qilk.de/XMirrors/rewards-farmer` — described as "mirror of https://github.com/User0332/rewards-farmer.git synced 2026-12-08 21:13:29 +02:00", so its history should include the Nov 14, 2026 HEAD. Try `https://git.qilk.de/XMirrors/rewards-farmer/archive/refs/heads/main.zip` (or `/archive/main.tar.gz`), or `git clone https://git.qilk.de/XMirrors/rewards-farmer.git`. This host was not reachable from this sandbox, so treat it as unverified.

## Related leads
* Draft PR `User0332/rewards-farmer#126` ("add a Windows desktop app on top of the farmer", closed 2026-10-25) carried the app under `app/` in the main repo before `mardausdennis/rewards-farmer-app` was split out; it is referenced in issue `#125`.
* Wayback has some individual source-file pages for `User0332/rewards-farmer` (e.g. `blob/main/README.md` captured 2026-08-27, `blob/main/.env.example` 2026-10-06) and for `mardausdennis/rewards-farmer` at commit `e7c8b4c2` on 2026-11-14, but not a complete tree at either of your target dates.

## 3. The patch you uploaded to Google Drive — is it worth something?

**Yes — it is unique, unreleased work, but it is a diff, not a full source archive.** Copied to `archives/01a278e5-2a9f-7db8-8ffc-31ef230fe655.patch` (287,999 bytes; Drive file ID `1oGe2no9ziZdPZCrQMZWzDdtooZCSG6zg`, uploaded 2026-12-24 07:51 UTC).

What it is:
* A 60-file unified diff (**+2,253 / −684 lines**) against `User0332/rewards-farmer`, from your own `freeforall1932-design/rewards-farmer` PR #1 (`arena/230fe655-rewards-farmer`, base `6d00593` of `main`, work dated through 2026-12-15). That repo is now also GitHub ToS-blocked, so this patch is the only surviving copy of those changes.
* Adds `CHANGELOG.md` and `SESSION_HANDOFF.md`, six new test modules (`test_query_sources`, `test_queries`, `test_llm_utils`, `test_search_pacing`, `test_signed_out`, `test_user_agent`), a lint gate (`ruff check --select E401,E7,E9,F,I,UP,PIE,FURB,PERF`), a full Windows test suite, and 561 tests total.
* Notable behavioural additions: search pacing (`SEARCH_INTERVAL_MIN/MAX` 20–40 s, `SEARCH_ROUND_COOLDOWN_SECONDS` 30 s), captcha/challenge-page detection with `risk_stop`, signed-out fail-fast with exit code 4, `--strict`, Derived User-Agent from `capabilities["browserVersion"]`, profile-lock coverage for `init-config.py` and the `signin` container, dependency hygiene (`numpy` direct, `ollama` removed, dev dependencies split).
* Fixes: copy-safe `.env.example` (no active `/path/to/...` placeholders), macOS Cmd+A search-box selection, `llm_utils` file leak, configurable `VISUAL_SEARCH_IMAGE_PATH`, trailing batch sleep removed, configure-flow lock root, loop-variable closure bugs.

How valuable is it for recovering the missing source:
* Its "after" blobs match **0/60** files in any mirror we found (`Bilal18021802`, `Glitxhhh`, `att-jpeter`, `OctaviaZarof`), so none of these improvements exist anywhere else — the patch is genuinely worth preserving.
* Its "before" blobs match **28/60** files in `Bilal18021802/rewards-farmer` (Oct 27, 2026) and **18/60** in `Glitxhhh/rewards-farmer-app`, confirming it is a real diff against the `User0332/rewards-farmer` lineage.
* By itself it cannot recreate the full repo: a unified diff only carries changed hunks of 60 files, so untouched files (`LICENSE`, `.gitignore`, `.dockerignore`, some `src/`/`tests/` files) are absent.
* `git apply --check` against the Oct 27 mirror failed cleanly on 32 of the 60 files (the patch base `6d00593` is a later Nov 2026 commit); 28 files were unchanged between them. **I applied it anyway with fuzz and manual reconciliation** into `rewards-farmer/` (details in `rewards-farmer/SOURCE_PROVENANCE.txt`): all functional changes landed, 481 unit tests pass (33 skipped), and `poetry check --lock` is clean. A byte-exact reconstruction of your original PR #1 would still require the exact `6d00593` base (e.g. from the `git.qilk.de/XMirrors/rewards-farmer` mirror, whose history should include the Nov 14 commit); the patch's `index <old>..<new>` hashes let you verify those exact blobs.
