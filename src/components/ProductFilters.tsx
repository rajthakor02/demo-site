"use client";
import { useEffect, useMemo, useState } from "react";

type FilterCategory = {
  _id: string;
  name: string;
  slug: string;
  productCount?: number;
  subcategories?: Array<{ _id: string; name: string; slug: string; productCount?: number }>;
};

const CERT_OPTIONS = ["EN 397", "EN 361", "EN 388", "EN 166", "ANSI"];

export default function ProductFilters({
  categories,
  initialCategories = [],
  initialSubcategories = [],
  q = "",
  certification = "",
  minPrice = "",
  maxPrice = "",
  availability = "",
  sort = "featured",
  action = "/products",
  hideDepartmentPicker = false,
}: {
  categories: FilterCategory[];
  initialCategories?: string[];
  initialSubcategories?: string[];
  q?: string;
  certification?: string;
  minPrice?: string;
  maxPrice?: string;
  availability?: string;
  sort?: string;
  action?: string;
  hideDepartmentPicker?: boolean;
}) {
  const [selectedCategories, setSelectedCategories] = useState(initialCategories);
  const [selectedSubs, setSelectedSubs] = useState(initialSubcategories);
  const [certValue, setCertValue] = useState(certification);
  const [availValue, setAvailValue] = useState(availability);
  const [showAllCats, setShowAllCats] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const initialCategoriesKey = initialCategories.join(",");
  const initialSubsKey = initialSubcategories.join(",");

  useEffect(() => {
    setSelectedCategories(initialCategoriesKey ? initialCategoriesKey.split(",") : []);
  }, [initialCategoriesKey]);

  useEffect(() => {
    setSelectedSubs(initialSubsKey ? initialSubsKey.split(",") : []);
  }, [initialSubsKey]);

  useEffect(() => {
    setCertValue(certification);
  }, [certification]);

  useEffect(() => {
    setAvailValue(availability);
  }, [availability]);

  const selectedCategoryRows = categories.filter(category => selectedCategories.includes(category.slug));
  const availableSubs = selectedCategoryRows.flatMap(category => category.subcategories ?? []);
  const visibleCategories = useMemo(
    () => (showAllCats ? categories : categories.slice(0, 6)),
    [categories, showAllCats]
  );

  function toggleCategory(slug: string) {
    const next = selectedCategories.includes(slug)
      ? selectedCategories.filter(value => value !== slug)
      : [...selectedCategories, slug];
    const available = categories
      .filter(category => next.includes(category.slug))
      .flatMap(category => category.subcategories ?? [])
      .map(sub => sub.slug);
    setSelectedCategories(next);
    setSelectedSubs(selectedSubs.filter(value => available.includes(value)));
  }

  return (
    <aside className="ns-filter-sidebar" aria-label="Product filters">
      <div className="ns-filter-head">
        <h2>Filters</h2>
        <button
          type="button"
          className="ns-mobile-filter-btn"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(open => !open)}
        >
          {mobileOpen ? "Hide Filters −" : "Show Filters +"}
        </button>
      </div>

      <form className={`ns-filter-form ${mobileOpen ? "is-open" : ""}`} action={`${action}#catalog`} method="get">
        <input type="hidden" name="categories" value={selectedCategories.join(",")} />
        <input type="hidden" name="subcategories" value={selectedSubs.join(",")} />
        {sort && sort !== "featured" && <input type="hidden" name="sort" value={sort} />}

        <div className="ns-filter-group">
          <label className="ns-filter-label" htmlFor="filter-q">
            Search
          </label>
          <input
            id="filter-q"
            name="q"
            defaultValue={q}
            placeholder="Keyword or SKU..."
            className="ns-input"
          />
        </div>

        {!hideDepartmentPicker && (
          <div className="ns-filter-group">
            <h3>Categories</h3>
            <div className="ns-check-list">
              {visibleCategories.map(category => (
                <label key={category._id} className="ns-check-item">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(category.slug)}
                    onChange={() => toggleCategory(category.slug)}
                  />
                  <span>{category.name}</span>
                  <small>({category.productCount ?? 0})</small>
                </label>
              ))}
            </div>
            {categories.length > 6 && (
              <button
                type="button"
                className="ns-text-btn"
                onClick={() => setShowAllCats(current => !current)}
              >
                {showAllCats ? "− Show less" : `+ Show all (${categories.length})`}
              </button>
            )}
          </div>
        )}

        {availableSubs.length > 0 && (
          <div className="ns-filter-group">
            <h3>Subcategories</h3>
            <div className="ns-check-list">
              {availableSubs.map(sub => (
                <label key={sub._id} className="ns-check-item">
                  <input
                    type="checkbox"
                    checked={selectedSubs.includes(sub.slug)}
                    onChange={() =>
                      setSelectedSubs(current =>
                        current.includes(sub.slug)
                          ? current.filter(value => value !== sub.slug)
                          : [...current, sub.slug]
                      )
                    }
                  />
                  <span>{sub.name}</span>
                  <small>({sub.productCount ?? 0})</small>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="ns-filter-group">
          <h3>Price Range (₹)</h3>
          <div className="ns-price-pair">
            <input
              aria-label="Minimum price in INR"
              name="minPrice"
              type="number"
              min="0"
              step="1"
              defaultValue={minPrice}
              placeholder="Min ₹"
              className="ns-input"
            />
            <span>–</span>
            <input
              aria-label="Maximum price in INR"
              name="maxPrice"
              type="number"
              min="0"
              step="1"
              defaultValue={maxPrice}
              placeholder="Max ₹"
              className="ns-input"
            />
          </div>
        </div>

        <div className="ns-filter-group">
          <h3>Availability</h3>
          <select
            aria-label="Availability filter"
            name="availability"
            value={availValue}
            onChange={event => setAvailValue(event.target.value)}
            className="ns-input"
          >
            <option value="">All items</option>
            <option value="in-stock">In stock only</option>
            <option value="out-of-stock">Out of stock</option>
            <option value="discontinued">Discontinued</option>
          </select>
        </div>

        <div className="ns-filter-group">
          <h3>Certifications</h3>
          <input
            aria-label="Filter by certification"
            name="certification"
            value={certValue}
            onChange={event => setCertValue(event.target.value)}
            placeholder="e.g. EN 397, ANSI"
            className="ns-input"
          />
          <div className="ns-chip-presets">
            {CERT_OPTIONS.map(cert => (
              <button
                key={cert}
                type="button"
                className={`ns-preset-chip ${certValue.toLowerCase() === cert.toLowerCase() ? "is-active" : ""}`}
                onClick={() => setCertValue(current => (current === cert ? "" : cert))}
              >
                {cert}
              </button>
            ))}
          </div>
        </div>

        <div className="ns-filter-actions">
          <button type="submit" className="ns-btn ns-btn-primary ns-btn-block">
            Apply Filters
          </button>
          <a className="ns-btn ns-btn-outline ns-btn-block" href={`${action}#catalog`}>
            Clear Filters
          </a>
        </div>
      </form>
    </aside>
  );
}
