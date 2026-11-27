---
title: Roadmap
description: What is still open. Phase 11 is not scheduled.
---

Shipped: `pip install pythsol` 0.1.1 is on PyPI, the six examples compile,
the stateful ones run in LiteSVM, and the live landing page scores 86
performance / 100 accessibility / 100 best practices / 100 SEO.

Shipped on the site: Compile builds a `.so` on
`https://pythsol-playground.onrender.com` (free instance; it sleeps after
idle and the next compile wakes it). Deploy to Devnet signs with the
browser wallet. `/v1/compile` on Vercel still refuses, because that runtime
has no clang.

Still ahead:

- A published security audit. Compute-unit benchmarks are measured and
  gated; no external numbers are copied.
- Push-to-deploy: the root Vercel build is verified, but the Vercel account
  still needs its GitHub login connection.
- A paid always-on compile host. The free Render instance is what this
  workspace can run until a card is added at the Render billing page.

Not scheduled: documentation translations, a second IR, and in-browser SBF
compilation. List comprehensions exist only as
`[expr for i in range(<int literal>)]` for `FixedArray` locals.

`verify`, `profile`, `idl-publish`, `cpi`, and the VS Code extension exist in
this tree.
