const CATEGORY_PHOTOS: Record<string, string> = {
  "head-protection": "photo-1504307651254-35680f356dfd",
  "foot-protection": "photo-1542291026-7eec264c27ff",
  "hand-protection": "photo-1581092334651-ddf26d9a09d0",
  "eye-face-protection": "photo-1581092160607-ee22621dd758",
  "high-visibility-clothing": "photo-1541888946425-d81bb19240f5",
  "hi-vis-clothing": "photo-1541888946425-d81bb19240f5",
  "respiratory-protection": "photo-1584634731339-252c581abfc5",
  "hearing-protection": "photo-1581092162384-8987c1d64718",
  "fall-protection": "photo-1504307651254-35680f356dfd",
  "fall-arrest-harnesses": "photo-1504307651254-35680f356dfd",
  "fire-safety-equipment": "photo-1558618666-fcd25c85cd64",
  "first-aid-emergency": "photo-1603398938378-e54eab446dde",
  "road-traffic-safety": "photo-1515162816999-a0c47dc192f7",
  "gas-detection-monitoring": "photo-1581092580497-e0d23cbdf1dc",
  "lockout-tagout": "photo-1581092160562-40aa08e78837",
  "electrical-safety": "photo-1621905252507-b35492cc74b4",
  "chemical-protection": "photo-1582719471384-894fbb16e074",
  "spill-control-containment": "photo-1581093588401-fbb62a02f120",
  lanyards: "photo-1581092160562-40aa08e78837",
  "anchor-points": "photo-1581092580497-e0d23cbdf1dc",
  "safety-netting": "photo-1503387762-592deb58ef4e",
  gloves: "photo-1581092334651-ddf26d9a09d0",
  "eye-protection": "photo-1581092160607-ee22621dd758",
  "site-signage": "photo-1504307651254-35680f356dfd",
};

const inrNumberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Split a numeric price into Indian-grouped whole rupees and two decimal digits. */
export function formatPriceParts(value: number) {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = inrNumberFormatter.format(safe);
  const [whole, fraction = "00"] = formatted.split(".");
  return { whole, fraction };
}

/** Format a numeric price as an INR currency string (e.g. ₹1,299.00). */
export function formatINR(value: number) {
  const { whole, fraction } = formatPriceParts(value);
  return `₹${whole}.${fraction}`;
}

/** Resolve a category banner/thumbnail image, falling back to curated site photography. */
export function getCategoryImage(slug: string, customImage?: string, width = 800) {
  if (customImage) return customImage;
  const photo = CATEGORY_PHOTOS[slug] ?? "photo-1541888946425-d81bb19240f5";
  return `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=${width}&q=80`;
}

/** Generate a clean URL slug from a name or label. */
export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
