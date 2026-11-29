// Pure helpers for a shop's price list, grouped by category (no React, easy to test).
//
// An owner files each service under a category; a customer picks a category, then the services in it.
// The keys match the backend's Service.CATEGORY_CHOICES.
import { kes } from "./walletFormat.js";

export const CATEGORIES = [
  { key: "wash_fold", label: "Wash & fold", blurb: "Everyday clothes, washed, dried and folded" },
  { key: "wash_fold_iron", label: "Wash, fold & iron", blurb: "Washed, dried, folded and pressed" },
  { key: "dry_cleaning", label: "Dry cleaning", blurb: "Suits, dresses and delicate fabrics" },
  { key: "ironing", label: "Ironing", blurb: "Shirts and trousers pressed and ready to wear" },
  { key: "bedding", label: "Bedding & bulky items", blurb: "Duvets, blankets, curtains and carpets" },
  { key: "other", label: "Other", blurb: "Everything else" },
];

export const categoryLabel = (key, fallback = "") =>
  CATEGORIES.find((c) => c.key === key)?.label || fallback || "Other";

// The price list as categories, in the usual order, leaving out empty ones.
// [{ key, label, blurb, services: [...] }]. A category this app doesn't know about goes at the end under the
// name the server sent.
export const groupByCategory = (services) => {
  const list = Array.isArray(services) ? services : [];
  const known = CATEGORIES.map((c) => ({ ...c, services: list.filter((s) => (s.category || "other") === c.key) }));
  const knownKeys = new Set(CATEGORIES.map((c) => c.key));

  const extra = [];
  for (const s of list) {
    const key = s.category || "other";
    if (knownKeys.has(key)) continue;
    let group = extra.find((g) => g.key === key);
    if (!group) {
      group = { key, label: s.category_label || key, blurb: "", services: [] };
      extra.push(group);
    }
    group.services.push(s);
  }
  return [...known, ...extra].filter((g) => g.services.length > 0);
};

export const unitOf = (service) => (service?.pricing_type === "per_item" ? "item" : "kg");

// "KES 120 / kg", "KES 450 / item"
export const rateText = (service) => `${kes(service.price)} / ${unitOf(service)}`;

// What the customer should expect to happen
export const pricingNote = (service) =>
  service?.pricing_type === "per_item" ? "Priced each" : "Weighed by the shop";
