# An unmatched OCR bracket collapsed a label into one item

**Reported:** December 10, 2026 · **Spec:** `docs/specs/capture/process.md`

## Report
A label photo produced one unknown row containing nutrition facts, ingredients,
and bottler details. An earlier OCR result from the same pictured product had
produced eight ingredient rows. The symptom was noticed after display sorting
changed, but that helper preserves both the input count and objects.

## Expected vs actual
Ingredient tokens should be individually matchable. The existing contract
preserved separators inside nested descriptions, but did not cover unbalanced
brackets. Nutrition facts and packaging details should be retained as unresolved
label entries instead of being rejected for lacking an ingredient heading.

## Root cause
Tokenizer depth increased on every opening delimiter, even one with no closing
partner. A stray `[` in the OCR result kept depth positive, suppressing the
remaining comma separators. When the ingredient heading was missing, the
parser accepted all packaging text as the list. A Re-scan control actually got
a 409 for a parsed capture and merely reloaded its saved result.

## The fix
Only paired delimiters suppress separators. Ingredient headings and recognized
packaging markers create token boundaries without dropping label sections.
Nutrition text is accepted without a heading; absent OCR text is never invented.
The UI offers pasted-text recovery for uploaded captures and accurately labels
saved-result refreshes. Existing parsed captures need a new upload to analyze
again, preserving snapshot semantics.

## Why our defenses missed it
Tests covered balanced nested ingredients and clean fixture OCR, not a malformed
bracket embedded in mixed nutrition, ingredient, and packaging text.

## What changed beyond the fix
The processing spec now documents full-label retention. Unit and route tests
cover unbalanced delimiters, nutrition-only and mixed label input, preservation
of packaging content, and unchanged matching and display-priority behavior.
