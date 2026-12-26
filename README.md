# AccessFix AI

A Next.js developer tool for finding native buttons without accessible names. Review a proposed label, decide whether to apply it and compare the browser results across production builds.

![AccessFix AI home page with a 3D code editor](docs/images/home1360.webp)

## Quick start

Use Node.js 22.13+ and npm. Run from the repository root.

```sh
npm install
npx playwright install chromium
npm run dev
```

Open http://127.0.0.1:3000 and choose **Explore Demo**. This is a controlled search-button example. Its browser audit runs axe-core against a temporary DOM element. The code preview is illustrative. No files are read or written, and reloading clears the session.

### Local sample and projects

Start a second terminal at the repository root.

```sh
npm run local
```

Open the private URL printed by the companion. Keep the token private. Use **Scan source**, **Run browser audit**, **Review fix**, then **Approve, write & build**. The sample uses the actual files in apps/demo-nextjs. An approved and verified change persists. Use a clean checkout if you want to repeat the original exercise. The integration test uses a separate disposable copy.

For another trusted Next.js app with installed dependencies, start that app on port 3100 for manual runtime audits. Pass its directory, local origin and routes to the companion.

```sh
npm run local -- "../my-next-app" http://127.0.0.1:3100 / /settings
```

Use a clean branch and stop other builds before approving a fix. The CLI runs the project's installed Next binary with build and start, including its configuration and build-time code. It does not run a custom npm build script. Allow port 3499 for verification. Project selection and routes are fixed at CLI startup. Restart to change them. The local service binds to 127.0.0.1:4317, checks the dashboard origin and requires a random session token. Stop it with Ctrl+C.

**Review** shows the source file, line, confidence and proposed change. Supply a plain-text action when the intent is unclear. Rejection records the decision without writing source. Rescanning refreshes the queue. History is stored per directory in history.sqlite. JSON exports include source snippets, so review them before sharing.

![Mobile review with the original and proposed button](docs/images/review390.webp)

## Architecture

```mermaid
flowchart TD
  A[Next.js interface] --> B[In-browser example]
  A --> C[Local Node companion]
  C --> D[Source scanner and rules]
  C --> E[Playwright and axe-core]
  D --> F[Rule suggestion or optional Gemini]
  F --> G[Developer review]
  G -->|Approve| H[Conflict and syntax checks]
  H --> I[Build and compare runtime findings]
  I -->|Failure| J[Restore original source]
  C --> K[SQLite history]
```

- **apps/web** uses App Router, React, TypeScript, Tailwind utilities, custom CSS, React Three Fiber, Three.js, Framer Motion and Lucide.
- **apps/demo-nextjs** contains the intentionally imperfect toolbar. Run npm run fixture to view it independently.
- **packages/scanner** walks JSX and TSX files with ts-morph compiler nodes. When ts-morph is unavailable it uses the TypeScript compiler API directly. **rules** classifies native buttons. **runtime-audit** checks the rendered button-name rule.
- **ai-engine** sends only selected handler and icon identifiers on request. Copy .env.example to .env at the repository root and configure GEMINI_API_KEY and GEMINI_MODEL before starting the CLI. A key is optional. Inspect all suggested names. Responses cannot specify executable commands.
- **patch-engine** validates the selected label, compares source snapshots and checks syntax. **verification** compares baseline and patched builds. The sample serves production assets directly to Chromium via Playwright routing. External projects use a fresh Next production server. A new failing selector or no reduction triggers restoration. External edits during verification stop automatic restoration to avoid overwriting them.

## Tests and expected findings

```sh
npm run check
npm run lint
npm test
npm run test:vitest
npm run integration
npm run build
npm run test:ui
npm run test:external
```

The two unit runners share the same cases. Integration builds a temporary fixture twice. UI tests load the static export in Chromium, exercise approval and rejection, and check the landing, issue and review views with axe at 1360 and 390 pixels.

| Fixture line | Case | Expected source classification | Initial browser result |
| --- | --- | --- | --- |
| 10 | SearchIcon and handleSearch | Review with Search suggestion | Fails |
| 11 | Empty native button | Confirmed | Fails |
| 12 | Explicit Close label | No finding | Passes |
| 13 | Visible Save text | No finding | Passes |
| 14 | Clipped Menu text and menu glyph | No finding | Passes |
| 15 | Dynamic state | Review | Passes |
| 16 | Blank aria-label | Confirmed | Fails |
| 17 | Existing aria-labelledby target | No finding | Passes |

The 12 hand-labelled snippets produced 3 true positives, 0 false positives and 0 missed confirmed cases on the compiler fallback. Precision and recall were both 1.0 for this small test set. Review cases are a separate class. The sample build went from 3 browser failures to 2 after approving Search. These numbers do not predict performance on other applications.

### Integration checks

Run npm run test:external after the web build with ports 3000, 4317 and 3499 free. This starts the production dashboard export on loopback, opens Chromium, connects to the authenticated CLI, edits a label in a disposable two-route app, verifies both builds and checks SQLite history. Test files remain under the ignored work directory. No personal project is modified.

The scanner logs its active backend. Set ACCESSFIX_REQUIRE_MORPH=1 to make a missing ts-morph dependency fail the test. The isolated scanner workflow requires this backend and installs only scanner dependencies.

The default Gemini tests simulate the provider to check redaction, invalid replies and missing credentials. To run a real, potentially billable request, supply GEMINI_API_KEY and a supported GEMINI_MODEL in the ignored root .env, then run npm run test:gemini. It sends only two synthetic identifiers, handleDownload and DownloadIcon. No live provider result is inferred from the simulated tests.

## Deployment and limits

Import the repository root on Vercel with the Other preset. vercel.json builds the static web export in apps/web/out. Never publish the CLI, local history or environment files. The public demo needs no credentials. It cannot open local directories.

- Only native button naming is covered. Runtime selectors and source locations are separate evidence. Dynamic states, CSS visibility, cross-component identifiers, localization and custom widgets need manual review. A passing check does not establish WCAG compliance.
- The scanner walks .tsx and .jsx files. Only simple accessible-name edits and the known SearchIcon decoration are supported. A reduction in failures cannot establish semantic correctness. Review the action yourself.
- Use stable routes without authentication or side effects. Selector changes can cause conservative rollbacks. Closing the process mid-write or a build modifying unrelated files is outside automatic restoration. Keep a version-control backup.
- The local checks used the TypeScript fallback and Node runner. A real two-route scratch Next.js app passed the browser-to-CLI approval test, reducing one runtime finding to zero. Vitest and a fresh full registry installation were unavailable offline.

## Roadmap

Extend label checks to form fields, links and image alternatives, then add contrast, document structure and keyboard checks. Improve runtime-to-source mapping and authenticated state coverage before broadening automated edits.

MIT licensed. See LICENSE.


