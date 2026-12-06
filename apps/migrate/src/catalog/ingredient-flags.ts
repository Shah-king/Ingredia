// Ingredient-to-flag links for the demo catalog. Loaded by seed.ts.

export type IngredientFlagRow = {
  ingredientId: string;
  flagId: string;
  productCategory: string | null;
};

export const ingredientFlags: IngredientFlagRow[] = [
  { ingredientId: "ing-wheat", flagId: "flag-gluten", productCategory: "food" },
  { ingredientId: "ing-wheat", flagId: "flag-gluten-wheat", productCategory: "food" },
  { ingredientId: "ing-barley", flagId: "flag-gluten", productCategory: "food" },
  { ingredientId: "ing-barley", flagId: "flag-gluten-barley", productCategory: "food" },
  { ingredientId: "ing-rye", flagId: "flag-gluten", productCategory: "food" },
  { ingredientId: "ing-rye", flagId: "flag-gluten-rye", productCategory: "food" },
  { ingredientId: "ing-sucralose", flagId: "flag-sweeteners", productCategory: "food" },
  { ingredientId: "ing-sucralose", flagId: "flag-sweeteners-sucralose", productCategory: "food" },
  { ingredientId: "ing-aspartame", flagId: "flag-sweeteners", productCategory: "food" },
  { ingredientId: "ing-aspartame", flagId: "flag-sweeteners-aspartame", productCategory: "food" },
  { ingredientId: "ing-agave-syrup", flagId: "flag-sweeteners", productCategory: "food" },
  { ingredientId: "ing-agave-syrup", flagId: "flag-sweeteners-agave-syrup", productCategory: "food" },
  { ingredientId: "ing-red-40", flagId: "flag-artificial-colors", productCategory: "food" },
  { ingredientId: "ing-red-40", flagId: "flag-artificial-colors-red-40", productCategory: "food" },
  { ingredientId: "ing-yellow-5", flagId: "flag-artificial-colors", productCategory: "food" },
  { ingredientId: "ing-yellow-5", flagId: "flag-artificial-colors-yellow-5", productCategory: "food" },
  { ingredientId: "ing-blue-1", flagId: "flag-artificial-colors", productCategory: "food" },
  { ingredientId: "ing-blue-1", flagId: "flag-artificial-colors-blue-1", productCategory: "food" },
];
