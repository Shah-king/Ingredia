// Parse the full label, not just an ingredient section. Section markers create
// boundaries; nutrition facts and packaging content are never discarded.
const heading = /\bingredients\b\s*:?\s*|\bingredient\s*:\s*/gi;
const sectionBoundary = /\b(?:bottled\s+(?:under|by)|distributed\s+by|manufactured\s+(?:by|for)|nutrition\s+(?:facts?|information)|caffeine\s+content|please\s+recycle|best\s+before|keep\s+out\s+of\s+reach|directions\s*:|warnings?\s*:)/gi;

export function tokenize(text: string): string[] {
  const body = text.replace(heading, "\n").replace(sectionBoundary, "\n$&");
  const stack: { index: number; close: string }[] = [];
  const paired = new Set<number>();
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];
    if (char === "(" || char === "[") stack.push({ index, close: char === "(" ? ")" : "]" });
    else if (stack.length && stack[stack.length - 1].close === char) {
      paired.add(stack.pop()!.index);
      paired.add(index);
    }
  }

  const tokens: string[] = [];
  let depth = 0;
  let current = "";
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];
    // Only matched bracket pairs suppress separators. An OCR typo such as
    // an unmatched '[' must not swallow every subsequent ingredient.
    if (paired.has(index)) depth += char === "(" || char === "[" ? 1 : -1;
    if (depth === 0 && (char === "," || char === ";" || char === "\n")) {
      tokens.push(current);
      current = "";
    } else current += char;
  }
  tokens.push(current);
  return tokens.map((token) => token.trim().replace(/\.$/, "").trim()).filter(Boolean);
}
