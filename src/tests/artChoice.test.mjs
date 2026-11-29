// Run with:  node --test src/tests/artChoice.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { ART_KEYS, CATEGORY_ART, LOAD_ART, NAME_RULES, artKeyForService } from "../components/artChoice.js";
import { CATEGORIES } from "../components/serviceCategories.js";
import { LOAD_SIZES } from "../components/bookingFormat.js";

test("every category and every load size has a picture", () => {
  for (const c of CATEGORIES) assert.ok(CATEGORY_ART[c.key], c.key);
  for (const size of LOAD_SIZES) assert.ok(LOAD_ART[size.key], size.key);
});

test("a service is drawn by its name when we have a picture of it", () => {
  const key = (name, category = "other") => artKeyForService({ name, category });
  assert.equal(key("Suit"), "suit");
  assert.equal(key("Men's Suit (2 piece)"), "suit");
  assert.equal(key("Jacket"), "suit");
  assert.equal(key("Shirts"), "shirt");
  assert.equal(key("T-shirt"), "shirt");
  assert.equal(key("Dress"), "dress");
  assert.equal(key("Trousers"), "trousers");
  assert.equal(key("Jeans"), "trousers");
  assert.equal(key("Shorts"), "trousers");
  assert.equal(key("Duvet"), "duvet");
  assert.equal(key("Blanket"), "blanket");
  assert.equal(key("Bedsheet"), "sheets");
  assert.equal(key("Curtains"), "curtain");
  assert.equal(key("Carpet"), "carpet");
  assert.equal(key("Rug"), "carpet");
  assert.equal(key("Bath towel"), "towel");
  assert.equal(key("DUVET COVER"), "duvet");                      // not case-sensitive
});

test("otherwise it is drawn like its category", () => {
  assert.equal(artKeyForService({ name: "Wash", category: "wash_fold" }), "folded");
  assert.equal(artKeyForService({ name: "Wash & iron", category: "wash_fold_iron" }), "folded-iron");
  assert.equal(artKeyForService({ name: "Special", category: "dry_cleaning" }), "garment-bag");
  assert.equal(artKeyForService({ name: "Pressing", category: "ironing" }), "iron");
  assert.equal(artKeyForService({ name: "Pillows and such", category: "bedding" }), "sheets");   // a name we know wins over the category
  assert.equal(artKeyForService({ name: "Mystery", category: "bedding" }), "duvet");
  assert.equal(artKeyForService({ name: "Mystery", category: "other" }), "hanger");
});

test("nothing it can't place breaks it", () => {
  assert.equal(artKeyForService({ name: "Thing", category: "carpets" }), "hanger");               // a category we don't know
  assert.equal(artKeyForService({}), "hanger");
  assert.equal(artKeyForService(undefined), "hanger");
});

test("words inside other words don't pick the wrong picture", () => {
  assert.equal(artKeyForService({ name: "Laptop sleeve", category: "other" }), "hanger");         // "top" inside "laptop"
  assert.equal(artKeyForService({ name: "Mattress cover", category: "other" }), "hanger");        // "mat" inside "mattress"
  assert.equal(artKeyForService({ name: "Shortcut press", category: "ironing" }), "iron");        // "short" inside "shortcut"
});

test("every picture that is chosen anywhere is one that exists", () => {
  const chosen = [...Object.values(CATEGORY_ART), ...Object.values(LOAD_ART), ...NAME_RULES.map(([, key]) => key)];
  for (const key of chosen) assert.ok(ART_KEYS.includes(key), key);
  assert.equal(new Set(ART_KEYS).size, ART_KEYS.length, "no duplicate keys");
});