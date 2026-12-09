// The label-cleanup seam. Asks an OpenAI-compatible model to turn messy label
// text into one comma-separated line of ingredient names. Contract:
// docs/specs/capture/process.md, ADR-0014.
import {log} from "@project/log";

export const LLM_TIMEOUT_MS = 20_000;

const SYSTEM_PROMPT = `You clean up OCR text from product ingredient labels.
Rules:
1. Return only the ingredient names, in label order, separated by commas.
2. Fix OCR misreads where a digit or symbol replaced a letter: 0 -> o, 1 -> l or i, 3 -> e, 5 -> s, 8 -> b. Only fix it when the result is a real ingredient word.
3. Keep multi-word ingredient names together (Shea Butter, Coconut Oil, Sodium Laureth Sulfate).
4. Drop anything that is not an ingredient: brand names, warnings, directions, net weight.
5. Never add an ingredient that is not on the label.
Reply with the list only, no other words.`;

const EXAMPLE_LABEL =
  "Acme Soap Ingredients: Water Glycer1n, Coconut 0il; Vitamin B12. Made in USA.";
const EXAMPLE_ANSWER = "Water, Glycerin, Coconut Oil, Vitamin B12";

export async function cleanLabelText(text: string): Promise<string | null> {
  const baseUrl = process.env.LLM_BASE_URL?.trim();
  if (!baseUrl) return null; // not configured: the tokenizer handles the text

  try {
        const apiKey = process.env.OPENAI_API_KEY?.trim();

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: process.env.LLM_MODEL?.trim() || "generate",
        temperature: 0,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: EXAMPLE_LABEL },
          { role: "assistant", content: EXAMPLE_ANSWER },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });
    if(!response.ok){
      log.warn({status: response.status }, "label cleanup skipped");
      return null;
    }
    // 3. read json.choices[0].message.content; if empty, return null
    const json = await response.json();
    const content: string | undefined = json?.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      return null;
    }
    const listOnly = content.includes(":")
      ? content.slice(content.lastIndexOf(":") + 1)
      : content;
    return listOnly.trim() || null;
  } catch(error) {
    log.warn({ err: error}, "label cleanup failed");
    return null; // timeout or network error: never fail the request
  }
}