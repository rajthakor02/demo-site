"use client";
import { useRouter } from "next/navigation";

export default function SortBar({
  action,
  sort,
  q,
  categories,
  subcategories,
  certification,
  minPrice,
  maxPrice,
  availability,
}: {
  action: string;
  sort: string;
  q?: string;
  categories?: string[];
  subcategories?: string[];
  certification?: string;
  minPrice?: string;
  maxPrice?: string;
  availability?: string;
}) {
  const router = useRouter();

  function onChange(value: string) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (categories?.length) params.set("categories", categories.join(","));
    if (subcategories?.length) params.set("subcategories", subcategories.join(","));
    if (certification) params.set("certification", certification);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (availability) params.set("availability", availability);
    if (value && value !== "featured") params.set("sort", value);
    const qs = params.toString();
    router.push(qs ? `${action}?${qs}#catalog` : `${action}#catalog`);
  }

  return (
    <div className="ns-sort-wrap">
      <label htmlFor="ns-sort-select">Sort by:</label>
      <select
        id="ns-sort-select"
        value={sort}
        onChange={event => onChange(event.target.value)}
      >
        <option value="featured">Featured</option>
        <option value="price-low">Price: Low to High</option>
        <option value="price-high">Price: High to Low</option>
        <option value="newest">Newest</option>
      </select>
    </div>
  );
}
