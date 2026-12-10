# ADR-0014: An OpenAI-compatible model behind a label-cleanup seam

## Status

Proposed

## Context

Label text from OCR or a paste is messy: misread characters (`0il`,
`Butt3r`), missing separators, and non-ingredient copy ("may contain nuts",
net weight). The tokenizer splits on punctuation only, so messy text produces
tokens that never match an alias. A language model can turn that text into a
clean list of ingredient names.

The model must not become a source of truth: the encyclopedia's rule is that
a missing status is an empty list, never a guess. Local development must still
work with no cloud account ([seams](../specs/seams.md)).

The course provides the Classroom AI API: an OpenAI-compatible endpoint, one
key per team, and named models per job (`generate`, `summarize`, `vision`, …),
rate-limited to 2 requests per 10 seconds per team across all models. Options
considered: the Classroom `generate` model; a local model served by Ollama
(`qwen2.5:0.5b` was tried and dropped real ingredients); a free hosted tier
(GitHub Models, Gemini, Groq); or the Classroom `vision` model reading the
photo directly.

## Decision

- **Engine:** the Classroom AI API, model `generate`, called at
  `/chat/completions` with plain `fetch` and `temperature: 0`. No new npm
  dependency. Any OpenAI-compatible endpoint, including a local Ollama, works
  by changing configuration only.
- **Configuration:** `LLM_BASE_URL` turns the seam on; `OPENAI_API_KEY` is sent
  as a bearer token when set; `LLM_MODEL` names the model. Unset
  `LLM_BASE_URL` returns `null` without a network call, so `pnpm dev` and
  tests need no key.
- **Seam:** `packages/services/src/label-cleanup.ts` exposes
  `cleanLabelText(text): Promise<string | null>`. The model replies with one
  comma-separated line of ingredient names; the existing tokenizer splits it.
  The prompt is a fixed system message plus one worked example, both in that
  file.
- **Placement:** synchronous inside `POST /api/captures/:id/process`, before
  the status is claimed, with a 20-second budget. The route injects the
  cleaner into `packages/domain`, so domain does not import services
  ([ADR-0009](0009-domain-web-only.md)).
- **Fallback:** any error, timeout, `429`, empty reply, or reply that
  tokenizes to nothing returns the request to the plain tokenizer. Cleanup
  never fails a request. The model splits and spells; it never matches,
  flags, or judges.
- **No code guard yet:** the prompt forbids adding ingredients, but nothing
  checks the reply against the original text. A later change adds a domain
  check that keeps a cleaned item only if every word is within a small edit
  distance of a word in the original text.

## Consequences

- **Easier**: messy labels match more aliases with no schema change; the
  tokenizer path is unchanged and still the fallback; switching provider is
  three env values.
- **Harder**: label text leaves our servers for the Classroom API, so only
  label text is sent, never user data; the team-wide rate limit means bursts
  of processing fall back to the tokenizer, and tests must stub the model;
  model output can change without notice, so the prompt is checked against a
  fixed set of labels when it changes.
- **Accepted tradeoff**: bracketed sub-ingredients
  (`Fragrance (Parfum, Limonene)`) come back as separate items, so each can
  match, at the cost of losing that Parfum is part of the fragrance. Until
  the guard lands, a model that invents an ingredient would show it as an
  item, most likely `unknown`; `raw_text` always keeps what OCR read, so an
  invented item can be spotted. The `vision` model was rejected for now because OCR
  already has its own seam, and a model reading pixels cannot be checked
  against source text.

## See also

- `docs/specs/capture/process.md` — the processing behavior this serves.
- `docs/specs/seams.md` — the seam pattern; this ADR is one instance.
