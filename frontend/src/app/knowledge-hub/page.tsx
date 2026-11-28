
"use client";

import { useEffect, useMemo, useState } from "react";
import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";

type Resource = {
  id: string;
  title: string;
  category: string;
  readTime: string;
  description: string;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/$/, "");

const categories = [
  "All",
  "Study Skills",
  "Assignments",
  "Digital Skills",
  "Wellbeing",
  "Exam Prep",
];

export default function KnowledgeHubPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const loadResources = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/knowledge-hub`, {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });

        const result = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            result?.message ||
              `Failed to load resources. Server returned ${response.status}.`
          );
        }

        const records = Array.isArray(result)
          ? result
          : result?.resources ||
            result?.data?.resources ||
            result?.data ||
            [];

        if (!Array.isArray(records)) {
          throw new Error("Invalid resource data received from the server.");
        }

        const formattedResources: Resource[] = records.map(
          (item: any) => ({
            id: String(item._id || item.id),
            title: item.title || "Untitled Resource",
            category: item.category || "General",
            readTime: item.readTime || item.read_time || "Resource",
            description: item.description || "No description available.",
          })
        );

        setResources(formattedResources);
      } catch (err) {
        console.error("Knowledge Hub API error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Resources could not be loaded. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    loadResources();
  }, []);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesCategory =
        category === "All" || resource.category === category;

      const matchesSearch =
        !query ||
        `${resource.title} ${resource.category} ${resource.description}`
          .toLowerCase()
          .includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [resources, search, category]);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      <aside
        onMouseEnter={() => setMenuOpen(true)}
        onMouseLeave={() => setMenuOpen(false)}
        className={`fixed inset-y-0 left-0 z-50 hidden md:block transition-[width] duration-300 ease-in-out ${
          menuOpen ? "w-64" : "w-[76px]"
        }`}
      >
        <Sidebar
          menuOpen={menuOpen}
          onMenuToggle={() =>
            setMenuOpen((previous) => !previous)
          }
        />
      </aside>

      <div
        className={`relative min-h-screen w-full transition-[margin-left,width] duration-300 ease-in-out ${
          menuOpen
            ? "md:ml-64 md:w-[calc(100%-16rem)]"
            : "md:ml-[76px] md:w-[calc(100%-76px)]"
        }`}
      >
        <div className="sticky top-0 z-40 w-full">
          <Topbar />
        </div>

        <main className="min-h-screen bg-background px-5 py-10 text-foreground">
          <div className="mx-auto max-w-6xl">

            {/* Header */}
            <header className="mb-8 rounded-2xl bg-gradient-to-r from-[#641632] to-[#8d3154] p-8 text-white shadow-sm">
              <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-white/80">
                Student resources
              </p>

              <h1 className="text-3xl font-bold">
                Learn something useful today.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-white/90">
                Friendly guides and practical tips to help you study, build
                skills, and feel more confident at school.
              </p>
            </header>

            {/* Search */}
            <label htmlFor="resource-search" className="sr-only">
              Search learning resources
            </label>

            <input
              id="resource-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search topics, skills, or questions..."
              className="mb-4 w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground outline-none transition focus:border-[#7a1f43] focus:ring-2 focus:ring-[#7a1f43]/20"
            />

            {/* Category filters */}
            <div
              className="mb-6 flex flex-wrap gap-2"
              aria-label="Filter by topic"
            >
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={
                    category === item
                      ? "rounded-full bg-[#7a1f43] px-4 py-2 text-sm font-medium text-white transition"
                      : "rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition hover:border-[#7a1f43]/40 hover:bg-muted hover:text-foreground"
                  }
                >
                  {item}
                </button>
              ))}
            </div>

            {/* Resource heading */}
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-foreground">
                Explore resources
              </h2>

              <span
                className="text-sm text-muted-foreground"
                aria-live="polite"
              >
                {filteredResources.length} guides
              </span>
            </div>

            {/* Loading */}
            {loading && (
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Loading guides...
                </p>
              </div>
            )}

            {/* Error */}
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-500"
              >
                {error}
              </p>
            )}

            {/* Resources */}
            {!loading &&
              !error &&
              filteredResources.length > 0 && (
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredResources.map((resource) => (
                    <article
                      key={resource.id}
                      className="rounded-2xl border border-border bg-card p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#7a1f43]/40 hover:shadow-md"
                    >
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#7a1f43]/10 px-3 py-1 text-xs font-semibold text-[#9b4568] dark:text-[#e5a8bf]">
                          {resource.category}
                        </span>

                        <span className="text-xs text-muted-foreground">
                          {resource.readTime}
                        </span>
                      </div>

                      <h3 className="font-semibold text-foreground">
                        {resource.title}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {resource.description}
                      </p>

                      <button
                        type="button"
                        className="mt-5 font-semibold text-[#8d3154] transition hover:text-[#641632] dark:text-[#e5a8bf] dark:hover:text-[#f3c4d5]"
                      >
                        Read guide →
                      </button>
                    </article>
                  ))}
                </section>
              )}

            {/* Empty state */}
            {!loading &&
              !error &&
              filteredResources.length === 0 && (
                <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
                  <h3 className="font-semibold text-foreground">
                    No guides found
                  </h3>

                  <p className="mt-2 text-sm text-muted-foreground">
                    Try another search or topic.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setCategory("All");
                    }}
                    className="mt-4 rounded-lg bg-[#7a1f43] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#641632]"
                  >
                    Clear filters
                  </button>
                </div>
              )}
          </div>
        </main>
      </div>
    </div>
  );
}
