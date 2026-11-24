
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Search,
  ArrowUpRight,
  RefreshCw,
  LoaderCircle,
  Trash2,
  FileText,
  Video,
  FlaskConical,
  Code2,
  Link as LinkIcon,
  Library,
} from "lucide-react";
import Link from "next/link";
import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Resource = {
  _id: string;
  title: string;
  description: string;
  category: string;
  type: string;
  author?: string;
  university?: string;
  url?: string;
  createdAt?: string;
};

export default function MyLibraryPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("zuno-knowledge-saved");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setSavedIds(parsed);
        }
      }
    } catch {
      setSavedIds([]);
    }
  }, []);

  const loadResources = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/knowledge-hub`);

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const result = await response.json();

      const records = Array.isArray(result)
        ? result
        : result.resources || result.data || [];

      setResources(records);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your library."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, []);

  const savedResources = useMemo(() => {
    return resources.filter(
      (resource) =>
        savedIds.includes(resource._id) &&
        [
          resource.title,
          resource.description,
          resource.category,
          resource.type,
          resource.author,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())
    );
  }, [resources, savedIds, search]);

  const removeBookmark = (id: string) => {
    const updated = savedIds.filter((savedId) => savedId !== id);

    setSavedIds(updated);

    try {
      localStorage.setItem(
        "zuno-knowledge-saved",
        JSON.stringify(updated)
      );
    } catch {
      setError("Unable to update your saved resources.");
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Video":
        return Video;
      case "Research Paper":
        return FlaskConical;
      case "Tutorial":
        return Code2;
      case "External Resource":
        return LinkIcon;
      default:
        return FileText;
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      <aside
        className={`fixed inset-y-0 left-0 z-50 hidden transition-[width] duration-300 ease-in-out md:block ${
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
        className={`min-h-screen w-full transition-[margin-left,width] duration-300 ease-in-out ${
          menuOpen
            ? "md:ml-64 md:w-[calc(100%-16rem)]"
            : "md:ml-[76px] md:w-[calc(100%-76px)]"
        }`}
      >
        <div className="sticky top-0 z-40 w-full">
          <Topbar />
        </div>

        <main className="mx-auto w-full max-w-7xl space-y-8 px-5 py-8 sm:px-8 lg:px-10">
          <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-[#641C32]/10 via-background to-[#8F5368]/10 p-7 sm:p-10">
            <div className="relative z-10 max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#641C32]/20 bg-[#641C32]/10 px-3 py-1.5 text-xs font-semibold text-[#641C32] dark:text-[#D7A9B8]">
                <Library size={14} />
                YOUR PERSONAL KNOWLEDGE SPACE
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                Your Learning
                <span className="block bg-gradient-to-r from-[#641C32] to-[#8F5368] bg-clip-text text-transparent">
                  Library.
                </span>
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                All your bookmarked tutorials, research papers,
                articles and learning resources in one place.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <div className="rounded-xl border border-border bg-background/80 px-5 py-3">
                  <p className="text-2xl font-bold text-[#641C32] dark:text-[#D7A9B8]">
                    {savedIds.length}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Saved Resources
                  </p>
                </div>
              </div>
            </div>

            <BookOpen
              size={150}
              strokeWidth={0.8}
              className="pointer-events-none absolute bottom-5 right-8 hidden text-[#641C32]/20 lg:block"
            />
          </section>

          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  My Saved Resources
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Revisit the resources you have bookmarked.
                </p>
              </div>

              <Link
                href="/knowledge-hub"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#641C32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4D1426]"
              >
                Discover More
                <ArrowUpRight size={17} />
              </Link>
            </div>

            <div className="relative">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search your saved resources..."
                className="w-full rounded-xl border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-[#641C32]"
              />
            </div>

            {error && (
              <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  {error}
                </p>
                <button
                  onClick={loadResources}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
                >
                  <RefreshCw size={15} />
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center rounded-2xl border border-border bg-card p-16">
                <LoaderCircle
                  size={30}
                  className="animate-spin text-[#641C32]"
                />
              </div>
            ) : savedResources.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {savedResources.map((resource) => {
                  const TypeIcon = getTypeIcon(resource.type);

                  return (
                    <article
                      key={resource._id}
                      className="flex flex-col rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#641C32]/10 text-[#641C32] dark:text-[#D7A9B8]">
                          <TypeIcon size={23} />
                        </div>

                        <button
                          onClick={() => removeBookmark(resource._id)}
                          aria-label="Remove from library"
                          title="Remove from library"
                          className="rounded-lg border border-border p-2 text-[#641C32] transition hover:bg-[#641C32]/10 dark:text-[#D7A9B8]"
                        >
                          <BookmarkCheck size={18} />
                        </button>
                      </div>

                      <div className="mt-5 flex-1">
                        <div className="flex flex-wrap gap-2">
                          <span className="rounded-full bg-[#641C32]/10 px-2.5 py-1 text-xs font-medium text-[#641C32] dark:text-[#D7A9B8]">
                            {resource.category}
                          </span>

                          <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                            {resource.type}
                          </span>
                        </div>

                        <h3 className="mt-4 text-lg font-bold">
                          {resource.title}
                        </h3>

                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">
                          {resource.description}
                        </p>

                        {(resource.author || resource.university) && (
                          <div className="mt-4 space-y-1 text-xs text-muted-foreground">
                            {resource.author && (
                              <p>By {resource.author}</p>
                            )}
                            {resource.university && (
                              <p>{resource.university}</p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                        {resource.url ? (
                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-semibold text-[#641C32] hover:underline dark:text-[#D7A9B8]"
                          >
                            Open Resource
                          </a>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            No external link
                          </span>
                        )}

                        <button
                          onClick={() => removeBookmark(resource._id)}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-red-500"
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#641C32]/10 text-[#641C32] dark:text-[#D7A9B8]">
                  <Bookmark size={29} />
                </div>

                <h3 className="text-xl font-bold">
                  {savedIds.length > 0
                    ? "No matching resources"
                    : "Your library is waiting"}
                </h3>

                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">
                  {savedIds.length > 0
                    ? "Try a different search term."
                    : "Visit Knowledge Hub and bookmark tutorials, articles and research papers. They will appear here."}
                </p>

                <Link
                  href="/knowledge-hub"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#641C32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#4D1426]"
                >
                  <BookOpen size={17} />
                  Explore Knowledge Hub
                </Link>
              </div>
            )}
          </section>

          <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">
            ZUNO · Discover. Connect. Build. Grow.
          </footer>
        </main>
      </div>
    </div>
  );
}
