// Ingredient profiles for the demo catalog. Loaded by seed.ts.

export type IngredientProfileRow = {
  ingredientId: string;
  originSummary: "plant" | "synthetic" | "animal" | "mineral" | "mixed";
  manufacturerUse: string;
  summary: string;
};

export const ingredientProfiles: IngredientProfileRow[] = [
  {
    ingredientId: "ing-wheat",
    originSummary: "plant",
    manufacturerUse: "Flour and binder",
    summary: "A grain that contains gluten proteins.",
  },
  {
    ingredientId: "ing-barley",
    originSummary: "plant",
    manufacturerUse: "Malt and grain base",
    summary: "A cereal grain that contains gluten.",
  },
  {
    ingredientId: "ing-rye",
    originSummary: "plant",
    manufacturerUse: "Flour and grain base",
    summary: "A cereal grain that contains gluten.",
  },
  {
    ingredientId: "ing-sucralose",
    originSummary: "synthetic",
    manufacturerUse: "Zero-calorie sweetener",
    summary: "A chlorinated high-intensity artificial sweetener.",
  },
  {
    ingredientId: "ing-aspartame",
    originSummary: "synthetic",
    manufacturerUse: "Low-calorie sweetener",
    summary: "An artificial non-saccharide sweetener used in sugar-free foods and drinks.",
  },
  {
    ingredientId: "ing-agave-syrup",
    originSummary: "plant",
    manufacturerUse: "Liquid sweetener",
    summary: "A high-fructose syrup produced from species of agave plants.",
  },
  {
    ingredientId: "ing-red-40",
    originSummary: "synthetic",
    manufacturerUse: "Synthetic red food dye",
    summary: "A petroleum-derived red azo dye widely used in foods and beverages.",
  },
  {
    ingredientId: "ing-yellow-5",
    originSummary: "synthetic",
    manufacturerUse: "Synthetic yellow food dye",
    summary: "A synthetic lemon-yellow azo dye used in snacks, candies, and drinks.",
  },
  {
    ingredientId: "ing-blue-1",
    originSummary: "synthetic",
    manufacturerUse: "Synthetic blue food dye",
    summary: "A synthetic blue colorant used in beverages, confections, and desserts.",
  },
];
