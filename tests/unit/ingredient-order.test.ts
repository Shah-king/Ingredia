import { describe, expect, it } from "vitest";
import { orderIngredientBreakdown } from "../../apps/web/components/ingredient-order";

function item(sortOrder: number, flags: boolean[] | null, matchStatus = "matched") {
  return {
    sortOrder,
    rawToken: `label-${sortOrder}`,
    matchStatus,
    ingredient: flags === null ? null : {
      profile: null,
      flags: flags.map((enabledByUser) => ({ enabledByUser })),
    },
  };
}

describe("ingredient breakdown order", () => {
  it("prioritizes enabled matches, other flags, encyclopedia entries, then the rest", () => {
    const unknown = item(0, null, "unknown");
    const known = item(1, []);
    const tagged = item(2, [false]);
    const preferred = item(3, [false, true, false]);
    const ambiguous = item(4, null, "ambiguous");
    expect(orderIngredientBreakdown([unknown, known, tagged, preferred, ambiguous]))
      .toEqual([preferred, tagged, known, unknown, ambiguous]);
  });

  it("keeps original label order within every priority group", () => {
    const input = [item(7, null), item(3, [true]), item(5, [false]), item(6, []),
      item(0, [true]), item(4, []), item(2, null), item(1, [false])];
    expect(orderIngredientBreakdown(input).map((row) => row.sortOrder))
      .toEqual([0, 3, 1, 5, 4, 6, 2, 7]);
  });

  it("treats linked ingredients without profiles as encyclopedia entries", () => {
    const known = item(1, []);
    const unknown = item(0, null, "unknown");
    expect(orderIngredientBreakdown([unknown, known])).toEqual([known, unknown]);
  });

  it("preserves ties and duplicate tokens without filtering or duplicating rows", () => {
    const first = item(1, [true]);
    const second = item(1, [true, true]);
    const result = orderIngredientBreakdown([first, second]);
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(first);
    expect(result[1]).toBe(second);
  });

  it("sorts a new array and leaves frozen rows and nested flags unchanged", () => {
    const unknown = item(0, null, "unknown");
    const preferred = item(1, [true]);
    preferred.ingredient!.flags.forEach(Object.freeze);
    Object.freeze(preferred.ingredient!.flags);
    Object.freeze(preferred.ingredient);
    Object.freeze(preferred);
    Object.freeze(unknown);
    const input = Object.freeze([unknown, preferred]);
    const before = JSON.stringify(input);
    const result = orderIngredientBreakdown(input);
    expect(result).not.toBe(input);
    expect(result[0]).toBe(preferred);
    expect(result[1]).toBe(unknown);
    expect(JSON.stringify(input)).toBe(before);
  });

  it("supports empty and single-item inputs", () => {
    expect(orderIngredientBreakdown([])).toEqual([]);
    const single = item(0, null, "unknown");
    expect(orderIngredientBreakdown([single])).toEqual([single]);
  });
});
