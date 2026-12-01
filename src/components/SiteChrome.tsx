"use client";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import CatalogImage from "@/components/CatalogImage";
import MotionController from "@/components/MotionController";
import { formatINR } from "@/lib/format";
import type { ToastTone } from "@/lib/toast";

type NavCategory = { _id: string; name: string; slug: string; description?: string; parentCategory?: string };
type SessionState = { authenticated: boolean; role: "user" | "admin" | null; name: string | null; cartCount: number };
type CartLine = {
  productId: string;
  sku?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  image?: string;
  unavailable: boolean;
};
type ToastItem = { id: number; message: string; tone: ToastTone };

const DEFAULT_SESSION: SessionState = { authenticated: false, role: null, name: null, cartCount: 0 };

function AdminNavIcon({ kind }: { kind: string }) {
  const paths: Record<string, string> = {
    dashboard: "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z",
    products: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Zm-9 5.5v-9L4 8m8 4.5 8-4.5",
    categories: "M4 6h16M4 12h10M4 18h14",
    orders: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6Zm0 0h12M16 10a4 4 0 0 1-8 0",
    customers: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm14 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    inventory: "M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7M3 7l9-4 9 4M12 12v7m-4-4h8",
    settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-2.1a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z",
  };
  return (
    <svg viewBox="0 0 24 24" className="ns-icon" aria-hidden="true">
      <path d={paths[kind] ?? paths.dashboard} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [megaOpen, setMegaOpen] = useState(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(false);
  const [categories, setCategories] = useState<NavCategory[]>([]);
  const [session, setSession] = useState<SessionState>(DEFAULT_SESSION);
  const [cartItems, setCartItems] = useState<CartLine[]>([]);
  const [cartSubtotal, setCartSubtotal] = useState(0);
  const [cartLoading, setCartLoading] = useState(false);
  const [badgePulse, setBadgePulse] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const megaCloseTimerRef = useRef<number | null>(null);

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminLogin = pathname === "/admin/login";

  const pushToast = useCallback((message: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.random();
    setToasts(current => [...current.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts(current => current.filter(item => item.id !== id));
    }, 2800);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json();
      if (result?.data) setSession(result.data);
    } catch {
      setSession(DEFAULT_SESSION);
    }
  }, []);

  const loadDrawerCart = useCallback(async () => {
    if (session.role !== "user") {
      setCartItems([]);
      setCartSubtotal(0);
      return;
    }
    setCartLoading(true);
    try {
      const response = await fetch("/api/cart", { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json();
      setCartItems(result.data?.items ?? []);
      setCartSubtotal(result.data?.subtotal ?? 0);
    } finally {
      setCartLoading(false);
    }
  }, [session.role]);

  useEffect(() => {
    fetch("/api/categories")
      .then(async response => {
        if (!response.ok) return;
        const result = await response.json();
        setCategories(result.data ?? []);
      })
      .catch(() => setCategories([]));
  }, [pathname]);

  useEffect(() => {
    void refreshSession();
  }, [pathname, refreshSession]);

  useEffect(() => {
    if (cartOpen) void loadDrawerCart();
  }, [cartOpen, loadDrawerCart]);

  useEffect(() => {
    const onCartUpdated = () => {
      void refreshSession();
      setBadgePulse(true);
      window.setTimeout(() => setBadgePulse(false), 380);
      if (cartOpen) void loadDrawerCart();
    };
    const onOpenCartDrawer = () => {
      setCartOpen(true);
      void loadDrawerCart();
    };
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; tone: ToastTone }>).detail;
      if (detail?.message) pushToast(detail.message, detail.tone ?? "info");
    };

    window.addEventListener("northstar:cart-updated", onCartUpdated);
    window.addEventListener("northstar:open-cart", onOpenCartDrawer);
    window.addEventListener("northstar:toast", onToast);
    return () => {
      window.removeEventListener("northstar:cart-updated", onCartUpdated);
      window.removeEventListener("northstar:open-cart", onOpenCartDrawer);
      window.removeEventListener("northstar:toast", onToast);
    };
  }, [cartOpen, loadDrawerCart, pushToast, refreshSession]);

  useEffect(() => {
    if (!cartOpen && !megaOpen && !searchOpen && !mobileNavOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCartOpen(false);
        setMegaOpen(false);
        setHoveredCatId(null);
        setSearchOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cartOpen, megaOpen, searchOpen, mobileNavOpen]);

  const topCategories = useMemo(
    () => categories.filter(category => !category.parentCategory),
    [categories]
  );

  const subcategoriesByParent = useMemo(() => {
    const map = new Map<string, NavCategory[]>();
    for (const category of categories) {
      if (!category.parentCategory) continue;
      const list = map.get(category.parentCategory) ?? [];
      list.push(category);
      map.set(category.parentCategory, list);
    }
    return map;
  }, [categories]);

  const hoveredCategory = useMemo(
    () => (hoveredCatId ? topCategories.find(category => category._id === hoveredCatId) ?? null : null),
    [hoveredCatId, topCategories]
  );

  const hoveredSubcategories = useMemo(
    () => (hoveredCategory ? subcategoriesByParent.get(hoveredCategory._id) ?? [] : []),
    [hoveredCategory, subcategoriesByParent]
  );

  const cancelMegaClose = useCallback(() => {
    if (megaCloseTimerRef.current !== null) {
      window.clearTimeout(megaCloseTimerRef.current);
      megaCloseTimerRef.current = null;
    }
  }, []);

  const openMegaMenu = useCallback(() => {
    cancelMegaClose();
    setMegaOpen(true);
    setSearchOpen(false);
  }, [cancelMegaClose]);

  const closeMegaNow = useCallback(() => {
    cancelMegaClose();
    setMegaOpen(false);
    setHoveredCatId(null);
  }, [cancelMegaClose]);

  const scheduleCloseMega = useCallback(() => {
    cancelMegaClose();
    megaCloseTimerRef.current = window.setTimeout(() => {
      setMegaOpen(false);
      setHoveredCatId(null);
      megaCloseTimerRef.current = null;
    }, 180);
  }, [cancelMegaClose]);

  useEffect(() => {
    return () => {
      if (megaCloseTimerRef.current !== null) {
        window.clearTimeout(megaCloseTimerRef.current);
      }
    };
  }, []);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = searchTerm.trim();
    setSearchOpen(false);
    setMobileNavOpen(false);
    router.push(term ? `/products?q=${encodeURIComponent(term)}#catalog` : "/products#catalog");
  }

  async function mutateDrawerCart(method: "PATCH" | "DELETE", item: CartLine, quantity?: number) {
    try {
      const url = method === "DELETE" ? `/api/cart?productId=${encodeURIComponent(item.productId)}` : "/api/cart";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(method === "DELETE" ? {} : { body: JSON.stringify({ productId: item.productId, quantity }) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not update cart.");
      setCartItems(result.data?.items ?? []);
      setCartSubtotal(result.data?.subtotal ?? 0);
      window.dispatchEvent(new Event("northstar:cart-updated"));
    } catch (cause) {
      pushToast(cause instanceof Error ? cause.message : "Could not update cart.", "error");
    }
  }

  async function adminLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  const toastViewport = (
    <div className="lm-toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map(toast => (
        <div key={toast.id} className={`lm-toast lm-toast-${toast.tone}`}>
          <span className="lm-toast-dot" aria-hidden="true">
            {toast.tone === "error" ? "!" : "✓"}
          </span>
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );

  if (isAdminLogin) {
    return (
      <div className="admin-login-shell">
        <header className="admin-login-bar">
          <a className="lm-admin-login-brand" href="/">
            <span className="lm-circle-logo lm-circle-logo-dark">N</span>
            <span>NORTHSTAR · ADMIN</span>
          </a>
          <a className="lm-link-underline" href="/">
            Return to storefront ↗
          </a>
        </header>
        <div className="admin-site">{children}</div>
        <footer className="admin-login-footer">NORTHSTAR SAFETY SUPPLY · OPERATIONS PORTAL</footer>
        {toastViewport}
      </div>
    );
  }

  if (isAdminRoute) {
    const adminLinks = [
      { href: "/admin", label: "Dashboard", icon: "dashboard", active: pathname === "/admin" },
      { href: "/admin/products", label: "Products", icon: "products", active: pathname.startsWith("/admin/products") },
      { href: "/admin/categories", label: "Categories", icon: "categories", active: pathname.startsWith("/admin/categories") },
      { href: "/admin/orders", label: "Orders", icon: "orders", active: pathname.startsWith("/admin/orders") },
      { href: "/admin/customers", label: "Customers", icon: "customers", active: pathname.startsWith("/admin/customers") },
      { href: "/admin/inventory", label: "Inventory", icon: "inventory", active: pathname.startsWith("/admin/inventory") },
      { href: "/admin/settings", label: "Settings", icon: "settings", active: pathname.startsWith("/admin/settings") },
    ];

    return (
      <div className="ns-admin-shell">
        {adminSidebarOpen && (
          <div className="ns-admin-backdrop" role="presentation" onClick={() => setAdminSidebarOpen(false)} />
        )}
        <aside className={`ns-admin-sidebar ${adminSidebarOpen ? "is-open" : ""}`} aria-label="Admin navigation">
          <div className="ns-admin-brand-row">
            <a className="ns-admin-brand" href="/admin">
              <span className="ns-admin-brand-mark">N</span>
              <span>
                NORTHSTAR<small>SAFETY OPERATIONS</small>
              </span>
            </a>
            <button
              type="button"
              className="ns-admin-close"
              aria-label="Close admin sidebar"
              onClick={() => setAdminSidebarOpen(false)}
            >
              ×
            </button>
          </div>

          <nav className="ns-admin-nav">
            {adminLinks.map(link => (
              <a
                key={link.href}
                href={link.href}
                className={link.active ? "is-active" : ""}
                onClick={() => setAdminSidebarOpen(false)}
              >
                <AdminNavIcon kind={link.icon} />
                <span>{link.label}</span>
              </a>
            ))}
          </nav>

          <div className="ns-admin-sidebar-foot">
            <a href="/" className="ns-admin-store-link">
              View Storefront ↗
            </a>
            <button type="button" className="ns-admin-logout" onClick={adminLogout}>
              Logout
            </button>
          </div>
        </aside>

        <div className="ns-admin-workspace">
          <header className="ns-admin-topbar">
            <button
              type="button"
              className="ns-admin-menu-btn"
              aria-label="Open admin menu"
              onClick={() => setAdminSidebarOpen(true)}
            >
              ☰
            </button>
            <div className="ns-admin-topbar-title">NORTHSTAR OPERATIONS CONSOLE</div>
            <div className="ns-admin-topbar-actions">
              <a href="/admin/products">Products</a>
              <a href="/admin/categories">Categories</a>
              <a href="/">Storefront ↗</a>
            </div>
          </header>
          <div className="ns-admin-main">{children}</div>
        </div>
        <MotionController />
        {toastViewport}
      </div>
    );
  }

  return (
    <div className="site-shell">
      <MotionController />
      <div className="lm-progress-track" aria-hidden="true">
        <div id="vg-scroll-progress" className="lm-progress-bar" />
      </div>

      {/* Floating Centered Black Pill Navigation */}
      <header className="lm-floating-header">
        <div className="lm-pill-nav">
          <div className="lm-pill-left">
            <Link href="/" className="lm-circle-logo" aria-label="Northstar Safety Supply home">
              <span>N</span>
            </Link>

            <nav className="lm-nav-links" aria-label="Main navigation">
              <Link
                href="/products"
                className={pathname === "/products" ? "is-active" : ""}
                onPointerEnter={event => {
                  if (event.pointerType === "mouse") closeMegaNow();
                }}
              >
                Products
              </Link>
              <button
                type="button"
                className={`lm-nav-btn ${pathname.startsWith("/categories") ? "is-active" : ""}`}
                aria-expanded={megaOpen}
                onPointerEnter={event => {
                  if (event.pointerType === "mouse") openMegaMenu();
                }}
                onPointerLeave={event => {
                  if (event.pointerType === "mouse") scheduleCloseMega();
                }}
                onClick={() => (megaOpen ? closeMegaNow() : openMegaMenu())}
              >
                Categories ▾
              </button>
              <Link
                href="/about"
                className={pathname === "/about" ? "is-active" : ""}
                onPointerEnter={event => {
                  if (event.pointerType === "mouse") closeMegaNow();
                }}
              >
                About
              </Link>
              <Link
                href="/contact"
                className={pathname === "/contact" ? "is-active" : ""}
                onPointerEnter={event => {
                  if (event.pointerType === "mouse") closeMegaNow();
                }}
              >
                Contact
              </Link>
            </nav>
          </div>

          <div className="lm-pill-right">
            <button
              type="button"
              className="lm-pill-icon-btn"
              aria-label="Search catalog"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen(open => !open);
                setMegaOpen(false);
              }}
            >
              ⌕
            </button>

            <Link
              href={session.authenticated ? (session.role === "admin" ? "/admin" : "/account") : "/login"}
              className="lm-pill-icon-btn"
              aria-label={session.name ? `Account: ${session.name}` : "Sign in"}
              title={session.name ? `Signed in as ${session.name}` : "Sign in"}
            >
              {session.name ? session.name.slice(0, 1).toUpperCase() : "☺"}
            </Link>

            <button
              type="button"
              className="lm-pill-cta"
              onClick={() => setCartOpen(true)}
              aria-label={`Open cart drawer (${session.cartCount} items)`}
            >
              <span>Cart</span>
              <span className={`lm-pill-count ${badgePulse ? "is-pulsing" : ""}`}>{session.cartCount}</span>
            </button>

            <button
              type="button"
              className="lm-mobile-menu-btn"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileNavOpen}
              onClick={() => {
                setMobileNavOpen(open => !open);
                setMegaOpen(false);
                setSearchOpen(false);
              }}
            >
              {mobileNavOpen ? "×" : "☰"}
            </button>
          </div>
        </div>

        {/* Search Popover */}
        {searchOpen && (
          <div className="lm-popover-card lm-search-popover">
            <form onSubmit={submitSearch} role="search" className="lm-search-form">
              <input
                autoFocus
                type="search"
                aria-label="Search safety equipment, SKUs, or EN/ANSI standards"
                value={searchTerm}
                onChange={event => setSearchTerm(event.target.value)}
                placeholder="Search safety helmets, SKU, or EN / ANSI standards..."
              />
              <button type="submit" className="ns-btn ns-btn-primary">
                Search
              </button>
            </form>
          </div>
        )}

        {/* Categories Hover Popover: Stage 1 shows categories; hovering a category reveals working subcategories */}
        {megaOpen && (
          <div className="lm-mega-anchor">
            <div
              className={`lm-popover-card lm-mega-popover ${hoveredCategory ? "has-subpanel" : "is-compact"}`}
              onPointerEnter={event => {
                if (event.pointerType === "mouse") cancelMegaClose();
              }}
              onPointerLeave={event => {
                if (event.pointerType === "mouse") scheduleCloseMega();
              }}
            >
              <div className="lm-mega-head">
                <div>
                  <span className="eyebrow">DYNAMIC SAFETY DEPARTMENTS</span>
                  <strong>Browse by Equipment Category</strong>
                </div>
                <Link href="/categories" onClick={closeMegaNow}>
                  View all {topCategories.length} categories →
                </Link>
              </div>

              <div className="lm-mega-split">
                <div className="lm-mega-cat-list" role="menu" aria-label="Equipment categories">
                  {topCategories.map(category => {
                    const subs = subcategoriesByParent.get(category._id) ?? [];
                    const isActive = hoveredCategory?._id === category._id;
                    return (
                      <Link
                        key={category._id}
                        href={`/categories/${category.slug}`}
                        className={`lm-mega-cat-item ${isActive ? "is-active" : ""}`}
                        onPointerEnter={event => {
                          if (event.pointerType === "mouse") setHoveredCatId(category._id);
                        }}
                        onFocus={() => setHoveredCatId(category._id)}
                        onClick={closeMegaNow}
                      >
                        <span>{category.name}</span>
                        <span className="lm-mega-cat-arrow" aria-hidden="true">
                          {subs.length > 0 ? "›" : "→"}
                        </span>
                      </Link>
                    );
                  })}
                </div>

                {hoveredCategory && (
                  <div className="lm-mega-sub-panel" aria-label={`${hoveredCategory.name} subcategories`}>
                    <div className="lm-mega-sub-head">
                      <span className="eyebrow">SUBCATEGORIES</span>
                      <strong>{hoveredCategory.name}</strong>
                      {hoveredCategory.description && <p>{hoveredCategory.description}</p>}
                    </div>

                    {hoveredSubcategories.length > 0 ? (
                      <div className="lm-mega-sub-grid">
                        {hoveredSubcategories.map(sub => (
                          <Link
                            key={sub._id}
                            href={`/categories/${hoveredCategory.slug}?subcategories=${encodeURIComponent(sub.slug)}#catalog`}
                            className="lm-mega-sub-link"
                            onClick={closeMegaNow}
                          >
                            <span>{sub.name}</span>
                            <span aria-hidden="true">→</span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="lm-mega-sub-empty">Browse all certified products in {hoveredCategory.name}.</p>
                    )}

                    <Link
                      href={`/categories/${hoveredCategory.slug}`}
                      className="lm-mega-sub-all"
                      onClick={closeMegaNow}
                    >
                      View all in {hoveredCategory.name} →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Nav Popover */}
        {mobileNavOpen && (
          <div className="lm-popover-card lm-mobile-popover">
            <form onSubmit={submitSearch} role="search" className="lm-search-form">
              <input
                type="search"
                aria-label="Search catalog"
                value={searchTerm}
                onChange={event => setSearchTerm(event.target.value)}
                placeholder="Search products or SKU..."
              />
              <button type="submit" className="ns-btn ns-btn-primary">
                Go
              </button>
            </form>
            <div className="lm-mobile-links">
              <Link href="/products" onClick={() => setMobileNavOpen(false)}>
                Products
              </Link>
              <Link href="/categories" onClick={() => setMobileNavOpen(false)}>
                Categories ({topCategories.length})
              </Link>
              <Link href="/about" onClick={() => setMobileNavOpen(false)}>
                About
              </Link>
              <Link href="/contact" onClick={() => setMobileNavOpen(false)}>
                Contact
              </Link>
              <Link
                href={session.authenticated ? "/account" : "/login"}
                onClick={() => setMobileNavOpen(false)}
              >
                {session.name ? `Account (${session.name})` : "Sign In"}
              </Link>
            </div>
          </div>
        )}
      </header>

      {children}

      {/* Slide-Over Cart Drawer */}
      <div
        className={`lm-drawer-backdrop ${cartOpen ? "is-open" : ""}`}
        aria-hidden={!cartOpen}
        onClick={() => setCartOpen(false)}
      />
      <aside
        className={`lm-cart-drawer ${cartOpen ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart drawer"
      >
        <div className="lm-drawer-head">
          <div>
            <h3>Shopping Cart</h3>
            <span>{session.authenticated ? `${session.cartCount} units selected` : "Sign in to manage cart"}</span>
          </div>
          <button type="button" aria-label="Close cart drawer" onClick={() => setCartOpen(false)}>
            ×
          </button>
        </div>

        <div className="lm-drawer-body">
          {session.role !== "user" ? (
            <div className="lm-drawer-empty">
              <p>Sign in to add safety gear, adjust quantities, and proceed to demo checkout.</p>
              <Link className="ns-btn ns-btn-primary ns-btn-block" href="/login?next=%2Fcart" onClick={() => setCartOpen(false)}>
                Sign In to Continue
              </Link>
              <Link className="ns-btn ns-btn-outline ns-btn-block" href="/register" onClick={() => setCartOpen(false)}>
                Create Account
              </Link>
            </div>
          ) : cartLoading ? (
            <div className="ns-skeleton-card" />
          ) : cartItems.length === 0 ? (
            <div className="lm-drawer-empty">
              <p>Your cart is empty. Browse certified PPE equipment to get started.</p>
              <Link className="ns-btn ns-btn-primary ns-btn-block" href="/products" onClick={() => setCartOpen(false)}>
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="lm-drawer-items">
              {cartItems.map(item => (
                <div key={item.productId} className="lm-drawer-item">
                  <div className="lm-drawer-thumb">
                    {item.image ? <CatalogImage src={item.image} alt={item.name} /> : <span>NS</span>}
                  </div>
                  <div className="lm-drawer-item-info">
                    <strong>{item.name}</strong>
                    <small>
                      {item.sku ? `${item.sku} · ` : ""}
                      {formatINR(item.unitPrice)} each
                    </small>
                    {item.unavailable && <span className="lm-drawer-alert">Stock unavailable</span>}
                    <div className="lm-drawer-qty-row">
                      <div className="ns-qty-stepper">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            item.quantity > 1
                              ? void mutateDrawerCart("PATCH", item, item.quantity - 1)
                              : void mutateDrawerCart("DELETE", item)
                          }
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= 99 || item.quantity >= item.stock}
                          onClick={() => void mutateDrawerCart("PATCH", item, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="lm-drawer-remove"
                        onClick={() => void mutateDrawerCart("DELETE", item)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="lm-drawer-line-total">{formatINR(item.unitPrice * item.quantity)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lm-drawer-foot">
          <div className="lm-drawer-total-row">
            <span>Subtotal</span>
            <strong>{formatINR(cartSubtotal)}</strong>
          </div>
          <div className="lm-drawer-foot-actions">
            <Link
              href="/checkout"
              className={`ns-btn ns-btn-primary ns-btn-block ${
                session.role !== "user" || !cartItems.length || cartItems.some(i => i.unavailable) ? "is-disabled" : ""
              }`}
              onClick={() => setCartOpen(false)}
            >
              Proceed to Checkout
            </Link>
            <Link href="/cart" className="ns-btn ns-btn-outline ns-btn-block" onClick={() => setCartOpen(false)}>
              View Full Cart
            </Link>
          </div>
        </div>
      </aside>

      {/* Rounded-Top Solid Black Footer (Lumio style) */}
      <footer className="lm-footer">
        <div className="lm-footer-inner">
          <div className="lm-footer-grid">
            <div className="lm-footer-brand">
              <div className="lm-footer-emblem">
                <span>N</span>
              </div>
              <p>
                Industrial safety equipment and PPE for modern worksite teams. Real catalog stock, listed standards, and
                transparent INR pricing.
              </p>
            </div>

            <div className="lm-footer-col">
              <h4>Catalog</h4>
              <Link href="/products">All Products</Link>
              <Link href="/categories">Departments</Link>
              <Link href="/products?availability=in-stock#catalog">In-Stock Items</Link>
              <Link href="/products?sort=newest#catalog">New Arrivals</Link>
            </div>

            <div className="lm-footer-col">
              <h4>Company</h4>
              <Link href="/about">About Northstar</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Use</Link>
            </div>

            <div className="lm-footer-col">
              <h4>Account &amp; Ops</h4>
              <Link href="/account">Account Overview</Link>
              <Link href="/cart">Shopping Cart</Link>
              <Link href="/login">Customer Sign In</Link>
              <Link href="/admin/login">Admin Console</Link>
            </div>
          </div>

          <div className="lm-footer-bottom">
            <p>© {new Date().getFullYear()} Northstar Safety Supply. Demo storefront · No real payment collected.</p>
            <div>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
              <Link href="/admin/login">Operations</Link>
            </div>
          </div>
        </div>
      </footer>

      {toastViewport}
    </div>
  );
}
