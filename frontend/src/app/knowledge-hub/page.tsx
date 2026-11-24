
"use client";

import { useEffect, useMemo, useState } from "react";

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
    <main className="min-h-screen bg-[#fbf7f8] px-5 py-10 text-[#351321]">
      <div className="mx-auto max-w-6xl">
        <nav className="mb-8 flex items-center justify-between">
          <a href="/" className="text-xl font-bold text-[#7a1f43]">
            Zuno
          </a>
          <span className="text-sm text-[#765866]">Knowledge Hub</span>
        </nav>

        <header className="mb-8 rounded-2xl bg-gradient-to-r from-[#641632] to-[#8d3154] p-8 text-white">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider">
            Student resources
          </p>
          <h1 className="text-3xl font-bold">
            Learn something useful today.
          </h1>
          <p className="mt-3 max-w-2xl text-white/90">
            Friendly guides and practical tips to help you study, build skills,
            and feel more confident at school.
          </p>
        </header>

        <label htmlFor="resource-search" className="sr-only">
          Search learning resources
        </label>

        <input
          id="resource-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search topics, skills, or questions..."
          className="mb-4 w-full rounded-xl border border-[#eadde2] bg-white px-4 py-3 outline-none focus:border-[#7a1f43] focus:ring-2 focus:ring-[#eadde2]"
        />

        <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter by topic">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={
                category === item
                  ? "rounded-full bg-[#7a1f43] px-4 py-2 text-sm font-medium text-white"
                  : "rounded-full border border-[#eadde2] bg-white px-4 py-2 text-sm font-medium text-[#765866] hover:bg-[#f6e9ee]"
              }
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Explore resources</h2>
          <span className="text-sm text-[#765866]" aria-live="polite">
            {filteredResources.length} guides
          </span>
        </div>

        {loading && (
          <p className="text-[#765866]">Loading guides...</p>
        )}

        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && filteredResources.length > 0 && (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((resource) => (
              <article
                key={resource.id}
                className="rounded-2xl border border-[#eadde2] bg-white p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#f6e9ee] px-3 py-1 text-xs font-semibold text-[#7a1f43]">
                    {resource.category}
                  </span>
                  <span className="text-xs text-[#765866]">
                    {resource.readTime}
                  </span>
                </div>

                <h3 className="font-semibold">{resource.title}</h3>

                <p className="mt-2 text-sm leading-6 text-[#765866]">
                  {resource.description}
                </p>

                <button
                  type="button"
                  className="mt-5 font-semibold text-[#7a1f43] hover:text-[#641632]"
                >
                  Read guide →
                </button>
              </article>
            ))}
          </section>
        )}

        {!loading && !error && filteredResources.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#eadde2] p-8 text-center text-[#765866]">
            No guides found. Try another search or topic.
          </p>
        )}
      </div>
    </main>
  );
}
