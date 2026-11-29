// Which illustration goes with what (pure, no React, easy to test). The drawings are in ServiceArt.jsx.
//
// Three kinds of picture:
//   a category        (Wash & fold, Dry cleaning, ...)            -> CATEGORY_ART
//   a load size       (small bag ... big duffel)                  -> LOAD_ART
//   a single service  (Suit, Duvet, Curtains, ...)                -> artKeyForService: by its name, else its category

// Every picture there is (ServiceArt.jsx has a drawing for each of these).
export const ART_KEYS = [
  "folded", "folded-iron", "garment-bag", "iron", "duvet", "hanger",
  "suit", "shirt", "dress", "trousers", "blanket", "sheets", "curtain", "carpet", "towel",
  "bag-small", "basket", "basket-full", "duffel",
];

export const CATEGORY_ART = {
  wash_fold: "folded",
  wash_fold_iron: "folded-iron",
  dry_cleaning: "garment-bag",
  ironing: "iron",
  bedding: "duvet",
  other: "hanger",
};

// How much laundry: a picture is easier to judge by eye than "about 4 kg".
export const LOAD_ART = {
  small: "bag-small",
  medium: "basket",
  large: "basket-full",
  xl: "duffel",
};

// First match wins, so the more specific words come first.
export const NAME_RULES = [
  [/suit|tuxedo|blazer|jacket|coat/, "suit"],
  [/shirt|blouse|polo|\btop\b/, "shirt"],
  [/dress|gown|skirt/, "dress"],
  [/trouser|\bpants?\b|jeans?|\bshorts?\b/, "trousers"],
  [/duvet|comforter|quilt/, "duvet"],
  [/blanket|\bthrow\b/, "blanket"],
  [/sheet|pillow/, "sheets"],
  [/curtain|drape/, "curtain"],
  [/carpet|\brug\b|\bmat\b/, "carpet"],
  [/towel/, "towel"],
];

export const artKeyForService = (service) => {
  const name = String(service?.name || "").toLowerCase();
  for (const [pattern, key] of NAME_RULES) {
    if (pattern.test(name)) return key;
  }
  return CATEGORY_ART[service?.category] || CATEGORY_ART.other;
};