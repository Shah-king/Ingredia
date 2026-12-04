// Seed script: demo catalog for gluten, sweeteners, and artificial colors
// (with specific sub-option flags). Safe to re-run. Run via: pnpm db:seed

import { prisma } from "@project/db";

const deprecatedFlagIds = ["flag-fragrance", "flag-comedogenic"] as const;
const deprecatedIngredientIds = ["ing-fragrance", "ing-coconut-oil"] as const;

const flags = [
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
] as const;

const ingredients = [
  {
    id: "ing-wheat",
    slug: "wheat",
    displayName: "Wheat",
    flagIds: ["flag-gluten", "flag-gluten-wheat"],
    productCategory: "food",
    profile: {
      originSummary: "plant" as const,
      manufacturerUse: "Flour and binder",
      summary: "A grain that contains gluten proteins.",
    },
    aliases: [
      { name: "Wheat", nameType: "common" as const, normalized: "wheat" },
      { name: "Triticum aestivum", nameType: "inci" as const, normalized: "triticum aestivum" },
    ],
  },
  {
    id: "ing-barley",
    slug: "barley",
    displayName: "Barley",
    flagIds: ["flag-gluten", "flag-gluten-barley"],
    productCategory: "food",
    profile: {
      originSummary: "plant" as const,
      manufacturerUse: "Malt and grain base",
      summary: "A cereal grain that contains gluten.",
    },
    aliases: [
      { name: "Barley", nameType: "common" as const, normalized: "barley" },
      { name: "Barley malt", nameType: "common" as const, normalized: "barley malt" },
    ],
  },
  {
    id: "ing-rye",
    slug: "rye",
    displayName: "Rye",
    flagIds: ["flag-gluten", "flag-gluten-rye"],
    productCategory: "food",
    profile: {
      originSummary: "plant" as const,
      manufacturerUse: "Flour and grain base",
      summary: "A cereal grain that contains gluten.",
    },
    aliases: [
      { name: "Rye", nameType: "common" as const, normalized: "rye" },
      { name: "Rye flour", nameType: "common" as const, normalized: "rye flour" },
    ],
  },
  {
    id: "ing-sucralose",
    slug: "sucralose",
    displayName: "Sucralose",
    flagIds: ["flag-sweeteners", "flag-sweeteners-sucralose"],
    productCategory: "food",
    profile: {
      originSummary: "synthetic" as const,
      manufacturerUse: "Zero-calorie sweetener",
      summary: "A chlorinated high-intensity artificial sweetener.",
    },
    aliases: [
      { name: "Sucralose", nameType: "common" as const, normalized: "sucralose" },
      { name: "E955", nameType: "e_number" as const, normalized: "e955" },
    ],
  },
  {
    id: "ing-aspartame",
    slug: "aspartame",
    displayName: "Aspartame",
    flagIds: ["flag-sweeteners", "flag-sweeteners-aspartame"],
    productCategory: "food",
    profile: {
      originSummary: "synthetic" as const,
      manufacturerUse: "Low-calorie sweetener",
      summary: "An artificial non-saccharide sweetener used in sugar-free foods and drinks.",
    },
    aliases: [
      { name: "Aspartame", nameType: "common" as const, normalized: "aspartame" },
      { name: "E951", nameType: "e_number" as const, normalized: "e951" },
    ],
  },
  {
    id: "ing-agave-syrup",
    slug: "agave-syrup",
    displayName: "Agave Syrup",
    flagIds: ["flag-sweeteners", "flag-sweeteners-agave-syrup"],
    productCategory: "food",
    profile: {
      originSummary: "plant" as const,
      manufacturerUse: "Liquid sweetener",
      summary: "A high-fructose syrup produced from species of agave plants.",
    },
    aliases: [
      { name: "Agave syrup", nameType: "common" as const, normalized: "agave syrup" },
      { name: "Agave nectar", nameType: "common" as const, normalized: "agave nectar" },
    ],
  },
  {
    id: "ing-red-40",
    slug: "red-40",
    displayName: "Red 40",
    flagIds: ["flag-artificial-colors", "flag-artificial-colors-red-40"],
    productCategory: "food",
    profile: {
      originSummary: "synthetic" as const,
      manufacturerUse: "Synthetic red food dye",
      summary: "A petroleum-derived red azo dye widely used in foods and beverages.",
    },
    aliases: [
      { name: "Red 40", nameType: "common" as const, normalized: "red 40" },
      { name: "Allura Red AC", nameType: "common" as const, normalized: "allura red ac" },
      { name: "E129", nameType: "e_number" as const, normalized: "e129" },
    ],
  },
  {
    id: "ing-yellow-5",
    slug: "yellow-5",
    displayName: "Yellow 5",
    flagIds: ["flag-artificial-colors", "flag-artificial-colors-yellow-5"],
    productCategory: "food",
    profile: {
      originSummary: "synthetic" as const,
      manufacturerUse: "Synthetic yellow food dye",
      summary: "A synthetic lemon-yellow azo dye used in snacks, candies, and drinks.",
    },
    aliases: [
      { name: "Yellow 5", nameType: "common" as const, normalized: "yellow 5" },
      { name: "Tartrazine", nameType: "common" as const, normalized: "tartrazine" },
      { name: "E102", nameType: "e_number" as const, normalized: "e102" },
    ],
  },
  {
    id: "ing-blue-1",
    slug: "blue-1",
    displayName: "Blue 1",
    flagIds: ["flag-artificial-colors", "flag-artificial-colors-blue-1"],
    productCategory: "food",
    profile: {
      originSummary: "synthetic" as const,
      manufacturerUse: "Synthetic blue food dye",
      summary: "A synthetic blue colorant used in beverages, confections, and desserts.",
    },
    aliases: [
      { name: "Blue 1", nameType: "common" as const, normalized: "blue 1" },
      { name: "Brilliant Blue FCF", nameType: "common" as const, normalized: "brilliant blue fcf" },
      { name: "E133", nameType: "e_number" as const, normalized: "e133" },
    ],
  },
];

async function main() {
  // Remove deprecated flags and dependent rows in FK-safe order.
  await prisma.userPreference.deleteMany({
    where: { flagId: { in: [...deprecatedFlagIds] } },
  });
  await prisma.ingredientFlag.deleteMany({
    where: { flagId: { in: [...deprecatedFlagIds] } },
  });
  await prisma.preferenceFlag.deleteMany({
    where: { id: { in: [...deprecatedFlagIds] } },
  });
  await prisma.captureItem.updateMany({
    where: { ingredientId: { in: [...deprecatedIngredientIds] } },
    data: { ingredientId: null },
  });
  await prisma.ingredient.deleteMany({
    where: { id: { in: [...deprecatedIngredientIds] } },
  });

  for (const flag of flags) {
    await prisma.preferenceFlag.upsert({
      where: { id: flag.id },
      update: { code: flag.code, label: flag.label, categoryScope: flag.categoryScope },
      create: flag,
    });
  }

  for (const ingredient of ingredients) {
    await prisma.ingredient.upsert({
      where: { id: ingredient.id },
      update: { slug: ingredient.slug, displayName: ingredient.displayName },
      create: {
        id: ingredient.id,
        slug: ingredient.slug,
        displayName: ingredient.displayName,
      },
    });

    await prisma.ingredientProfile.upsert({
      where: { ingredientId: ingredient.id },
      update: ingredient.profile,
      create: { ingredientId: ingredient.id, ...ingredient.profile },
    });

    for (const flagId of ingredient.flagIds) {
      await prisma.ingredientFlag.upsert({
        where: {
          ingredientId_flagId: { ingredientId: ingredient.id, flagId },
        },
        update: { productCategory: ingredient.productCategory },
        create: {
          ingredientId: ingredient.id,
          flagId,
          productCategory: ingredient.productCategory,
        },
      });
    }

    for (const alias of ingredient.aliases) {
      await prisma.ingredientAlias.upsert({
        where: {
          ingredientId_normalized_nameType: {
            ingredientId: ingredient.id,
            normalized: alias.normalized,
            nameType: alias.nameType,
          },
        },
        update: { name: alias.name },
        create: { ingredientId: ingredient.id, ...alias },
      });
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
