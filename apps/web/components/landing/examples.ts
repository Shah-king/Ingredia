export type ExampleIngredient = {
  name: string;
  common: string;
  explanation: string;
  purpose: string;
  consideration: string;
};

export const categories = [
  { id: "food", label: "Food & Drinks", product: "Everyday oat bites", kind: "SNACK", color: "peach", description: "Make sense of preservatives, additives, and unfamiliar names.", ingredients: [
    { name: "Sodium Bicarbonate", common: "Baking soda", explanation: "A familiar ingredient that releases gas when it reacts with an acid.", purpose: "Helps baked foods rise.", consideration: "Its role depends on the recipe and amount used." },
    { name: "Citric Acid", common: "Citric acid", explanation: "An acid found naturally in citrus fruit and also made for use in products.", purpose: "Adds tartness and adjusts acidity.", consideration: "An ingredient name alone does not tell you how much is present." },
    { name: "Xanthan Gum", common: "Xanthan gum", explanation: "A thickener made through fermentation.", purpose: "Helps ingredients stay mixed and gives foods texture.", consideration: "A product's full formulation matters more than a single unfamiliar name." },
  ] },
  { id: "skincare", label: "Skincare", product: "Daily moisture cream", kind: "SKINCARE", color: "lavender", description: "Discover what ingredients do in your daily routine.", ingredients: [
    { name: "Tocopherol", common: "Vitamin E", explanation: "A form of vitamin E used in many skincare and food formulations.", purpose: "Acts as an antioxidant and helps protect oils from oxidation.", consideration: "Vitamin E on a label does not describe the performance of the entire product." },
    { name: "Glycerin", common: "Glycerin", explanation: "A humectant: an ingredient that attracts and holds water.", purpose: "Helps a formulation retain moisture.", consideration: "How it feels depends on the concentration and other ingredients." },
    { name: "Aqua", common: "Water", explanation: "The ingredient-list name for water in many cosmetic labels.", purpose: "Dissolves and carries other ingredients.", consideration: "Ingredients are not necessarily listed the same way across product categories." },
  ] },
  { id: "household", label: "Household", product: "Everyday surface cleaner", kind: "HOME CARE", color: "blue", description: "Decode the ingredients in everyday cleaning products.", ingredients: [
    { name: "Sodium Bicarbonate", common: "Baking soda", explanation: "A familiar compound used in some household cleaning formulations.", purpose: "Can help with mild abrasion and odor control.", consideration: "Follow the product directions. Household products are not food." },
    { name: "Citric Acid", common: "Citric acid", explanation: "An acid used in some cleaners to help remove mineral deposits.", purpose: "Adjusts acidity and helps with limescale.", consideration: "Surface compatibility depends on the formulation; follow its label." },
  ] },
  { id: "cosmetics", label: "Cosmetics", product: "Everyday lip color", kind: "COSMETICS", color: "pink", description: "Get to know the formulations behind your favorite products.", ingredients: [
    { name: "Cera Alba", common: "Beeswax", explanation: "A wax made by honeybees, used to give some cosmetics structure.", purpose: "Adds firmness and helps hold ingredients together.", consideration: "Animal origin may matter to your sourcing preferences." },
    { name: "Tocopherol", common: "Vitamin E", explanation: "An antioxidant used in some cosmetic formulations.", purpose: "Helps protect formulation oils from oxidation.", consideration: "Its presence is not a guarantee about the whole product." },
  ] },
] as const;

export type CategoryId = typeof categories[number]["id"];
export function exampleFor(id: CategoryId) { return categories.find((category) => category.id === id)!; }

export const discoveries = [
  { name: "Ascorbic Acid", common: "Vitamin C", explanation: "Used as an antioxidant in some foods and personal care formulations." },
  { name: "Sodium Bicarbonate", common: "Baking soda", explanation: "The same familiar name behind a common baking ingredient." },
  { name: "Tocopherol", common: "Vitamin E", explanation: "An antioxidant found in many skincare and food formulations." },
] as const;
