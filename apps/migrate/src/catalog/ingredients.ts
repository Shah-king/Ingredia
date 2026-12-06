// Ingredients for the demo catalog. Loaded by seed.ts.

export type IngredientRow = {
  id: string;
  slug: string;
  displayName: string;
};

export const ingredients: IngredientRow[] = [
  { id: "ing-wheat", slug: "wheat", displayName: "Wheat" },
  { id: "ing-barley", slug: "barley", displayName: "Barley" },
  { id: "ing-rye", slug: "rye", displayName: "Rye" },
  { id: "ing-sucralose", slug: "sucralose", displayName: "Sucralose" },
  { id: "ing-aspartame", slug: "aspartame", displayName: "Aspartame" },
  { id: "ing-agave-syrup", slug: "agave-syrup", displayName: "Agave Syrup" },
  { id: "ing-red-40", slug: "red-40", displayName: "Red 40" },
  { id: "ing-yellow-5", slug: "yellow-5", displayName: "Yellow 5" },
  { id: "ing-blue-1", slug: "blue-1", displayName: "Blue 1" },
];
