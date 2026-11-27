# Project status

This is the hostable surface. A checked box is in the tree and covered by a test or a local build. An empty box is not done.

The next agent should read **`docs/HANDOFF.md`** (goal, built, left, traps).
A short pointer is `AGENTS.md` at the repo root.

## Blocked on the user

1. **Paid always-on compile** — the free Render service is live at
   `https://pythsol-playground.onrender.com` (`srv-dc4gg1k9v7es73et58kg`).
   It sleeps after idle. A starter/standard instance needs a card at
   <https://dashboard.render.com/billing>; the API returns 402 without one.
2. **Push-to-deploy** — the root Vercel build is verified. Connect GitHub to
   the Vercel account, then run `vercel git connect --scope
   rehmandakat67-3497`.
3. **Pump.fun** — the X link is live at <https://x.com/pythosol>;
   `#token-ca` shows "Coming soon" until the mint is supplied.
4. **Published audit** — needs an external auditor. Benchmarks and Lighthouse
   are measured and recorded.

## Working now

- [x] Typed Python subset, checked with `pythsol check`
- [x] Native SBF `.so`, IDL, and solders client from `pythsol build`
- [x] PyPI release **0.1.1** — `pip install pythsol` / `pip install "pythsol[test]"` (published 2026-11-04)
- [x] LiteSVM tests for all six examples (counter, ledger, vault, escrow, multisig, poll) and the purse fixture
- [x] Fixed-range list comprehensions (`[x for i in range(4)]` → `FixedArray`)
- [x] `pythsol test`, build cache, wallet, faucet, deploy, port, verify, profile
- [x] Hosted playground: live at `https://www.pythsol.com/playground`. Check and emit are serverless. Compile posts to `https://pythsol-playground.onrender.com`. Deploy to Devnet is in the browser. Vercel `/v1/compile` stays 403.
- [x] Hosted docs: live under `/docs` of the same project (`https://www.pythsol.com/docs`), Starlight `base: /docs`
- [x] `pythsol.com` and `www.pythsol.com` are live (verified 2026-11-02): domain at NameCheap, DNS on Cloudflare, apex A → `216.198.79.1`, `www` CNAME → `4ef91b6d76096047.vercel-dns-017.com`
- [x] `Vec[T, N]`, fixed-width data enums, PDA lamport moves
- [x] Local playground: check, emit, and compile on loopback
- [x] Public playground: `pythsol serve --public` checks and emits, and does not compile until `--allow-compile`
- [x] Hosted deploy configs: `deploy/Dockerfile` (sha256-pinned platform-tools), Fly.io and Render blueprints, guide `docs/guides/hosting.md`
- [x] Playground layout follows the TypeSol split (source, then compiler output) in a light Python and Solana palette. See `docs/comparison-typesol.md`
- [x] Docs site builds with `npm run build` in `web/docs` (static files in `dist/`)
- [x] Windows is a supported developer machine for the compiler and LiteSVM

## Build queue

The order the project is being completed in. Tick only with a command, a
test, or a live URL. Details and blockers live in `docs/HANDOFF.md`.

1. **PyPI release** — shipped **0.1.1** on 2026-11-04:
   <https://pypi.org/project/pythsol/0.1.1/>. Steps:
   `docs/guides/release.md`.
   - [x] `python -m build` produces sdist + wheel, `twine check` passes
   - [x] clean-venv wheel install runs `init`, `check`, `emit-c`, native
     `build`, and `serve` (landing, playground, check endpoint)
   - [x] the installed wheel serves `robots.txt` and `/examples/multisig`;
     all six templates are in the wheel
   - [x] every playground asset is force-included; `tests/test_packaging.py`
   - [x] `twine upload`; fresh venv `pip install pythsol` and
     `pip install "pythsol[test]"`; `pythsol test` passed
2. **Hosted full compile (Render)** — live on the free instance
   `https://pythsol-playground.onrender.com`. The playground posts there.
   A paid plan still needs a billing card (API 402).
3. **Deploy-to-Devnet button** — playground Deploy, browser wallet, Devnet
   RPC, upgradeable loader, IDL sha256 memo. Mainnet is not offered.
4. **Compiler gaps** — `[expr for i in range(<int>)]` now lowers to a
   `FixedArray[T, N]` local (`tests/test_listcomp.py`, including a LiteSVM
   run). PDA-signed `system_transfer` already uses `rt_move_lamports`
   (`tests/test_vec_pda.py`). Unbounded `Vec[T]` stays rejected by design.
   - [x] list comprehensions with a constant `range` length
   - [x] PDA-signed System Transfer
   - [x] unbounded `Vec[T]` diagnosed with the account-layout reason
5. **More examples** — six real programs now: counter, ledger, vault,
   escrow, multisig, poll. Each one compiles
   (`tests/test_examples.py`); the stateful and lamport ones run in LiteSVM
   (`tests/test_examples_litesvm.py`). `multisig` and `poll` are also CLI
   templates, exercised by `tests/test_testing_plugin.py`. Do not add stubs.
6. **Proof, not claims** — measured, not copied; never copy another
   project's numbers.
   - [x] LiteSVM CU benchmarks: `tools/bench_examples.py` writes
     `docs/benchmarks.md`; `tests/test_benchmarks.py` enforces a 20k ceiling.
   - [x] Lighthouse on the live landing page (2026-11-03): performance 86,
     accessibility 100, best practices 100, SEO 100 — `docs/lighthouse.md`.
   - [ ] published security audit (needs an external auditor)
7. **InsForge backend** — linked but empty on purpose: no current feature
   needs it. Do not add tables/functions as a demo. If a share-snippet or
   account feature is approved, use the `insforge-cli` skill, add RLS, and
   test it against the real project.
8. **Deploy automation** — repo-root build is implemented and verified:
   `vercel.json` + `api/index.py` build the Starlight site and serve the
   landing/playground/docs/API from one Python function. `vercel build`
   succeeded locally and a `--prebuilt` preview answered `/`, `/docs`,
   `/robots.txt`, `/healthz`, and `/v1/check` with 200s. Push-to-deploy now
   needs one account-level step: connect GitHub to Vercel
   (`vercel git connect` returns 400 until the Vercel account has a GitHub
   login connection). Until then, use `tools/stage_vercel.py` +
   `vercel deploy target/vercel_stage --prod`.

Not scheduled: in-browser SBF/WASM clang, a second intermediate
representation, translated docs (`i18n` intentionally empty).

## Hosting

Live as of 2026-11-01, last verified 2026-11-03 - **one Vercel project, one domain**:

| Path | What runs there |
|---|---|
| `/` | Landing page (`landing.html`) |
| `/playground` | Editor: check + show C (serverless Python) |
| `/docs`, `/docs/...` | Starlight docs build (`web/docs`, `base: /docs`) |
| `/v1/check`, `/v1/emit` | Browser diagnostics / generated C, IDL, client |
| `/v1/compile` | 403 on Vercel. The playground posts to the Render compile host |
| `/healthz`, `/examples*` | Health, init templates |

- Live on **`https://www.pythsol.com`** (verified 2026-11-03: domain at
  NameCheap, DNS on Cloudflare, `www` CNAME → the Vercel project). The
  Vercel alias `https://pythsol.vercel.app` still resolves. Latest production
  deployment: `dpl_2cVJg4UbyPEmh3tCHx56gmzTUMQw`.
- The single Vercel project is `pythsol` (the older `pythsol-docs` and
  `pythsol-playground` projects were deleted after the merge). Deploy the
  whole site with `tools/stage_vercel.py` then
  `vercel deploy target\vercel_stage --prod --yes --scope
  rehmandakat67-3497 --name pythsol`. The repo-root `vercel.json` build is
  verified; it waits on the Vercel account's GitHub connection for
  push-to-deploy. New deployments need the SSO
  protection toggle only once per project (`Spikes/tools/unprotect-pythsol.ps1`).
- Full-compile container: **Render** free instance
  `https://pythsol-playground.onrender.com` (`srv-dc4gg1k9v7es73et58kg`).
  A paid plan needs a card at <https://dashboard.render.com/billing>.

Deploy notes and traps: `docs/guides/hosting.md`.

Rebuilding:

Static docs: from `web/docs`, run `npm install` and `npm run build`. Serve the `dist/` directory.

Playground on a server: `pythsol serve --public --host 0.0.0.0 --port 8765`. That process parses source. It does not run user code. Compile is off on a public bind unless you also pass `--allow-compile` — clang then runs on compiler-generated C only. `deploy/Dockerfile` packages the server with the sha256-pinned Anza platform-tools; guide: `docs/guides/hosting.md`.
