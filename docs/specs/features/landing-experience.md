---
type: feature
---
# Ingredia explains its value before asking for sign-in

## Why
People explore ingredient explanations before signing in, then reach the existing label capture workflow from a recognizable consumer workspace.

## Where it lives
- `apps/web/components/landing/`: public sections and typed educational examples.
- `apps/web/components/workspace-shell.tsx` and `recent-captures.tsx`: shared signed-in navigation and capture history.
- `apps/web/app/page.tsx`, Capture, Analyze, and Preferences pages: session checks and composition.

## Behavior
Signed-out `/` renders a public landing without private data requests. Sign-in, scan, and get-started controls submit a server action that activates Google OAuth directly without an intermediary `/login` page, and `/?error=...` renders `Sign-in failed` on `/`. The Google flow returns to `/`; signed-in scan links use `/capture`. Section navigation has real anchors. There is no encyclopedia browsing link.

An interactive example has Food, Skincare, Household, and Cosmetics categories. Ingredient selection reveals a common name, purpose, explanation, and contextual consideration. An optional simulated scan is user-triggered and finishes within one second. Example data is frontend-only and visibly labeled illustrative, never stored as captures. A second discovery interaction reveals common names and cycles through three examples. No universal safety ratings or invented evidence are shown.

Signed-in `/` displays a scan action and at most six recent captures from the existing list API in its returned order. Capture links use `/analyze?captureId=<encoded id>`. Loading, empty, error, unauthorized, and refresh states are independent of the rest of the page. Unmount cancels pending requests. No automatic retries occur.

Home, Capture, Analyze, and Preferences share navigation with active states, a mobile disclosure, and profile controls. Sign-out and unlink retain their existing semantics. Signed-out visitors never see sign-out controls. The identity stub, health navigation, and starter content are absent. Existing content panels and API contracts are retained.

## Examples
| Input/state | Observable behavior |
|---|---|
| Signed-out visitor | Hero, examples, educational sections, and direct Google sign-in controls; no capture fetch. |
| Select Glycerin | Its explanation is displayed without a network request. |
| Select Household category tile | Demo switches to Household and receives focus. |
| Eight owned captures | Recent list shows the first six, in API order. |
| Capture list fails | Retry message; the scan action remains usable. |
| Capture API returns 401 | A sign-in link is shown. |

## Verify
Run landing component tests and the existing home/auth integration tests, then `pnpm test`, `pnpm test:integration`, `pnpm typecheck`, and `pnpm build`. Existing blob integration tests need Azurite. Browser checks cover 375, 768, and 1440px widths, keyboard disclosure/selection/reveal, reduced motion, and signed-in routes. Google OAuth requires maintainer credentials and a registered callback.

## Constraints & decisions
Keep the Next.js/React/Tailwind stack. CSS tokens, system fonts, inline SVG, and short transitions require no new dependencies. Reduced motion removes scanning and movement. Semantic native controls, visible focus, non-color state labels, and 44px touch targets support accessibility. Educational copy explains ingredient functions without personal advice or medical claims. No analytics infrastructure is introduced. Illustrations have fixed aspect ratios to avoid layout shift.

## Out of scope
Schema/backend changes, new OCR behavior, encyclopedia search, favorites pages, production deployment, and OAuth redirect changes. Examples are not a production catalog or actual scan results.
