// Preference flags for the demo catalog. Loaded by seed.ts.

export type PreferenceFlagRow = {
  id: string;
  code: string;
  label: string;
  categoryScope: string | null;
};

export const preferenceFlags: PreferenceFlagRow[] = [
  { id: "flag-gluten", code: "gluten", label: "Gluten", categoryScope: "food" },
  { id: "flag-gluten-wheat", code: "gluten:wheat", label: "Wheat", categoryScope: "food" },
  { id: "flag-gluten-barley", code: "gluten:barley", label: "Barley", categoryScope: "food" },
  { id: "flag-gluten-rye", code: "gluten:rye", label: "Rye", categoryScope: "food" },
  { id: "flag-sweeteners", code: "sweeteners", label: "Sweeteners", categoryScope: "food" },
  {
    id: "flag-sweeteners-sucralose",
    code: "sweeteners:sucralose",
    label: "Sucralose",
    categoryScope: "food",
  },
  {
    id: "flag-sweeteners-aspartame",
    code: "sweeteners:aspartame",
    label: "Aspartame",
    categoryScope: "food",
  },
  {
    id: "flag-sweeteners-agave-syrup",
    code: "sweeteners:agave_syrup",
    label: "Agave Syrup",
    categoryScope: "food",
  },
  {
    id: "flag-artificial-colors",
    code: "artificial_colors",
    label: "Artificial colors",
    categoryScope: "food",
  },
  {
    id: "flag-artificial-colors-red-40",
    code: "artificial_colors:red_40",
    label: "Red 40",
    categoryScope: "food",
  },
  {
    id: "flag-artificial-colors-yellow-5",
    code: "artificial_colors:yellow_5",
    label: "Yellow 5",
    categoryScope: "food",
  },
  {
    id: "flag-artificial-colors-blue-1",
    code: "artificial_colors:blue_1",
    label: "Blue 1",
    categoryScope: "food",
  },
];
