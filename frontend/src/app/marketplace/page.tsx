
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";
import { useAuth } from "@/context/AuthContext";
import {
  Store,
  Search,
  SlidersHorizontal,
  Plus,
  Package,
  Laptop,
  Palette,
  BookOpen,
  Wrench,
  ShoppingBag,
  Heart,
  ArrowRight,
  X,
  ExternalLink,
  ShieldCheck,
  Pencil,
  Trash2,
  Loader2,
  RefreshCw
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Listing = {
  id: string;
  title: string;
  description: string;
  category: string;
  type: string;
  unit: string;
  price: number;
  currency: string;
  contact: string;
  seller: string;
  university: string;
  profileImage: string;
  days: number;
  saved: boolean;
  mine: boolean;
  createdAt?: string;
};

const categories = [
  { name: "All Listings", value: "", icon: Store },
  { name: "Digital Products", value: "digital", icon: Laptop },
  { name: "Student Services", value: "services", icon: Wrench },
  { name: "Design & Creative", value: "design", icon: Palette },
  { name: "Books & Resources", value: "books", icon: BookOpen },
  { name: "Physical Products", value: "physical", icon: Package }
];

const categoryNames: Record<string, string> = {
  digital: "Digital Products",
  services: "Student Services",
  design: "Design & Creative",
  books: "Books & Resources",
  physical: "Physical Products"
};

const categoryValues: Record<string, string> = {
  "Digital Products": "digital",
  "Student Services": "services",
  "Design & Creative": "design",
  "Books & Resources": "books",
  "Physical Products": "physical"
};

const initialForm = {
  title: "",
  description: "",
  category: "Digital Products",
  type: "sell",
  unit: "day",
  price: "",
  currency: "INR",
  contact: ""
};

export default function MarketplacePage() {
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState("Explore Marketplace");
  const [category, setCategory] = useState("All Listings");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Newest First");

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const fetchListings = useCallback(async () => {
    if (!user) {
      setListings([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/marketplace`, {
        method: "GET",
        credentials: "include",
        cache: "no-store"
      });

      const data = await response.json();

      if (response.status === 401) {
        setError("Your session has expired. Please log in again.");
        setListings([]);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load listings.");
      }

      setListings(data.listings || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Marketplace."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchListings();
    }
  }, [authLoading, fetchListings]);

  const filteredListings = useMemo(() => {
    let results = listings.filter((listing) => {
      const matchesCategory =
        category === "All Listings" ||
        listing.category === categoryValues[category];

      const matchesSearch = [
        listing.title,
        listing.description,
        listing.category,
        listing.university,
        listing.seller
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesTab =
        tab === "Saved Listings"
          ? listing.saved
          : tab === "My Listings"
            ? listing.mine
            : true;

      return matchesCategory && matchesSearch && matchesTab;
    });

    if (sort === "Price: Low to High") {
      results = [...results].sort((a, b) => a.price - b.price);
    } else if (sort === "Price: High to Low") {
      results = [...results].sort((a, b) => b.price - a.price);
    } else {
      results = [...results].sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return results;
  }, [listings, category, search, sort, tab]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setNotice("");
    setError("");
    setShowForm(true);
  };

  const openEditForm = (listing: Listing) => {
    setEditingId(listing.id);
    setForm({
      title: listing.title,
      description: listing.description,
      category: categoryNames[listing.category] || "Digital Products",
      type: listing.type || "sell",
      unit: listing.unit || "day",
      price: String(listing.price),
      currency: listing.currency || "INR",
      contact: listing.contact || ""
    });
    setNotice("");
    setError("");
    setShowForm(true);
  };

  const submitListing = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) {
      setError("Please log in to publish a listing.");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: categoryValues[form.category],
      type: form.type,
      unit: form.unit,
      price: Number(form.price),
      currency: form.currency,
      contact: form.contact.trim()
    };

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/api/marketplace/${editingId}`
          : `${API_URL}/api/marketplace`,
        {
          method: editingId ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save listing.");
      }

      setNotice(
        editingId
          ? "Your listing has been updated successfully."
          : "Your listing has been published successfully."
      );

      setShowForm(false);
      setForm(initialForm);
      setEditingId(null);
      setTab("My Listings");
      setCategory("All Listings");

      await fetchListings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save listing."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSave = async (listing: Listing) => {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/marketplace/${listing.id}/save`,
        {
          method: "POST",
          credentials: "include"
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update saved listing.");
      }

      setListings((current) =>
        current.map((item) =>
          item.id === listing.id
            ? { ...item, saved: data.saved }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save listing."
      );
    }
  };

  const deleteListing = async (listing: Listing) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${listing.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/api/marketplace/${listing.id}`,
        {
          method: "DELETE",
          credentials: "include"
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete listing.");
      }

      setListings((current) =>
        current.filter((item) => item.id !== listing.id)
      );

      setNotice("Your listing has been deleted.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete listing."
      );
    }
  };

  const getPrice = (listing: Listing) => {
    const amount = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2
    }).format(listing.price);

    return `${listing.currency || "INR"} ${amount}`;
  };

  const getContactHref = (contact: string) => {
    if (/^https?:\/\//i.test(contact)) return contact;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      return `mailto:${contact}`;
    }
    if (/^\+?[0-9\s()-]{7,20}$/.test(contact)) {
      return `tel:${contact.replace(/[^\d+]/g, "")}`;
    }
    return "";
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      
<aside
  onMouseEnter={() => setMenuOpen(true)}
  onMouseLeave={() => setMenuOpen(false)}
  className={`fixed inset-y-0 left-0 z-50 hidden transition-[width] duration-300 ease-in-out md:block ${
    menuOpen ? "w-64" : "w-[76px]"
  }`}
>
  <Sidebar
    menuOpen={menuOpen}
    onMenuToggle={() => setMenuOpen((previous) => !previous)}
  />
</aside>


      <div
        className={`min-h-screen w-full transition-[margin-left,width] duration-300 ease-in-out ${
          menuOpen
            ? "md:ml-64 md:w-[calc(100%-16rem)]"
            : "md:ml-[76px] md:w-[calc(100%-76px)]"
        }`}
      >
        <div className="sticky top-0 z-40 w-full">
          <Topbar />
        </div>

        <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 md:px-8">
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#641C32] via-[#762B45] to-[#8F5368] p-8 text-white md:p-10">
            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-bold tracking-wide">
                  <Store size={16} />
                  ZUNO MARKETPLACE
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
                  Discover. Create. Exchange.
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-7 text-white/85 md:text-base">
                  Explore student-created products, discover talented
                  creators, and connect with sellers from universities
                  around the world.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setTab("Explore Marketplace");
                      document
                        .getElementById("marketplace-listings")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#641C32] hover:bg-[#F8F3F4]"
                  >
                    Explore Listings
                    <ArrowRight size={17} />
                  </button>

                  <button
                    onClick={openCreateForm}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    <Plus size={18} />
                    Create Listing
                  </button>
                </div>
              </div>

              <ShoppingBag
                size={145}
                strokeWidth={1}
                className="hidden text-white/20 lg:block"
              />
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Student Marketplace",
                description: "A space for university creators",
                icon: Store,
                action: () => {
                  setCategory("All Listings");
                  setTab("Explore Marketplace");
                }
              },
              {
                label: "Explore Services",
                description: "Discover skills and expertise",
                icon: Wrench,
                action: () => {
                  setCategory("Student Services");
                  setTab("Explore Marketplace");
                }
              },
              {
                label: "Creator Community",
                description: "Connect across universities",
                icon: ShieldCheck,
                action: () => {
                  setCategory("Design & Creative");
                  setTab("Explore Marketplace");
                }
              }
            ].map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 text-left transition hover:border-[#C9AAB5]"
                >
                  <div className="rounded-xl bg-[#F8F3F4] p-3 text-[#641C32] dark:bg-[#39212B]">
                    <Icon size={22} />
                  </div>
                  <div>
                    <h3 className="font-bold">{item.label}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold">Explore Categories</h2>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {categories.map((item) => {
                const Icon = item.icon;
                const active = category === item.name;

                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      setCategory(item.name);
                      setTab("Explore Marketplace");
                    }}
                    className={`flex flex-col items-center gap-3 rounded-2xl border p-5 text-center transition ${
                      active
                        ? "border-[#641C32] bg-[#F8F3F4] text-[#641C32] dark:bg-[#39212B] dark:text-[#D9B8C4]"
                        : "border-border bg-card hover:border-[#C9AAB5]"
                    }`}
                  >
                    <Icon size={25} />
                    <span className="text-xs font-semibold">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section id="marketplace-listings" className="space-y-5">
            <div className="flex flex-wrap gap-3">
              {[
                "Explore Marketplace",
                "Saved Listings",
                "My Listings"
              ].map((item) => (
                <button
                  key={item}
                  onClick={() => setTab(item)}
                  className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    tab === item
                      ? "bg-[#641C32] text-white"
                      : "border border-border bg-card text-muted-foreground hover:border-[#C9AAB5]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products, services, creators..."
                  className="w-full rounded-xl border border-border bg-card py-4 pl-12 pr-4 text-sm outline-none focus:border-[#641C32]"
                />
              </div>

              <div className="relative md:w-56">
                <SlidersHorizontal
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-border bg-card py-4 pl-11 pr-4 text-sm"
                >
                  <option>Newest First</option>
                  <option>Price: Low to High</option>
                  <option>Price: High to Low</option>
                </select>
              </div>

              <button
                type="button"
                onClick={fetchListings}
                disabled={loading}
                title="Refresh listings"
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold hover:border-[#C9AAB5] disabled:opacity-50"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>

            {notice && (
              <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-200">
                {notice}
              </div>
            )}

            {error && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                <span>{error}</span>
                <button
                  onClick={fetchListings}
                  className="font-bold underline"
                >
                  Try again
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">{tab}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {filteredListings.length} listings available
                </p>
              </div>
            </div>

            {loading || authLoading ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
                <Loader2 size={32} className="animate-spin text-[#641C32]" />
                <p className="mt-4 text-sm text-muted-foreground">
                  Loading Marketplace listings...
                </p>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8F3F4] text-[#641C32] dark:bg-[#39212B]">
                  {tab === "Saved Listings" ? (
                    <Heart size={30} />
                  ) : (
                    <Store size={30} />
                  )}
                </div>

                <h3 className="text-lg font-bold">
                  {tab === "Saved Listings"
                    ? "No saved listings yet"
                    : tab === "My Listings"
                      ? "You have not published any listings"
                      : "No marketplace listings available"}
                </h3>

                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                  {tab === "Saved Listings"
                    ? "Save listings using the heart icon and find them here."
                    : tab === "My Listings"
                      ? "Create your first listing and manage it from this section."
                      : "Be the first to publish a product or service in the ZUNO Marketplace."}
                </p>

                {(tab === "My Listings" || tab === "Explore Marketplace") && (
                  <button
                    onClick={openCreateForm}
                    className="mt-6 rounded-xl bg-[#641C32] px-5 py-3 text-sm font-semibold text-white"
                  >
                    <Plus size={16} className="mr-2 inline" />
                    Create Listing
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredListings.map((listing) => (
                  <article
                    key={listing.id}
                    className="rounded-2xl border border-border bg-card p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full bg-[#F8F3F4] px-3 py-1 text-xs font-bold text-[#641C32] dark:bg-[#39212B] dark:text-[#D9B8C4]">
                        {categoryNames[listing.category] || listing.category}
                      </span>

                      <button
                        onClick={() => toggleSave(listing)}
                        aria-label={listing.saved ? "Unsave listing" : "Save listing"}
                        title={listing.saved ? "Remove from saved" : "Save listing"}
                        className="rounded-lg p-2 text-[#641C32] hover:bg-[#F8F3F4] dark:hover:bg-[#39212B]"
                      >
                        <Heart
                          size={19}
                          fill={listing.saved ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    <h3 className="mt-3 text-lg font-bold">
                      {listing.title}
                    </h3>

                    <p className="mt-2 line-clamp-3 min-h-[60px] text-sm text-muted-foreground">
                      {listing.description}
                    </p>

                    <p className="mt-4 text-lg font-extrabold text-[#641C32] dark:text-[#D9B8C4]">
                      {getPrice(listing)}
                      {listing.type === "rent" && (
                        <span className="ml-1 text-xs font-medium text-muted-foreground">
                          / {listing.unit}
                        </span>
                      )}
                    </p>

                    <div className="mt-4 border-t border-border pt-4">
                      <div className="flex items-center gap-3">
                        {listing.profileImage ? (
                          <img
                            src={listing.profileImage}
                            alt=""
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8F3F4] text-sm font-bold text-[#641C32] dark:bg-[#39212B]">
                            {listing.seller.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {listing.seller}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {listing.university}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        {listing.contact && getContactHref(listing.contact) ? (
                          <a
                            href={getContactHref(listing.contact)}
                            target={listing.contact.startsWith("http") ? "_blank" : undefined}
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-[#641C32] dark:text-[#D9B8C4]"
                          >
                            Contact Seller
                            <ExternalLink size={15} />
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Contact details unavailable
                          </span>
                        )}

                        {listing.mine && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditForm(listing)}
                              title="Edit listing"
                              className="rounded-lg border border-border p-2 hover:border-[#641C32]"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              onClick={() => deleteListing(listing)}
                              title="Delete listing"
                              className="rounded-lg border border-border p-2 text-red-600 hover:border-red-500"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
            ZUNO · Discover. Connect. Build. Grow.
          </footer>
        </main>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4">
          <form
            onSubmit={submitListing}
            className="my-8 w-full max-w-xl space-y-4 rounded-2xl bg-card p-6 text-foreground shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingId ? "Edit Marketplace Listing" : "Create Marketplace Listing"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(initialForm);
                }}
                aria-label="Close"
              >
                <X size={22} />
              </button>
            </div>

            <p className="text-sm text-muted-foreground">
              {editingId
                ? "Update your product or service details."
                : "Publish your product or service for students across universities."}
            </p>

            <input
              required
              maxLength={150}
              placeholder="Product or service title"
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
              className="w-full rounded-xl border border-border bg-transparent p-3 text-sm"
            />

            <textarea
              required
              maxLength={3000}
              rows={4}
              placeholder="Describe your product or service"
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              className="w-full rounded-xl border border-border bg-transparent p-3 text-sm"
            />

            <select
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
              className="w-full rounded-xl border border-border bg-card p-3 text-sm"
            >
              {categories.slice(1).map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.type}
                onChange={(event) =>
                  setForm({ ...form, type: event.target.value })
                }
                className="w-full rounded-xl border border-border bg-card p-3 text-sm"
              >
                <option value="sell">Sell</option>
                <option value="rent">Rent</option>
              </select>

              <select
                value={form.currency}
                onChange={(event) =>
                  setForm({ ...form, currency: event.target.value })
                }
                className="w-full rounded-xl border border-border bg-card p-3 text-sm"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>

            {form.type === "rent" && (
              <select
                value={form.unit}
                onChange={(event) =>
                  setForm({ ...form, unit: event.target.value })
                }
                className="w-full rounded-xl border border-border bg-card p-3 text-sm"
              >
                <option value="day">Per day</option>
                <option value="week">Per week</option>
                <option value="month">Per month</option>
              </select>
            )}

            <input
              required
              min="0"
              step="0.01"
              type="number"
              placeholder="Price"
              value={form.price}
              onChange={(event) =>
                setForm({ ...form, price: event.target.value })
              }
              className="w-full rounded-xl border border-border bg-transparent p-3 text-sm"
            />

            <input
              type="text"
              placeholder="Contact email, phone number or website URL"
              value={form.contact}
              onChange={(event) =>
                setForm({ ...form, contact: event.target.value })
              }
              className="w-full rounded-xl border border-border bg-transparent p-3 text-sm"
            />

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#641C32] py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 size={18} className="animate-spin" />}
              {submitting
                ? "Saving..."
                : editingId
                  ? "Update Listing"
                  : "Publish Listing"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
