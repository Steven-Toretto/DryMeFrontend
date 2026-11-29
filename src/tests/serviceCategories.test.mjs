// Run with:  node --test src/tests/serviceCategories.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, categoryLabel, groupByCategory, unitOf, rateText, pricingNote } from "../components/serviceCategories.js";

const svc = (id, category, pricing_type = "per_kg", price = "100.00", extra = {}) => ({ id, name: `S${id}`, category, pricing_type, price, ...extra });

test("the categories match the backend's keys", () => {
  assert.deepEqual(CATEGORIES.map((c) => c.key), ["wash_fold", "wash_fold_iron", "dry_cleaning", "ironing", "bedding", "other"]);
  assert.equal(categoryLabel("dry_cleaning"), "Dry cleaning");
  assert.equal(categoryLabel("nope", "From the server"), "From the server");
  assert.equal(categoryLabel("nope"), "Other");
});

test("services are grouped in the usual order and empty categories are left out", () => {
  const groups = groupByCategory([svc(1, "other"), svc(2, "dry_cleaning", "per_item"), svc(3, "wash_fold"), svc(4, "dry_cleaning", "per_item")]);
  assert.deepEqual(groups.map((g) => g.key), ["wash_fold", "dry_cleaning", "other"]);
  assert.deepEqual(groups[1].services.map((s) => s.id), [2, 4]);
  assert.equal(groups[0].label, "Wash & fold");
});

test("a service with no category goes under Other, and a category the app doesn't know goes last", () => {
  const groups = groupByCategory([svc(1, undefined), svc(2, "carpets", "per_item", "900.00", { category_label: "Carpets" })]);
  assert.deepEqual(groups.map((g) => g.key), ["other", "carpets"]);
  assert.equal(groups[1].label, "Carpets");
});

test("no services, no groups", () => {
  assert.deepEqual(groupByCategory([]), []);
  assert.deepEqual(groupByCategory(undefined), []);
});

test("rates say what the price is for", () => {
  assert.equal(unitOf(svc(1, "wash_fold")), "kg");
  assert.equal(unitOf(svc(2, "dry_cleaning", "per_item")), "item");
  assert.equal(rateText(svc(1, "wash_fold", "per_kg", "120.00")), "KES 120 / kg");
  assert.equal(rateText(svc(2, "dry_cleaning", "per_item", "450.00")), "KES 450 / item");
  assert.equal(pricingNote(svc(1, "wash_fold")), "Weighed by the shop");
  assert.equal(pricingNote(svc(2, "dry_cleaning", "per_item")), "Priced each");
});