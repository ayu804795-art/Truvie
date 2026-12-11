const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const seed = require("../product-data.js");
const officialFormulas = require("./official-formulas.json");

const db = new DatabaseSync(path.join(__dirname, "truvie-catalog.sqlite"));
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL CHECK (json_valid(data))
  );
  CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL CHECK (json_valid(data))
  );
  CREATE TABLE IF NOT EXISTS formulas (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id),
    scope TEXT NOT NULL CHECK (scope IN ('key', 'full')),
    source TEXT NOT NULL,
    verified INTEGER NOT NULL CHECK (verified IN (0, 1)),
    variant TEXT,
    market TEXT,
    checked_on TEXT
  );
  CREATE INDEX IF NOT EXISTS formulas_by_product ON formulas(product_id);
  CREATE TABLE IF NOT EXISTS formula_ingredients (
    formula_id TEXT NOT NULL REFERENCES formulas(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    ingredient_id TEXT NOT NULL REFERENCES ingredients(id),
    label TEXT NOT NULL,
    is_key INTEGER NOT NULL DEFAULT 0 CHECK (is_key IN (0, 1)),
    PRIMARY KEY (formula_id, position)
  );
  CREATE TABLE IF NOT EXISTS seed_revisions (hash TEXT PRIMARY KEY);
`);

const ingredientIdentity = value => value.normalize("NFKC").toLowerCase()
  .replace(/\s*\([\d.,]+\s*(?:ppm|ppb|%)\)\s*$/i, "")
  .replace(/\s+/g, " ").trim();
const fingerprint = value => createHash("sha256").update(value).digest("hex");

function loadSeed() {
  const revision = fingerprint(JSON.stringify([seed, officialFormulas]));
  if (db.prepare("SELECT 1 FROM seed_revisions WHERE hash = ?").get(revision)) return;

  const storeProduct = db.prepare("INSERT INTO products VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data");
  const storeIngredient = db.prepare("INSERT INTO ingredients VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data");
  const storeFormula = db.prepare(`
    INSERT INTO formulas (id, product_id, scope, source, verified, variant, market, checked_on)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET scope = excluded.scope, source = excluded.source,
      verified = excluded.verified, variant = excluded.variant, market = excluded.market,
      checked_on = excluded.checked_on
  `);
  const clearLinks = db.prepare("DELETE FROM formula_ingredients WHERE formula_id = ?");
  const storeLink = db.prepare("INSERT INTO formula_ingredients VALUES (?, ?, ?, ?, ?)");
  const aliases = new Map();
  for (const [id, record] of Object.entries(seed.ingredients)) {
    for (const label of [record.ko, record.inci, ...(record.aliases ?? [])].filter(Boolean)) {
      aliases.set(ingredientIdentity(label), id);
    }
  }
  aliases.set("fragrance / parfum", "fragrance");
  const featuredIngredients = new Map(seed.formulas.map(formula => [formula.productId,
    new Set(seed.productIngredients.filter(link => link.formulaId === formula.id).map(link => link.ingredientId))]));

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const product of seed.products) storeProduct.run(product.id, JSON.stringify(product));
    for (const [id, record] of Object.entries(seed.ingredients)) storeIngredient.run(id, JSON.stringify(record));
    for (const formula of seed.formulas) {
      storeFormula.run(formula.id, formula.productId, formula.scope, formula.source, Number(formula.verified), null, null, null);
      clearLinks.run(formula.id);
      seed.productIngredients.filter(link => link.formulaId === formula.id).forEach((link, index) => {
        storeLink.run(formula.id, index, link.ingredientId, link.label, 1);
      });
    }
    for (const formula of officialFormulas) {
      const id = "official-" + formula.productId + "-" + fingerprint([formula.market, formula.variant].join("|")).slice(0, 10);
      storeFormula.run(id, formula.productId, "full", formula.source, 1, formula.variant, formula.market, formula.checkedOn);
      clearLinks.run(id);
      formula.ingredients.forEach((label, index) => {
        const identity = ingredientIdentity(label);
        const known = aliases.get(identity);
        const ingredientId = known ?? "label-" + fingerprint(identity).slice(0, 18);
        // A sourced label alone supplies neither a translation nor an ingredient function.
        if (!known) storeIngredient.run(ingredientId, JSON.stringify({ label }));
        storeLink.run(id, index, ingredientId, label, Number(featuredIngredients.get(formula.productId)?.has(ingredientId) ?? false));
      });
    }
    db.prepare("INSERT INTO seed_revisions VALUES (?)").run(revision);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

loadSeed();

function catalogSnapshot() {
  return {
    products: db.prepare("SELECT data FROM products ORDER BY id").all().map(row => JSON.parse(row.data)),
    ingredients: Object.fromEntries(db.prepare("SELECT id, data FROM ingredients ORDER BY id").all()
      .map(row => [row.id, JSON.parse(row.data)])),
    formulas: db.prepare(`SELECT id, product_id AS productId, scope, source, verified, variant, market,
      checked_on AS checkedOn FROM formulas ORDER BY product_id, variant`).all()
      .map(row => ({ ...row, verified: Boolean(row.verified) })),
    productIngredients: db.prepare(`SELECT formula_id AS formulaId, ingredient_id AS ingredientId, label,
      is_key AS key FROM formula_ingredients ORDER BY formula_id, position`).all()
      .map(row => ({ ...row, key: Boolean(row.key) })),
  };
}

module.exports = { catalogSnapshot };
