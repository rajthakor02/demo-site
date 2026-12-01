"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import CategoryMultiSelect, { type CategoryOption } from "@/components/CategoryMultiSelect";
import { formatINR, slugify } from "@/lib/format";
import { notifyToast } from "@/lib/toast";

type ProductStatus = "active" | "draft" | "discontinued";
type SpecRow = { key: string; value: string };

type ProductRow = {
  _id?: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  categoryName: string;
  categoryIds: string[];
  subcategoryIds: string[];
  price: number;
  currency: string;
  stock: number;
  status: ProductStatus;
  certifications: string[];
  requiresCertification: boolean;
  specifications: Record<string, string>;
  imageUrl: string;
  images: string[];
};

const BLANK_PRODUCT: ProductRow = {
  sku: "",
  name: "",
  slug: "",
  description: "",
  categoryId: "",
  categoryName: "",
  categoryIds: [],
  subcategoryIds: [],
  price: 0,
  currency: "INR",
  stock: 0,
  status: "active",
  certifications: [],
  requiresCertification: false,
  specifications: {},
  imageUrl: "",
  images: [],
};

const PAGE_SIZE = 10;

export default function AdminProductsClient() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<ProductRow>(BLANK_PRODUCT);
  const [slugTouched, setSlugTouched] = useState(false);
  const [certText, setCertText] = useState("");
  const [specRows, setSpecRows] = useState<SpecRow[]>([{ key: "", value: "" }]);
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    try {
      const [productRes, catRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories?includeInactive=true"),
      ]);
      const [productJson, catJson] = await Promise.all([productRes.json(), catRes.json()]);
      if (!productRes.ok || !catRes.ok) {
        throw new Error(productJson.error?.message ?? catJson.error?.message ?? "Could not load products.");
      }
      const rows: CategoryOption[] = catJson.data ?? [];
      setCategories(rows);
      setProducts(
        (productJson.data ?? []).map((item: ProductRow) => ({
          ...item,
          categoryIds: item.categoryIds?.length
            ? item.categoryIds
            : rows.filter(c => !c.parentCategory && c.slug === item.categoryId).map(c => c._id),
          subcategoryIds: item.subcategoryIds ?? [],
          images: item.images?.length ? item.images : item.imageUrl ? [item.imageUrl] : [],
        }))
      );
      setLoadError("");
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const topCategories = useMemo(
    () => categories.filter(cat => !cat.parentCategory),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter(item => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (categoryFilter && !item.categoryIds.includes(categoryFilter) && item.categoryId !== categoryFilter) {
        return false;
      }
      if (q && !`${item.name} ${item.sku} ${item.slug} ${item.categoryName}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function openCreate() {
    setForm(BLANK_PRODUCT);
    setSlugTouched(false);
    setCertText("");
    setSpecRows([{ key: "", value: "" }]);
    setFormError("");
    setDrawerOpen(true);
  }

  function openEdit(product: ProductRow) {
    const entries = Object.entries(product.specifications ?? {}).map(([key, value]) => ({
      key,
      value: String(value),
    }));
    setForm({
      ...BLANK_PRODUCT,
      ...product,
      imageUrl: product.imageUrl || product.images?.[0] || "",
      images: product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : [],
    });
    setSlugTouched(true);
    setCertText((product.certifications ?? []).join(", "));
    setSpecRows(entries.length ? entries : [{ key: "", value: "" }]);
    setFormError("");
    setDrawerOpen(true);
  }

  async function uploadPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFormError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.set("image", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Photo upload failed.");
      const uploadedUrl = String(result.data.imageUrl);
      setForm(current => {
        const nextImages = [...current.images, uploadedUrl].slice(0, 8);
        return { ...current, imageUrl: current.imageUrl || uploadedUrl, images: nextImages };
      });
      notifyToast("Image uploaded. Save product to publish.", "info");
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Photo upload failed.";
      setFormError(msg);
      notifyToast(msg, "error");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function removeImage(url: string) {
    setForm(current => {
      const remaining = current.images.filter(img => img !== url);
      return {
        ...current,
        images: remaining,
        imageUrl: current.imageUrl === url ? remaining[0] ?? "" : current.imageUrl,
      };
    });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!form.categoryIds.length) {
      setFormError("Select at least one product category.");
      return;
    }
    setSaving(true);
    const primary = categories.find(c => c._id === form.categoryIds[0]);
    const specifications: Record<string, string> = {};
    for (const row of specRows) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) specifications[k] = v;
    }
    const certifications = certText
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);

    const payload = {
      ...form,
      categoryId: primary?.slug ?? form.categoryId,
      categoryName: primary?.name ?? form.categoryName,
      price: Number(form.price),
      stock: Number(form.stock),
      certifications,
      specifications,
      imageUrl: form.imageUrl || form.images[0] || "",
      images: form.images,
    };

    try {
      const response = await fetch(form._id ? `/api/products/${form._id}` : "/api/products", {
        method: form._id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save product.");
      notifyToast(form._id ? "Product updated." : "Product created.", "success");
      setDrawerOpen(false);
      await refresh();
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Could not save product.";
      setFormError(msg);
      notifyToast(msg, "error");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete?._id) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/products/${pendingDelete._id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete product.");
      notifyToast(`Deleted ${pendingDelete.name}.`, "info");
      setPendingDelete(null);
      await refresh();
    } catch (cause) {
      notifyToast(cause instanceof Error ? cause.message : "Could not delete product.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">CATALOG OPERATIONS</span>
          <h1>Products</h1>
          <p className="muted">Add, edit, delete, and assign products across multiple categories and subcategories.</p>
        </div>
        <button type="button" className="ns-btn ns-btn-primary" onClick={openCreate}>
          + Add Product
        </button>
      </div>

      {loadError && (
        <div className="ns-error-banner" role="alert">
          {loadError}
        </div>
      )}

      <section className="ns-admin-panel">
        <div className="ns-table-toolbar">
          <input
            type="search"
            className="ns-input"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={event => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          <select
            className="ns-input"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={event => {
              setCategoryFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {topCategories.map(cat => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            className="ns-input"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={event => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="discontinued">Discontinued</option>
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
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Categories</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map(product => (
                    <tr key={product._id}>
                      <td>
                        <div className="ns-table-product">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt="" />
                          ) : (
                            <span className="ns-table-thumb-placeholder">NS</span>
                          )}
                          <div>
                            <strong>{product.name}</strong>
                            <small className="ns-cell-sub">{product.slug}</small>
                          </div>
                        </div>
                      </td>
                      <td>{product.sku}</td>
                      <td>
                        <div className="ns-table-chips">
                          {product.categoryIds.map(id => {
                            const cat = categories.find(c => c._id === id);
                            return cat ? (
                              <span key={id} className="ns-mini-chip">
                                {cat.name}
                              </span>
                            ) : null;
                          })}
                          {!product.categoryIds.length && <span className="ns-mini-chip">{product.categoryName}</span>}
                        </div>
                      </td>
                      <td>{formatINR(product.price)}</td>
                      <td>{product.stock}</td>
                      <td>
                        <span
                          className={`ns-status-pill ${
                            product.status === "active"
                              ? "is-ok"
                              : product.status === "draft"
                                ? "is-warn"
                                : "is-muted"
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td>
                        <div className="ns-row-actions">
                          <button type="button" onClick={() => openEdit(product)}>
                            Edit
                          </button>
                          <button type="button" className="is-danger" onClick={() => setPendingDelete(product)}>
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
                  Page {currentPage} of {totalPages} ({filtered.length} products)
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
          <div className="ns-table-empty">No products match your search or filters.</div>
        )}
      </section>

      {drawerOpen && (
        <div className="ns-drawer-backdrop" role="presentation" onClick={() => setDrawerOpen(false)}>
          <aside
            className="ns-admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={form._id ? "Edit product" : "Add new product"}
            onClick={event => event.stopPropagation()}
          >
            <div className="ns-admin-drawer-head">
              <h2>{form._id ? "Edit Product" : "Add New Product"}</h2>
              <button type="button" aria-label="Close drawer" onClick={() => setDrawerOpen(false)}>
                ×
              </button>
            </div>

            <form className="ns-admin-drawer-form" onSubmit={save}>
              <div className="ns-form-grid">
                <label className="wide">
                  Product Name *
                  <input
                    required
                    value={form.name}
                    onChange={event => {
                      const val = event.target.value;
                      setForm(current => ({
                        ...current,
                        name: val,
                        slug: slugTouched ? current.slug : slugify(val),
                      }));
                    }}
                  />
                </label>

                <label>
                  SKU *
                  <input
                    required
                    value={form.sku}
                    onChange={event => setForm(current => ({ ...current, sku: event.target.value }))}
                  />
                </label>

                <label>
                  Slug *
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

                <label>
                  Price (INR ₹) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={event => setForm(current => ({ ...current, price: Number(event.target.value) }))}
                  />
                </label>

                <label>
                  Stock Quantity *
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={event => setForm(current => ({ ...current, stock: Number(event.target.value) }))}
                  />
                </label>

                <label className="wide">
                  Status
                  <select
                    value={form.status}
                    onChange={event =>
                      setForm(current => ({ ...current, status: event.target.value as ProductStatus }))
                    }
                  >
                    <option value="active">Active (Visible to customers)</option>
                    <option value="draft">Draft (Hidden from storefront)</option>
                    <option value="discontinued">Discontinued (Visible, not orderable)</option>
                  </select>
                </label>

                <CategoryMultiSelect
                  categories={categories}
                  categoryIds={form.categoryIds}
                  subcategoryIds={form.subcategoryIds}
                  onChange={(categoryIds, subcategoryIds) =>
                    setForm(current => ({ ...current, categoryIds, subcategoryIds }))
                  }
                />

                <label className="wide">
                  Description *
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    value={form.description}
                    onChange={event => setForm(current => ({ ...current, description: event.target.value }))}
                  />
                </label>

                <label className="wide">
                  Certifications (comma separated)
                  <input
                    value={certText}
                    onChange={event => setCertText(event.target.value)}
                    placeholder="e.g. EN 397, ANSI Z89.1"
                  />
                </label>

                <label className="wide ns-checkbox-inline">
                  <input
                    type="checkbox"
                    checked={form.requiresCertification}
                    onChange={event =>
                      setForm(current => ({ ...current, requiresCertification: event.target.checked }))
                    }
                  />
                  <span>Product requires certification information</span>
                </label>

                <div className="wide ns-spec-editor">
                  <div className="ns-spec-editor-head">
                    <strong>Technical Specifications</strong>
                    <button
                      type="button"
                      className="ns-text-btn"
                      onClick={() => setSpecRows(rows => [...rows, { key: "", value: "" }])}
                    >
                      + Add Spec Row
                    </button>
                  </div>
                  {specRows.map((row, idx) => (
                    <div key={idx} className="ns-spec-row">
                      <input
                        placeholder="Property (e.g. Material)"
                        value={row.key}
                        onChange={event =>
                          setSpecRows(rows =>
                            rows.map((item, i) => (i === idx ? { ...item, key: event.target.value } : item))
                          )
                        }
                      />
                      <input
                        placeholder="Value (e.g. HDPE)"
                        value={row.value}
                        onChange={event =>
                          setSpecRows(rows =>
                            rows.map((item, i) => (i === idx ? { ...item, value: event.target.value } : item))
                          )
                        }
                      />
                      <button
                        type="button"
                        aria-label="Remove specification row"
                        onClick={() => setSpecRows(rows => rows.filter((_, i) => i !== idx))}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <div className="wide ns-upload-box">
                  <strong>Product Images</strong>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={uploadPhoto}
                  />
                  <small className="muted">Upload JPG, PNG, or WebP (max 5 MB, up to 8 images).</small>
                  {uploading && <span className="muted">Uploading image…</span>}
                  {form.images.length > 0 && (
                    <div className="ns-upload-gallery">
                      {form.images.map(url => (
                        <div key={url} className={`ns-upload-thumb ${form.imageUrl === url ? "is-primary" : ""}`}>
                          <img src={url} alt="Product upload" />
                          <div className="ns-upload-thumb-actions">
                            <button
                              type="button"
                              onClick={() => setForm(current => ({ ...current, imageUrl: url }))}
                            >
                              {form.imageUrl === url ? "Primary" : "Set Primary"}
                            </button>
                            <button type="button" onClick={() => removeImage(url)}>
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {formError && (
                <div className="ns-error-banner" role="alert">
                  {formError}
                </div>
              )}

              <div className="ns-drawer-footer">
                <button type="button" className="ns-btn ns-btn-outline" onClick={() => setDrawerOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="ns-btn ns-btn-primary" disabled={saving || uploading}>
                  {saving ? "Saving…" : "Save Product"}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {pendingDelete && (
        <div className="ns-dialog-backdrop" role="presentation" onClick={() => setPendingDelete(null)}>
          <section className="ns-dialog" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <span className="eyebrow">CONFIRM DELETION</span>
            <h2>Delete {pendingDelete.name}?</h2>
            <p className="muted">
              SKU {pendingDelete.sku} will be permanently removed from the catalog. Past orders retain their snapshot.
            </p>
            <div className="ns-dialog-actions">
              <button type="button" className="ns-btn ns-btn-outline" onClick={() => setPendingDelete(null)}>
                Cancel
              </button>
              <button type="button" className="ns-btn ns-btn-danger" disabled={deleting} onClick={confirmDelete}>
                {deleting ? "Deleting…" : "Confirm Delete"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
