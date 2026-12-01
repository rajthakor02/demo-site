"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { slugify } from "@/lib/format";
import { notifyToast } from "@/lib/toast";

type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  parentCategory?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: string;
  productCount: number;
};

type FormState = {
  name: string;
  slug: string;
  description: string;
  image: string;
  parentCategory: string;
  isActive: boolean;
  displayOrder: number;
};

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  description: "",
  image: "",
  parentCategory: "",
  isActive: true,
  displayOrder: 0,
};

const PAGE_SIZE = 16;

export default function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "root" | "sub">("all");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    try {
      const response = await fetch("/api/categories?includeInactive=true");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not load categories.");
      setCategories(result.data ?? []);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const topLevel = useMemo(
    () =>
      categories
        .filter(category => !category.parentCategory)
        .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return categories.filter(category => {
      if (typeFilter === "root" && category.parentCategory) return false;
      if (typeFilter === "sub" && !category.parentCategory) return false;
      if (q && !`${category.name} ${category.slug} ${category.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [categories, search, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const childrenOfPending = pendingDelete
    ? categories.filter(category => category.parentCategory === pendingDelete._id)
    : [];

  const replacementOptions = pendingDelete
    ? categories.filter(
        category =>
          category._id !== pendingDelete._id &&
          category.isActive &&
          (pendingDelete.parentCategory
            ? category.parentCategory === pendingDelete.parentCategory
            : !category.parentCategory)
      )
    : [];

  function openCreate(parentId = "") {
    setEditingId("");
    setSlugTouched(false);
    setError("");
    setForm({ ...EMPTY_FORM, parentCategory: parentId });
    setDrawerOpen(true);
  }

  function startEdit(category: Category) {
    setEditingId(category._id);
    setSlugTouched(true);
    setError("");
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      image: category.image ?? "",
      parentCategory: category.parentCategory ?? "",
      isActive: category.isActive !== false,
      displayOrder: Number(category.displayOrder ?? 0),
    });
    setDrawerOpen(true);
  }

  async function uploadImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.set("image", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Category image upload failed.");
      setForm(current => ({ ...current, image: result.data.imageUrl }));
      notifyToast("Category image uploaded.", "info");
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Category image upload failed.";
      setError(msg);
      notifyToast(msg, "error");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(editingId ? `/api/categories/${editingId}` : "/api/categories", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save category.");
      notifyToast(editingId ? "Category updated." : "Category created.", "success");
      setDrawerOpen(false);
      await refresh();
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Could not save category.";
      setError(msg);
      notifyToast(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(category: Category) {
    setError("");
    const response = await fetch(`/api/categories/${category._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: category.name,
        slug: category.slug,
        description: category.description ?? "",
        image: category.image ?? "",
        parentCategory: category.parentCategory ?? "",
        isActive: !category.isActive,
        displayOrder: category.displayOrder ?? 0,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      const msg = result.error?.message ?? "Could not update category status.";
      setError(msg);
      notifyToast(msg, "error");
      return;
    }
    notifyToast(`${category.name} ${category.isActive ? "deactivated" : "activated"}.`, "success");
    await refresh();
  }

  async function removeCategory() {
    if (!pendingDelete) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/categories/${pendingDelete._id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reassignTo }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete category.");
      notifyToast(
        `${pendingDelete.name} deleted.${
          result.data.reassignedProducts ? ` ${result.data.reassignedProducts} product(s) reassigned.` : ""
        }`,
        "info"
      );
      setPendingDelete(null);
      setReassignTo("");
      await refresh();
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Could not delete category.";
      setError(msg);
      notifyToast(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">CATALOG STRUCTURE</span>
          <h1>Product Categories</h1>
          <p className="muted">Manage active categories, subcategories, display ordering, and product assignments.</p>
        </div>
        <button type="button" className="ns-btn ns-btn-primary" onClick={() => openCreate("")}>
          + Add Category
        </button>
      </div>

      {error && !drawerOpen && !pendingDelete && (
        <div className="ns-error-banner" role="alert">
          {error}
        </div>
      )}

      <section className="ns-admin-panel">
        <div className="ns-table-toolbar">
          <input
            type="search"
            className="ns-input"
            value={search}
            onChange={event => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search categories by name, slug, or description..."
          />
          <select
            className="ns-input"
            aria-label="Filter category hierarchy"
            value={typeFilter}
            onChange={event => {
              setTypeFilter(event.target.value as "all" | "root" | "sub");
              setPage(1);
            }}
          >
            <option value="all">All ({categories.length})</option>
            <option value="root">Top-Level Categories ({topLevel.length})</option>
            <option value="sub">Subcategories ({categories.length - topLevel.length})</option>
          </select>
        </div>

        {loading ? (
          <div className="ns-skeleton-card" />
        ) : paged.length ? (
          <>
            <div className="ns-table-wrap">
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Category Name</th>
                    <th>Slug</th>
                    <th>Products</th>
                    <th>Status</th>
                    <th>Order</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(category => (
                    <tr key={category._id} className={category.parentCategory ? "ns-subcat-row" : ""}>
                      <td>
                        {category.image ? (
                          <img className="ns-cat-thumb" src={category.image} alt="" />
                        ) : (
                          <span className="ns-table-thumb-placeholder">{category.name.slice(0, 1)}</span>
                        )}
                      </td>
                      <td>
                        <strong>
                          {category.parentCategory ? "↳ " : ""}
                          {category.name}
                        </strong>
                        <small className="ns-cell-sub">
                          {category.parentCategory
                            ? `Subcategory of ${
                                categories.find(parent => parent._id === category.parentCategory)?.name ?? "category"
                              }`
                            : "Top-level category"}
                        </small>
                      </td>
                      <td>{category.slug}</td>
                      <td>{category.productCount ?? 0}</td>
                      <td>
                        <span className={`ns-status-pill ${category.isActive ? "is-ok" : "is-muted"}`}>
                          {category.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>{category.displayOrder}</td>
                      <td>
                        <div className="ns-row-actions">
                          {!category.parentCategory && (
                            <button type="button" onClick={() => openCreate(category._id)}>
                              + Sub
                            </button>
                          )}
                          <button type="button" onClick={() => startEdit(category)}>
                            Edit
                          </button>
                          <button type="button" onClick={() => void toggleStatus(category)}>
                            {category.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            className="is-danger"
                            onClick={() => {
                              setPendingDelete(category);
                              setReassignTo("");
                              setError("");
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="ns-pagination">
                <span>
                  Page {currentPage} of {totalPages} ({filtered.length} entries)
                </span>
                <div>
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="ns-table-empty">No categories match your search.</div>
        )}
      </section>

      {drawerOpen && (
        <div className="ns-drawer-backdrop" role="presentation" onClick={() => setDrawerOpen(false)}>
          <aside
            className="ns-admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "Edit category" : "Add category"}
            onClick={event => event.stopPropagation()}
          >
            <div className="ns-admin-drawer-head">
              <h2>{editingId ? "Edit Category" : form.parentCategory ? "Add Subcategory" : "Add Category"}</h2>
              <button type="button" aria-label="Close drawer" onClick={() => setDrawerOpen(false)}>
                ×
              </button>
            </div>

            <form className="ns-admin-drawer-form" onSubmit={save}>
              <div className="ns-form-grid">
                <label className="wide">
                  Category Name *
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.name}
                    onChange={event =>
                      setForm(current => ({
                        ...current,
                        name: event.target.value,
                        slug: slugTouched ? current.slug : slugify(event.target.value),
                      }))
                    }
                  />
                </label>

                <label className="wide">
                  Unique Slug *
                  <input
                    required
                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                    value={form.slug}
                    onChange={event => {
                      setSlugTouched(true);
                      setForm(current => ({ ...current, slug: slugify(event.target.value) }));
                    }}
                  />
                </label>

                <label className="wide">
                  Parent Category
                  <select
                    value={form.parentCategory}
                    onChange={event => setForm(current => ({ ...current, parentCategory: event.target.value }))}
                  >
                    <option value="">Top-level category</option>
                    {topLevel
                      .filter(category => category._id !== editingId)
                      .map(category => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="wide">
                  Description
                  <textarea
                    maxLength={1000}
                    rows={3}
                    value={form.description}
                    onChange={event => setForm(current => ({ ...current, description: event.target.value }))}
                  />
                </label>

                <label>
                  Display Order
                  <input
                    type="number"
                    min="0"
                    value={form.displayOrder}
                    onChange={event => setForm(current => ({ ...current, displayOrder: Number(event.target.value) }))}
                  />
                </label>

                <label>
                  Status
                  <select
                    value={form.isActive ? "active" : "inactive"}
                    onChange={event => setForm(current => ({ ...current, isActive: event.target.value === "active" }))}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>

                <div className="wide ns-upload-box">
                  <strong>Category Image</strong>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={uploadImage}
                  />
                  <small className="muted">JPG, PNG, or WebP · up to 5 MB</small>
                  {uploading && <span className="muted">Uploading image…</span>}
                  {form.image && (
                    <div className="ns-upload-thumb">
                      <img src={form.image} alt="Category preview" />
                      <button type="button" onClick={() => setForm(current => ({ ...current, image: "" }))}>
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <div className="ns-error-banner" role="alert">
                  {error}
                </div>
              )}

              <div className="ns-drawer-footer">
                <button type="button" className="ns-btn ns-btn-outline" onClick={() => setDrawerOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="ns-btn ns-btn-primary" disabled={busy || uploading}>
                  {busy ? "Saving…" : editingId ? "Save Category" : "Create Category"}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {pendingDelete && (
        <div className="ns-dialog-backdrop" role="presentation" onClick={() => setPendingDelete(null)}>
          <section className="ns-dialog" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <span className="eyebrow">CONFIRM CATEGORY DELETION</span>
            <h2>Delete {pendingDelete.name}?</h2>
            {childrenOfPending.length > 0 ? (
              <p className="muted">
                This category has {childrenOfPending.length} subcategory/subcategories. Move or delete them before
                deleting the parent.
              </p>
            ) : (
              <>
                <p className="muted">
                  {pendingDelete.productCount
                    ? `${pendingDelete.productCount} product(s) use this category. Select an active replacement category to reassign them safely.`
                    : "This category is not assigned to any products."}
                </p>
                {pendingDelete.productCount > 0 && (
                  <label className="ns-dialog-field">
                    <span>Reassign products to</span>
                    <select
                      required
                      value={reassignTo}
                      onChange={event => setReassignTo(event.target.value)}
                    >
                      <option value="">Choose replacement category</option>
                      {replacementOptions.map(category => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </>
            )}

            {error && (
              <div className="ns-error-banner" role="alert">
                {error}
              </div>
            )}

            <div className="ns-dialog-actions">
              <button
                type="button"
                className="ns-btn ns-btn-outline"
                onClick={() => {
                  setPendingDelete(null);
                  setError("");
                }}
              >
                Cancel
              </button>
              {!childrenOfPending.length && (
                <button
                  type="button"
                  className="ns-btn ns-btn-danger"
                  disabled={busy || (Boolean(pendingDelete.productCount) && !reassignTo)}
                  onClick={() => void removeCategory()}
                >
                  {busy ? "Deleting…" : "Confirm Delete"}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
