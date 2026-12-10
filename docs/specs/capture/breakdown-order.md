---
type: feature
---
# Ingredient breakdown prioritizes the user's preferences

## Why
The user sees ingredients relevant to their enabled preferences before other tagged ingredients, encyclopedia matches, and unresolved label tokens.

## Where it lives
- `apps/web/components/ingredient-order.ts`: pure frontend ordering helper.
- `apps/web/components/analyze-panel.tsx`: existing breakdown table.
- `tests/unit/ingredient-order.test.ts`: priority, stability, and immutability checks.

## Behavior
The breakdown table displays each item once, in the first applicable group:
1. Its linked ingredient has at least one flag with enabledByUser true.
2. Its linked ingredient has flags, but none enabled by the user.
3. It has a linked encyclopedia ingredient with no flags, including entries without a profile.
4. Everything else, including unknown or ambiguous tokens without a resolved ingredient.

Within a group, sortOrder ascending preserves the original label order. Equal sortOrder values retain their input order. The helper returns a new array without changing input rows or nested objects. The table columns, badges, highlighting, explanations, and separate preference-alert section stay unchanged. The # column still shows sortOrder + 1, the original label position, rather than a new display rank. No ingredients are filtered or duplicated.

## Examples
| State | Display priority |
|---|---|
| Ingredient has one enabled flag and several disabled flags | First group, once. |
| Ingredient has only disabled flags | Second group. |
| Linked ingredient with empty flags and no profile | Third group. |
| Unknown or ambiguous item with ingredient null | Fourth group, retaining its raw token. |
| Two items in the same group | Original label order. |

## Verify
Run `pnpm exec vitest run tests/unit/ingredient-order.test.ts tests/integration/capture-read.test.ts`, `pnpm test`, `pnpm typecheck`, and `pnpm build`. On Analyze, inspect a capture containing enabled flags, other flags, an untagged match, and unknown tokens: verify priority order, original label numbers, and unchanged table structure.

## Constraints & decisions
This is presentation-only. Capture-read API item ordering remains sortOrder ascending as defined in [read](read.md). No database schema, migration, query, API, stored capture, or processing behavior changes. Priority uses existing enabledByUser values; it does not infer medical risk or category applicability. Missing profiles do not change whether an ingredient is in the encyclopedia.

## Out of scope
New flags, preference editing behavior, API sorting, database updates, alert redesign, and new table controls.
