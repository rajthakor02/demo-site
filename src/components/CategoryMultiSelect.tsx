"use client";
import { useMemo, useState } from "react";

export type CategoryOption = {
  _id: string;
  name: string;
  slug: string;
  parentCategory?: string;
  isActive?: boolean;
  subcategories?: CategoryOption[];
};

export default function CategoryMultiSelect({
  categories,
  categoryIds,
  subcategoryIds,
  onChange,
}: {
  categories: CategoryOption[];
  categoryIds: string[];
  subcategoryIds: string[];
  onChange: (categoryIds: string[], subcategoryIds: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [subQuery, setSubQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);

  const parents = useMemo(() => categories.filter(category => !category.parentCategory), [categories]);
  const selectedParents = parents.filter(category => categoryIds.includes(category._id));
  const subcategories = categories.filter(
    category => category.parentCategory && categoryIds.includes(category.parentCategory)
  );
  const selectedSubs = subcategories.filter(category => subcategoryIds.includes(category._id));

  const matchingParents = parents.filter(
    category =>
      category.isActive !== false &&
      !categoryIds.includes(category._id) &&
      `${category.name} ${category.slug}`.toLowerCase().includes(query.toLowerCase())
  );

  const matchingSubs = subcategories.filter(
    category =>
      category.isActive !== false &&
      !subcategoryIds.includes(category._id) &&
      `${category.name} ${category.slug}`.toLowerCase().includes(subQuery.toLowerCase())
  );

  function addCategory(category: CategoryOption) {
    onChange([...categoryIds, category._id], subcategoryIds);
    setQuery("");
  }

  function removeCategory(category: CategoryOption) {
    const remaining = categoryIds.filter(id => id !== category._id);
    const validSubIds = subcategories
      .filter(sub => remaining.includes(sub.parentCategory ?? ""))
      .map(sub => sub._id);
    onChange(
      remaining,
      subcategoryIds.filter(id => validSubIds.includes(id))
    );
  }

  return (
    <div className="ns-multiselect wide">
      <div className="ns-multiselect-label">
        <strong>
          Categories (Multiple) <span>*</span>
        </strong>
        <small>Assign one or more active categories from MongoDB.</small>
      </div>

      <div className="ns-chip-list">
        {selectedParents.map(category => (
          <span
            className={`ns-chip ${category.isActive === false ? "is-inactive" : ""}`}
            key={category._id}
          >
            {category.name}
            {category.isActive === false && <small>Inactive</small>}
            <button type="button" aria-label={`Remove ${category.name}`} onClick={() => removeCategory(category)}>
              ×
            </button>
          </span>
        ))}
        {!selectedParents.length && <span className="muted">No categories selected.</span>}
      </div>

      <div className="ns-picker-box">
        <input
          value={query}
          onChange={event => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 140)}
          placeholder="Search categories..."
          aria-label="Search categories"
          aria-expanded={open}
        />
        {open && (
          <div className="ns-picker-dropdown" role="listbox" aria-label="Available categories">
            {matchingParents.length ? (
              matchingParents.slice(0, 12).map(category => (
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  key={category._id}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => addCategory(category)}
                >
                  <span>{category.name}</span>
                  <small>{category.slug}</small>
                </button>
              ))
            ) : (
              <span className="ns-picker-empty">No matching active categories.</span>
            )}
          </div>
        )}
      </div>

      {selectedParents.length > 0 && (
        <div className="ns-subpicker-box">
          <div className="ns-multiselect-label">
            <strong>Subcategories</strong>
            <small>Dynamic options filtered by your selected parent categories.</small>
          </div>
          <div className="ns-chip-list">
            {selectedSubs.map(category => (
              <span
                className={`ns-chip ns-chip-sub ${category.isActive === false ? "is-inactive" : ""}`}
                key={category._id}
              >
                {category.name}
                <button
                  type="button"
                  aria-label={`Remove ${category.name}`}
                  onClick={() =>
                    onChange(
                      categoryIds,
                      subcategoryIds.filter(id => id !== category._id)
                    )
                  }
                >
                  ×
                </button>
              </span>
            ))}
            {!selectedSubs.length && <span className="muted">No subcategories selected.</span>}
          </div>

          <div className="ns-picker-box">
            <input
              value={subQuery}
              onChange={event => {
                setSubQuery(event.target.value);
                setSubOpen(true);
              }}
              onFocus={() => setSubOpen(true)}
              onBlur={() => setTimeout(() => setSubOpen(false), 140)}
              placeholder="Search subcategories..."
              aria-label="Search subcategories"
              aria-expanded={subOpen}
            />
            {subOpen && (
              <div className="ns-picker-dropdown" role="listbox" aria-label="Available subcategories">
                {matchingSubs.length ? (
                  matchingSubs.slice(0, 12).map(category => (
                    <button
                      type="button"
                      role="option"
                      aria-selected="false"
                      key={category._id}
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => {
                        onChange(categoryIds, [...subcategoryIds, category._id]);
                        setSubQuery("");
                      }}
                    >
                      <span>{category.name}</span>
                      <small>{parents.find(parent => parent._id === category.parentCategory)?.name}</small>
                    </button>
                  ))
                ) : (
                  <span className="ns-picker-empty">No matching subcategories.</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
