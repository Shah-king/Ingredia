---
type: feature
---
# Google sign-in feels like part of Ingredia

## Why
People move from the educational landing into a focused, recognizable authentication experience without a change to how identity works.

## Where it lives
- `apps/web/app/login/page.tsx`: session check, Google server action, static page composition, and error handling.
- `apps/web/components/auth/`: a pending-state Google button and static product illustration.
- Global CSS and the existing Brand component: scoped login styles and an optional light logo variant.

## Behavior
Signed-in visitors redirect to `/` before rendering. Signed-out visitors see a forest-green brand panel and ivory sign-in panel in equal columns above 900px. The layout has a minimum viewport height, not a fixed height, and permits scrolling on short screens and at increased text zoom. At 900px and below the large storytelling panel is hidden, compact branding is shown, and authentication comes before benefits.

The illustration and Ascorbic Acid to Vitamin C card are static, with an explicit illustrative-example label. There are no interactive reveals, universal safety ratings, or invented product claims. Back to home and the logo link to `/`.

The form retains `signIn("google")`, without overriding redirect destinations. A small client submit button uses `useFormStatus()` to display Connecting to Google, disable submission while pending, and announce progress. When a request settles without navigating, the button returns to its normal state. Existing session, callback, middleware, and account-linking rules are unchanged; see [auth](../auth.md).

A nonempty error query string or nonempty error array displays `Sign-in failed. Please try again.` in an alert above the form. Raw error query values are never displayed. Empty and absent error values show no alert. The button's normal visible label is Continue with Google.

## Examples
| State | Behavior |
|---|---|
| No session | Welcome copy, Google form, supported benefits, and home navigation. |
| Active session | Redirect to `/`. |
| Error query | Generic accessible failure alert and retryable Google button. |
| Pending submission | Disabled button, Connecting to Google announcement. |
| Narrow screen | Branding illustration hidden; sign-in remains the primary content. |

## Verify
Run Google sign-in and login presentation tests, then the available service/integration suites, typecheck, and build. Existing blob tests require Azurite. Review 375px, 768px, 1440px, short desktop heights, keyboard order, and 200% zoom. A real Google callback drill requires registered maintainer credentials; mock-based auth integration tests do not.

## Constraints & decisions
System fonts and existing color tokens keep the page consistent with the landing. Inline SVG introduces no image downloads or dependencies. The Google mark keeps its standard colors. The brand light variant is opt-in. Labels, visible focus, contrast, and at least 44px controls preserve access. No animation is needed. No privacy or terms links are shown because those pages do not exist.

## Out of scope
New providers, passwords, authentication backend changes, OAuth redirect customization, analytics, interactive education, and deployment.
