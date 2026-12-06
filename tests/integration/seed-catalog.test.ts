import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const requireFromDb = createRequire(new URL("../../packages/db/package.json", import.meta.url));
const { PGlite } = requireFromDb("@electric-sql/pglite") as {
  new (dataDir: string): {
    query: <T extends Record<string, unknown>>(sql: string) => Promise<{ rows: T[] }>;
    close: () => Promise<void>;
  };
};

const tsxCli = fileURLToPath(new URL("../../node_modules/tsx/dist/cli.mjs", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../", import.meta.url));

let dataDir: string;

async function queryCatalog(dir: string) {
  const db = new PGlite(dir);
  try {
    const users = await db.query<{ id: string }>(`SELECT id FROM "User" WHERE id = 'demo-user'`);
    const flags = await db.query<{ code: string }>(`SELECT code FROM "PreferenceFlag" ORDER BY code`);
    const ingredients = await db.query<{ slug: string }>(`SELECT slug FROM "Ingredient" ORDER BY slug`);
    const profiles = await db.query<{ ingredient_id: string }>(
      `SELECT ingredient_id FROM "IngredientProfile"`,
    );
    const aliases = await db.query<{ normalized: string }>(
      `SELECT normalized FROM "IngredientAlias" ORDER BY normalized`,
    );
    const ingredientFlags = await db.query<{
      ingredient_id: string;
      flag_id: string;
      product_category: string | null;
    }>(
      `SELECT ingredient_id, flag_id, product_category FROM "IngredientFlag" ORDER BY ingredient_id, flag_id`,
    );
    const evidence = await db.query<{ id: string; ingredient_id: string }>(
      `SELECT id, ingredient_id FROM "Evidence" ORDER BY id`,
    );
    const regulatory = await db.query<{ id: string; ingredient_id: string }>(
      `SELECT id, ingredient_id FROM "RegulatoryStatus" ORDER BY id`,
    );
    return {
      users: users.rows,
      flags: flags.rows,
      ingredients: ingredients.rows,
      profiles: profiles.rows,
      aliases: aliases.rows,
      ingredientFlags: ingredientFlags.rows,
      evidence: evidence.rows,
      regulatory: regulatory.rows,
    };
  } finally {
    await db.close();
  }
}

afterAll(async () => {
  if (dataDir) await rm(dataDir, { recursive: true, force: true });
});

describe("seed", () => {
  it("deletes the demo-user upsert only and keeps catalog rows", async () => {
    dataDir = await mkdtemp(join(tmpdir(), "seed-catalog-"));
    const env = { ...process.env, PGLITE_DATA_DIR: dataDir };
    delete env.DATABASE_URL;

    await execFileAsync(process.execPath, [tsxCli, "apps/migrate/src/seed.ts"], {
      cwd: repoRoot,
      env,
    });

    const catalog = await queryCatalog(dataDir);

    expect(catalog.flags.map((row) => row.code)).toEqual([
      "artificial_colors",
      "artificial_colors:blue_1",
      "artificial_colors:red_40",
      "artificial_colors:yellow_5",
      "gluten",
      "gluten:barley",
      "gluten:rye",
      "gluten:wheat",
      "sweeteners",
      "sweeteners:agave_syrup",
      "sweeteners:aspartame",
      "sweeteners:sucralose",
    ]);
    expect(catalog.ingredients.map((row) => row.slug)).toEqual([
      "agave-syrup",
      "aspartame",
      "barley",
      "blue-1",
      "red-40",
      "rye",
      "sucralose",
      "wheat",
      "yellow-5",
    ]);
    expect(catalog.profiles).toHaveLength(9);
    expect(catalog.aliases.map((row) => row.normalized)).toEqual([
      "agave nectar",
      "agave syrup",
      "allura red ac",
      "aspartame",
      "barley",
      "barley malt",
      "blue 1",
      "brilliant blue fcf",
      "e102",
      "e129",
      "e133",
      "e951",
      "e955",
      "red 40",
      "rye",
      "rye flour",
      "sucralose",
      "tartrazine",
      "triticum aestivum",
      "wheat",
      "yellow 5",
    ]);
    expect(catalog.ingredientFlags).toEqual([
      { ingredient_id: "ing-agave-syrup", flag_id: "flag-sweeteners", product_category: "food" },
      {
        ingredient_id: "ing-agave-syrup",
        flag_id: "flag-sweeteners-agave-syrup",
        product_category: "food",
      },
      { ingredient_id: "ing-aspartame", flag_id: "flag-sweeteners", product_category: "food" },
      {
        ingredient_id: "ing-aspartame",
        flag_id: "flag-sweeteners-aspartame",
        product_category: "food",
      },
      { ingredient_id: "ing-barley", flag_id: "flag-gluten", product_category: "food" },
      { ingredient_id: "ing-barley", flag_id: "flag-gluten-barley", product_category: "food" },
      { ingredient_id: "ing-blue-1", flag_id: "flag-artificial-colors", product_category: "food" },
      {
        ingredient_id: "ing-blue-1",
        flag_id: "flag-artificial-colors-blue-1",
        product_category: "food",
      },
      { ingredient_id: "ing-red-40", flag_id: "flag-artificial-colors", product_category: "food" },
      {
        ingredient_id: "ing-red-40",
        flag_id: "flag-artificial-colors-red-40",
        product_category: "food",
      },
      { ingredient_id: "ing-rye", flag_id: "flag-gluten", product_category: "food" },
      { ingredient_id: "ing-rye", flag_id: "flag-gluten-rye", product_category: "food" },
      { ingredient_id: "ing-sucralose", flag_id: "flag-sweeteners", product_category: "food" },
      {
        ingredient_id: "ing-sucralose",
        flag_id: "flag-sweeteners-sucralose",
        product_category: "food",
      },
      { ingredient_id: "ing-wheat", flag_id: "flag-gluten", product_category: "food" },
      { ingredient_id: "ing-wheat", flag_id: "flag-gluten-wheat", product_category: "food" },
      { ingredient_id: "ing-yellow-5", flag_id: "flag-artificial-colors", product_category: "food" },
      {
        ingredient_id: "ing-yellow-5",
        flag_id: "flag-artificial-colors-yellow-5",
        product_category: "food",
      },
    ]);
    expect(catalog.evidence.map((row) => row.id)).toEqual([
      "ev-aspartame-controversy",
      "ev-aspartame-safety",
      "ev-barley-safety",
      "ev-blue-1-safety",
      "ev-red-40-safety",
      "ev-rye-safety",
      "ev-sucralose-function",
      "ev-wheat-safety",
      "ev-yellow-5-safety",
    ]);
    expect(catalog.regulatory.map((row) => row.id)).toEqual([
      "reg-aspartame-eu",
      "reg-aspartame-us",
      "reg-barley-eu",
      "reg-barley-us",
      "reg-blue-1-eu",
      "reg-blue-1-us",
      "reg-red-40-eu",
      "reg-red-40-us",
      "reg-rye-eu",
      "reg-rye-us",
      "reg-sucralose-eu",
      "reg-sucralose-us",
      "reg-wheat-eu",
      "reg-wheat-us",
      "reg-yellow-5-eu",
      "reg-yellow-5-us",
    ]);
    expect(catalog.evidence.filter((row) => row.ingredient_id === "ing-agave-syrup")).toEqual([]);
    expect(catalog.regulatory.filter((row) => row.ingredient_id === "ing-agave-syrup")).toEqual([]);
    expect(catalog.users, "seed deletes the demo-user upsert only").toEqual([]);
  }, 30000);

  it("removes deprecated comedogenic and fragrance_allergen flags on re-seed", async () => {
    const legacyDir = await mkdtemp(join(tmpdir(), "seed-legacy-"));
    try {
      const env = { ...process.env, PGLITE_DATA_DIR: legacyDir };
      delete env.DATABASE_URL;

      // First run initializes schema and catalog via seed.
      await execFileAsync(process.execPath, [tsxCli, "apps/migrate/src/seed.ts"], {
        cwd: repoRoot,
        env,
      });

      // Simulate an older DB that still has the removed flags and a user preference referencing them.
      const db = new PGlite(legacyDir);
      try {
        await db.query(`INSERT INTO "User" (id, updated_at) VALUES ('u-legacy', NOW())`);
        await db.query(
          `INSERT INTO "PreferenceFlag" (id, code, label, category_scope) VALUES
            ('flag-fragrance', 'fragrance_allergen', 'Fragrance allergen', 'beauty'),
            ('flag-comedogenic', 'comedogenic', 'Comedogenic', 'beauty')`,
        );
        await db.query(
          `INSERT INTO "UserPreference" (user_id, flag_id) VALUES ('u-legacy', 'flag-comedogenic')`,
        );
      } finally {
        await db.close();
      }

      // Re-running seed should remove deprecated flags without FK errors.
      await execFileAsync(process.execPath, [tsxCli, "apps/migrate/src/seed.ts"], {
        cwd: repoRoot,
        env,
      });

      const catalog = await queryCatalog(legacyDir);
      const codes = catalog.flags.map((row) => row.code);
      expect(codes).not.toContain("comedogenic");
      expect(codes).not.toContain("fragrance_allergen");
      expect(codes).toContain("sweeteners");
      expect(codes).toContain("sweeteners:sucralose");
      expect(codes).toContain("sweeteners:aspartame");
      expect(codes).toContain("sweeteners:agave_syrup");
      expect(codes).toContain("artificial_colors");
      expect(codes).toContain("artificial_colors:red_40");
      expect(codes).toContain("artificial_colors:yellow_5");
      expect(codes).toContain("artificial_colors:blue_1");
    } finally {
      await rm(legacyDir, { recursive: true, force: true });
    }
  }, 30000);
});
