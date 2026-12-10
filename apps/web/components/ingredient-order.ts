type IngredientSortItem = {
  sortOrder: number;
  ingredient: { flags: readonly { enabledByUser: boolean }[] } | null;
};

function priority(item: IngredientSortItem): number {
  if (!item.ingredient) return 3;
  if (item.ingredient.flags.some((flag) => flag.enabledByUser)) return 0;
  if (item.ingredient.flags.length > 0) return 1;
  return 2;
}

// Presentation only: preserve the API's array and the original label positions.
export function orderIngredientBreakdown<T extends IngredientSortItem>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => priority(a) - priority(b) || a.sortOrder - b.sortOrder);
}
