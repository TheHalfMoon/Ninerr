# Third-Party Notices

Ninerr uses or interoperates with third-party software under its respective licenses. This file records direct runtime integrations introduced into the repository; transitive package notices remain governed by their own distributions.

## Parse5

- npm runtime: `parse5@8.0.1`
- Copyright: 2013-2019 Ivan Nikulin
- License: MIT
- Upstream project: https://github.com/inikulin/parse5
- Transitive runtime: `entities@8.0.0` (Copyright Felix Bohm, BSD-2-Clause)

Ninerr's `@ninerr/import-stack` package uses the published local Parse5 HTML parser as a bounded parser only. Ninerr owns sanitization, authority limits, deterministic identifiers, source provenance, proposal validation, and history commit boundaries. The MIT and BSD-2-Clause license texts are included by the upstream npm distributions. Any Ninerr release that redistributes Parse5 or entities source or object code must preserve the applicable licenses and attribution notices.

## Babel parser

- npm runtime: `@babel/parser@8.0.6`
- Copyright: 2012-2014 various contributors (the AUTHORS file of the Babel repository)
- License: MIT
- Upstream project: https://github.com/babel/babel
- Transitive runtime: `@babel/types@8.0.6`, `@babel/helper-string-parser@8.0.6` and `@babel/helper-validator-identifier@8.0.6` (Copyright 2014-present Sebastian McKenzie and other contributors, MIT)

Ninerr's `@ninerr/code-ir` package uses the published Babel parser to read the syntax of JSX and TSX files, as a bounded parser only. Ninerr owns the supported subset, the values it reads, source ranges, component bindings, patches and write-back. The MIT license texts are included by the upstream npm distributions. Any Ninerr release that redistributes these packages must preserve their licenses and attribution notices.

## Koffi

- npm runtime: `koffi@3.3.2`
- Copyright: 2026 Niels Martignène
- License: MIT
- Upstream project: https://github.com/Koromix/koffi
- Prebuilt native modules, one per platform, installed only on the matching one: `@koromix/koffi-win32-x64@3.3.2`, `@koromix/koffi-win32-arm64@3.3.2`, `@koromix/koffi-win32-ia32@3.3.2`, `@koromix/koffi-darwin-arm64@3.3.2`, `@koromix/koffi-darwin-x64@3.3.2`, `@koromix/koffi-linux-x64@3.3.2`, `@koromix/koffi-linux-arm64@3.3.2`, `@koromix/koffi-linux-arm@3.3.2`, `@koromix/koffi-linux-ia32@3.3.2`, `@koromix/koffi-linux-loong64@3.3.2`, `@koromix/koffi-linux-ppc64@3.3.2`, `@koromix/koffi-linux-riscv64@3.3.2`, `@koromix/koffi-freebsd-x64@3.3.2`, `@koromix/koffi-freebsd-arm64@3.3.2`, `@koromix/koffi-freebsd-ia32@3.3.2`, `@koromix/koffi-openbsd-x64@3.3.2`, `@koromix/koffi-openbsd-arm64@3.3.2`, `@koromix/koffi-openbsd-ia32@3.3.2`, `@koromix/koffi-android-x64@3.3.2` and `@koromix/koffi-android-arm64@3.3.2` (same copyright, MIT)

- Compiled into Koffi's native modules, with their license texts in Koffi's `vendor/` folder: node-addon-api (Copyright 2017 Node.js API collaborators, MIT) and node-api-headers (Copyright 2021 Node.js, MIT)

Ninerr's `@ninerr/studio-host` package uses Koffi on Windows only, as its native boundary to the Windows security API (#268): to read the owner and access list of the files it trusts, and to create those files with a private access list. It calls a fixed set of functions in `advapi32.dll` and `kernel32.dll`, listed in `packages/studio-host/src/windows-security.ts`, and nothing else; on other systems it is never loaded. Ninerr starts no child process for this. The MIT license text is included by the upstream npm distribution. Any Ninerr release that redistributes Koffi must preserve its license and attribution notice.

## Impeccable

- Project: `pbakaus/impeccable`
- Source revision studied and pinned by Ninerr: `e103efe779e2dd01274dabae83531fef00bf2563`
- npm runtime: `impeccable@4.1.0`
- Platform engine binaries (optional dependencies; npm installs the one for the host): `@impeccable/cli-darwin-arm64@0.1.5`, `@impeccable/cli-darwin-x64@0.1.5`, `@impeccable/cli-linux-arm64@0.1.5`, `@impeccable/cli-linux-x64@0.1.5`, `@impeccable/cli-windows-x64@0.1.5`. Each declares `SEE LICENSE IN LICENSE`; the shipped LICENSE is the Apache License 2.0 text, byte-identical to `impeccable@4.1.0`'s (recorded in `scripts/license-policy.json`).
- source snapshot engine version: `0.1.11`
- published runtime detector engine version: `0.1.5`
- Copyright: 2025 Paul Bakaus
- License: Apache License 2.0
- Upstream project: https://github.com/pbakaus/impeccable

Ninerr's `@ninerr/design-assurance` package invokes the published local Impeccable detector and normalizes its findings. Ninerr-specific rule packs and policy logic are project-owned code and are not represented as original Impeccable source.

The Apache License 2.0 text is included by the upstream npm distribution. Any Ninerr release that redistributes Impeccable source or object code must preserve the applicable license and attribution notices.

Impeccable's upstream `NOTICE.md` at the pinned revision is reproduced verbatim below. The reference files it describes are not part of the npm package Ninerr installs, which ships only `cli/bin/` and `LICENSE`.

> # Third-Party Notices
>
> This project includes content derived from third-party work, used under the terms of its original license.
>
> ## Platform Design Skills
>
> The `skill/reference/ios.md` and `skill/reference/android.md` platform reference files are distilled from ehmo's `platform-design-skills` (Apple Human Interface Guidelines and Material Design 3 rules), rewritten in Impeccable's voice.
>
> **Original work:** https://github.com/ehmo/platform-design-skills
> **Original license:** MIT
> **Author:** ehmo

## Electron

- Project: `electron/electron`
- Runtime: Electron `44.7.0`, the official release archives for linux-x64, darwin-arm64 and win32-x64, pinned by SHA-256 in `scripts/desktop/electron.mjs` and fetched by `scripts/fetch-electron.mjs` (not the `electron` npm package)
- Copyright: Electron contributors; 2013-2020 GitHub Inc.
- License: MIT
- Bundled: Chromium, Node.js and their components, under the licenses listed in the runtime's `LICENSES.chromium.html`
- Upstream project: https://github.com/electron/electron

Ninerr's desktop app (`@ninerr/desktop`) runs on the Electron runtime. Ninerr's own code is the shell around it, which is project-owned. Ninerr's desktop packages (`scripts/package-desktop.mjs`) carry Electron's `LICENSE` and `LICENSES.chromium.html` unchanged. Packaging refuses a runtime whose notice names a component under a non-permissive license that Ninerr has not reviewed (`scripts/desktop/chromium-licenses.mjs`). The MIT text is also kept at `docs/provenance/ELECTRON_LICENSE.txt` for the release bundle.

## Playwright (development only)

- npm package: `playwright-core@1.56.1`, a devDependency with no dependencies of its own
- Copyright: Microsoft Corporation (see its `NOTICE`)
- License: Apache License 2.0
- Upstream project: https://github.com/microsoft/playwright

Ninerr's test suite uses `playwright-core` to drive a locally installed Chromium for renderer and editor end-to-end tests. It is not part of the product. Its `LICENSE` and `NOTICE` are carried in the release bundle's license texts.

## Unreal Agent

- Project: `unreallabsai/unreal-agent`
- Source revision studied and pinned by Ninerr: `1b9f778453f411c029b39b85102aaefb95e7e48d`
- License: MIT
- Copyright: Copyright (c) 2026 Unreal Labs (upstream LICENSE at the pinned revision)
- Upstream project: https://github.com/unreallabsai/unreal-agent

Ninerr's `@ninerr/agent-runtime` is a TypeScript semantic port of bounded durability concepts observed at the pinned revision: append-only session history, caller-supplied idempotency identities, replay/resume, immutable-parent forks, versioned operation envelopes, validated operation transitions, atomic tool-call/operation registration, synchronous tool translation, and recovery semantics.

Ninerr does not vendor the Unreal Agent Go harness, provider clients, remote runner, process primitives, branding, or telemetry. Ninerr-specific authority fields and document-transaction binding are project-owned extensions. Any future direct redistribution of upstream Unreal Agent source must preserve the MIT license and copyright notice. The upstream license at the pinned revision:

> MIT License
>
> Copyright (c) 2026 Unreal Labs
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## UI-TARS Desktop / Tarko

- Project: `bytedance/UI-TARS-desktop`
- Source revision studied and pinned by Ninerr: `2ff41a9e515828c5bd5b276e493d73aa0bdf4a3a`
- License at the pinned revision: Apache License 2.0
- Copyright notices in studied source: 2025 Bytedance, Inc. and its affiliates
- Upstream project: https://github.com/bytedance/UI-TARS-desktop

Ninerr's `@ninerr/agent-events` package is a bounded adaptation of event-stream concepts studied from the pinned Tarko surfaces. The adapted concepts include typed event categories, streaming assistant/tool-call deltas, environment-input events, plan events, event subscribers, handler registries, and handler-failure isolation.

Ninerr does not vendor the UI-TARS model runtime, desktop application, remote operator, browser-automation stack, provider bindings, branding, or telemetry. Ninerr-specific sequence validation, caller-owned identity/timestamp rules, operation/transaction correlation, bounded reference-only environment inputs, deterministic replay, and closed-world validation are project-owned extensions. Any future direct redistribution of upstream UI-TARS source or object code must preserve the applicable Apache-2.0 license and notices.

## Firstmate

- Project: `kunchenguid/firstmate`
- Source revision studied and pinned by Ninerr: `1f3e769616fdf9f31f85f4c3e6a9f71606634238`
- License: MIT
- Copyright: Copyright (c) 2026 Kun Chen
- Upstream project: https://github.com/kunchenguid/firstmate

Ninerr's `@ninerr/agent-supervisor` package ports and adapts bounded supervision semantics. The full MIT notice is kept in `packages/agent-supervisor/NOTICE.md`, which also ships in the release bundle.

## Website-downloader

- Project: `AhmadIbrahiim/Website-downloader`
- Source revision studied and pinned by Ninerr: `130ad63d7163c19df64322556ca9c260eef353be`
- License: MIT

`@ninerr/import-stack`'s bounded static mirror fallback adapts lifecycle ideas from this project, reimplemented on `node:http`. No donor files are included.

## Studied, not incorporated

These independently licensed projects were studied only. No code from them is in Ninerr, and none may be copied unless its license is established and met.

- `vcashwin/paper-snapshot` at `12920e03e5bd6758a5e5d20db92b68e0410b0fb0`, MIT.
- Public Paper repositories, none incorporated:
  - `paper-design/shaders` (Apache-2.0);
  - `paper-design/paper-mono` (OFL-1.1);
  - `paper-design/opentype.js` (MIT);
  - `paper-design/liquid-logo` (PolyForm Shield 1.0.0, not open source; nothing from it may be copied at all);
  - `paper-design/agent-plugins`, `paper-design/google-fonts-scripts` and `paper-design/webmcp-agent-example` (no license observed).

## Component sources named in the editor

The editor's component-source catalog (`packages/component-sources/src/catalog.mjs`) names these projects so a person can find them. None of their files are in this repository or in a release. An item a person imports goes into their own project under the item's license, which `docs/UI_COMPONENT_SOURCES.md` records for each source.

- `mui/base-ui` (MIT, Copyright (c) 2019 Material-UI SAS)
- `radix-ui/primitives` (MIT, Copyright (c) 2022 WorkOS)
- `emilkowalski/sonner` and `emilkowalski/vaul` (MIT, Copyright (c) 2023 Emil Kowalski)
- `dip/cmdk` (MIT, Copyright (c) 2022 Paco Coursey)
- `barvian/number-flow` (MIT, Copyright (c) 2024 Maxwell Barvian)
- `magicuidesign/magicui` (MIT, Copyright (c) Magic UI)
- `Codewithswappy/RareUI` (MIT, Copyright (c) 2025 Swapnil Kalambe (RareUI))
- `swamimalode07/rare-ui` (MIT with the Commons Clause v1.0 and an attribution condition, Copyright (c) 2026 Swami Malode): use is allowed “so long as you do not sell, sublicense, or redistribute the components themselves”, and a project that ships one shows a visible link to https://rareui.com.
- Beautiful UI (Turbo), www.beautifului.dev (MIT, Copyright (c) 2026 Shane Levine), and Beautiful UI (Notchset), beautiful-ui.dev (free items MIT; Pro items under a commercial license).

shadcn/ui is listed under the projects Ninerr was dogfooded on.

### Meta Astryx component records

`packages/component-sources/src/catalog-records.mjs` holds records of the components of `meta/astryx` (MIT, Copyright (c) 2026 Meta Platforms, Inc.) at commit `2309691dba9533635259113316a2cb14ec832933`: their names, prop types, descriptions, usage guidance and accessibility criteria, generated from its component documentation. Its license is kept at `docs/provenance/ASTRYX_LICENSE.txt` (and distributed with `@thehalfmoon/ninerr` under `THIRD_PARTY_LICENSES/META_MIT.txt`). No Astryx component source is included; the records carry up to three of each component's documented usage examples. The test fixtures `tests/fixtures/astryx/astryx-tokens.css` and `tests/fixtures/astryx/theme-neutral.css` hold Astryx's `:root` token rules and its neutral theme verbatim, with the same MIT notice, and `tests/fixtures/astryx/login-card.html` is its login-card template as its own static renderer wrote it, with the template's source embedded and a Heroicons icon (`tailwindlabs/heroicons`, MIT, Copyright (c) Tailwind Labs, Inc.) (`tests/fixtures/astryx/NOTICE.md`); they are not part of a release.

## Optional runtime components

Ninerr can invoke these when the user has installed them. Ninerr does not ship them.

- `docling-project/docling` (MIT, models under their own licenses): `@ninerr/import-stack` local document adapter.
- `playwright` (Apache-2.0): `@ninerr/import-stack` dynamic capture.
- System Chrome, Chromium, Edge or Brave (`system-browsers`): `@ninerr/design-assurance` browser scans.

## Development tooling

These are used to build and review Ninerr, and are not part of the product.

- `okooo5km/jev` (Apache-2.0, Copyright 2026 okooo5km): vendored in `.claude/skills/jev` with its `LICENSE.txt` and `NOTICE`.
- `phthomas/pstack` at `faa4e9f` (MIT, Copyright (c) 2026 Philip (@phthomas)): vendored skills in `.claude/skills/ps-*`, with the license in `.claude/skills/PSTACK-LICENSE`.
- `@alibaba-group/open-code-review` (Apache-2.0) and GitHub Actions (`github-actions`, MIT) run in CI only and are not vendored.

## Projects Ninerr was dogfooded on

P08-G11 exercised Ninerr on local copies of these public projects, each at a pinned commit (`scripts/dogfood/projects.json`). None of their files are in this repository or in a release. The local copies keep their license files.

- `timlrx/tailwind-nextjs-starter-blog` at `b45bef6` (MIT)
- `vercel/commerce` at `3761e52` (MIT)
- `shadcn-ui/ui` at `c2a6784` (MIT)
- `StartBootstrap/startbootstrap-sb-admin-2` at `f030988` (MIT)
- `excalidraw/excalidraw` at `4c00f31` (MIT)
- `shadcn-ui/taxonomy` at `298a885` (MIT)
- `alan2207/bulletproof-react` at `9506629` (MIT)

Ninerr itself is licensed under Apache-2.0 (`LICENSE`). Founder-authorized projects that Ninerr studied without copying anything are recorded in the register and the packages' provenance, not here (`docs/provenance/FOUNDER_AUTHORIZATION_2026-10-08.md`). The complete audited register, with evidence for each entry, is `docs/provenance/LICENSE_REGISTER.json`.
