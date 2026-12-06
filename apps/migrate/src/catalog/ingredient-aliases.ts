// Ingredient aliases for the demo catalog. Loaded by seed.ts.

export type IngredientAliasRow = {
  ingredientId: string;
  name: string;
  nameType: "common" | "inci" | "iupac" | "cas" | "e_number" | "brand_trade";
  normalized: string;
};

export const ingredientAliases: IngredientAliasRow[] = [
  { ingredientId: "ing-wheat", name: "Wheat", nameType: "common", normalized: "wheat" },
  {
    ingredientId: "ing-wheat",
    name: "Triticum aestivum",
    nameType: "inci",
    normalized: "triticum aestivum",
  },
  { ingredientId: "ing-barley", name: "Barley", nameType: "common", normalized: "barley" },
  { ingredientId: "ing-barley", name: "Barley malt", nameType: "common", normalized: "barley malt" },
  { ingredientId: "ing-rye", name: "Rye", nameType: "common", normalized: "rye" },
  { ingredientId: "ing-rye", name: "Rye flour", nameType: "common", normalized: "rye flour" },
  { ingredientId: "ing-sucralose", name: "Sucralose", nameType: "common", normalized: "sucralose" },
  { ingredientId: "ing-sucralose", name: "E955", nameType: "e_number", normalized: "e955" },
  { ingredientId: "ing-aspartame", name: "Aspartame", nameType: "common", normalized: "aspartame" },
  { ingredientId: "ing-aspartame", name: "E951", nameType: "e_number", normalized: "e951" },
  {
    ingredientId: "ing-agave-syrup",
    name: "Agave syrup",
    nameType: "common",
    normalized: "agave syrup",
  },
  {
    ingredientId: "ing-agave-syrup",
    name: "Agave nectar",
    nameType: "common",
    normalized: "agave nectar",
  },
  { ingredientId: "ing-red-40", name: "Red 40", nameType: "common", normalized: "red 40" },
  { ingredientId: "ing-red-40", name: "Allura Red AC", nameType: "common", normalized: "allura red ac" },
  { ingredientId: "ing-red-40", name: "E129", nameType: "e_number", normalized: "e129" },
  { ingredientId: "ing-yellow-5", name: "Yellow 5", nameType: "common", normalized: "yellow 5" },
  { ingredientId: "ing-yellow-5", name: "Tartrazine", nameType: "common", normalized: "tartrazine" },
  { ingredientId: "ing-yellow-5", name: "E102", nameType: "e_number", normalized: "e102" },
  { ingredientId: "ing-blue-1", name: "Blue 1", nameType: "common", normalized: "blue 1" },
  {
    ingredientId: "ing-blue-1",
    name: "Brilliant Blue FCF",
    nameType: "common",
    normalized: "brilliant blue fcf",
  },
  { ingredientId: "ing-blue-1", name: "E133", nameType: "e_number", normalized: "e133" },
];
