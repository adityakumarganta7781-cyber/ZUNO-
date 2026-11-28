
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  FolderKanban,
  Code2,
  BrainCircuit,
  FlaskConical,
  Smartphone,
  Palette,
  Leaf,
  Users,
  Rocket,
  ArrowUpRight,
  SlidersHorizontal,
  Microscope,
  HeartPulse,
  Dna,
  Cpu,
  Globe,
  Lightbulb,
  X,
  Plus,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";

type Category = {
  name: string;
  icon: LucideIcon;
  description: string;
};

type Project = {
  _id: string;
  title: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  type: "Individual Projects" | "Team Projects" | "Open for Collaboration";
  tech: string;
  description: string;
  image: string;
  status?: string;
  repositoryUrl?: string;
  liveUrl?: string;
  owner?: {
    _id?: string;
    name?: string;
    profileImage?: string;
    university?: string;
  };
};

type ApiProject = {
  _id: string;
  title: string;
  description: string;
  category: string;
  domain?: string;
  technologies?: string[];
  difficulty?: "Beginner" | "Intermediate" | "Advanced";
  teamSize?: number;
  lookingForMembers?: boolean;
  imageUrl?: string;
  status?: string;
  repositoryUrl?: string;
  liveUrl?: string;
  owner?: Project["owner"];
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5001";

const categories: Category[] = [
  {
    name: "All Projects",
    icon: FolderKanban,
    description: "Explore projects from every discipline.",
  },
  {
    name: "AI & Machine Learning",
    icon: BrainCircuit,
    description: "Artificial intelligence, machine learning and data science.",
  },
  {
    name: "Web Development",
    icon: Code2,
    description: "Websites, platforms and full-stack applications.",
  },
  {
    name: "Mobile Applications",
    icon: Smartphone,
    description: "Mobile apps and digital experiences.",
  },
  {
    name: "Biotechnology & Life Sciences",
    icon: FlaskConical,
    description: "Biological research, genetics and life science innovation.",
  },
  {
    name: "Healthcare & Medical Innovation",
    icon: HeartPulse,
    description: "Healthcare technology, diagnostics and medical solutions.",
  },
  {
    name: "Bioinformatics",
    icon: Dna,
    description: "Computational biology, genomics and biological data.",
  },
  {
    name: "Robotics & IoT",
    icon: Cpu,
    description: "Robotics, automation and connected devices.",
  },
  {
    name: "Electronics & Embedded Systems",
    icon: Lightbulb,
    description: "Electronic circuits, embedded devices and hardware.",
  },
  {
    name: "Research & Innovation",
    icon: Microscope,
    description: "Scientific research, experiments and new discoveries.",
  },
  {
    name: "UI/UX & Design",
    icon: Palette,
    description: "User experiences, interfaces and creative design.",
  },
  {
    name: "Environmental & Sustainability",
    icon: Leaf,
    description: "Climate solutions, green technology and sustainability.",
  },
  {
    name: "Open Source",
    icon: Globe,
    description: "Community-driven and open-source contributions.",
  },
];

const projectTypes = [
  "All Types",
  "Individual Projects",
  "Team Projects",
  "Open for Collaboration",
] as const;

const tabs = [
  "Explore Projects",
  "My Projects",
  "Find Collaborations",
] as const;

export default function ProjectsPage() {
  const [activeTab, setActiveTab] =
    useState<(typeof tabs)[number]>("Explore Projects");

  const [selectedCategory, setSelectedCategory] =
    useState("All Projects");

  const [searchQuery, setSearchQuery] = useState("");

  const [projectType, setProjectType] =
    useState<(typeof projectTypes)[number]>("All Types");

  const [showCategories, setShowCategories] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] =
    useState<Project | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/api/projects?limit=50`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message ||
            `Unable to load projects (${response.status})`
        );
      }

      const apiProjects: ApiProject[] = Array.isArray(data.projects)
        ? data.projects
        : [];

      setProjects(
        apiProjects.map((project) => ({
          _id: project._id,
          title: project.title,
          category: project.category || project.domain || "Other",
          level: project.difficulty || "Beginner",
          type: project.lookingForMembers
            ? "Open for Collaboration"
            : (project.teamSize || 1) > 1
              ? "Team Projects"
              : "Individual Projects",
          tech: Array.isArray(project.technologies)
            ? project.technologies.join(", ")
            : "",
          description: project.description || "",
          image:
            project.imageUrl ||
            "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
          status: project.status,
          repositoryUrl: project.repositoryUrl,
          liveUrl: project.liveUrl,
          owner: project.owner,
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading projects."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          category.description
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
      ),
    [searchQuery]
  );

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) => {
        const categoryMatches =
          selectedCategory === "All Projects" ||
          project.category === selectedCategory;

        const typeMatches =
          projectType === "All Types" ||
          project.type === projectType;

        const searchMatches = `${project.title} ${project.category} ${project.description} ${project.tech}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

        const tabMatches =
          activeTab !== "Find Collaborations" ||
          project.type === "Open for Collaboration";

        return (
          categoryMatches &&
          typeMatches &&
          searchMatches &&
          tabMatches
        );
      }),
    [
      projects,
      selectedCategory,
      projectType,
      searchQuery,
      activeTab,
    ]
  );

  const resetFilters = () => {
    setSelectedCategory("All Projects");
    setSearchQuery("");
    setProjectType("All Types");
  };

  const selectCategory = (categoryName: string) => {
    setSelectedCategory(categoryName);
    setActiveTab("Explore Projects");

    document.getElementById("projects-list")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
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

        <main className="mx-auto w-full max-w-7xl space-y-8 px-5 py-8 sm:px-8 lg:px-10">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-[#641C32]/10 via-background to-[#8F5368]/10 p-7 sm:p-10">
            <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[#641C32]/10 blur-3xl" />

            <div className="absolute -bottom-20 right-1/3 h-48 w-48 rounded-full bg-[#8F5368]/10 blur-3xl" />

            <div className="relative z-10 max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#641C32]/20 bg-[#641C32]/10 px-3 py-1.5 text-xs font-semibold text-[#641C32] dark:text-[#D7A9B8]">
                <Sparkles size={14} />
                CREATE. INNOVATE. COLLABORATE.
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Ideas become{" "}
                <span className="text-[#641C32] dark:text-[#D7A9B8]">
                  innovation.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
                Discover student projects, explore innovative research,
                showcase your work and connect with people who can help
                bring your ideas to life.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    setActiveTab("Explore Projects");
                    document
                      .getElementById("projects-list")
                      ?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#641C32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4D1426]"
                >
                  <FolderKanban size={17} />
                  Explore Projects
                  <ArrowUpRight size={16} />
                </button>

                <button
                  onClick={() => {
                    setActiveTab("My Projects");
                    document
                      .getElementById("projects-list")
                      ?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/70 px-5 py-3 text-sm font-semibold transition hover:bg-muted"
                >
                  <Plus size={17} />
                  My Projects
                </button>
              </div>
            </div>
          </section>

          {/* Categories */}
          <section className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#641C32] dark:text-[#D7A9B8]">
                  Explore by discipline
                </p>

                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  Project Categories
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Discover innovation across different fields and industries.
                </p>
              </div>

              <button
                onClick={() =>
                  setShowCategories(!showCategories)
                }
                className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:bg-muted sm:self-auto"
              >
                {showCategories ? "Hide categories" : "Show categories"}
                <SlidersHorizontal size={15} />
              </button>
            </div>

            {showCategories && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredCategories.map((category) => {
                  const Icon = category.icon;
                  const isSelected =
                    selectedCategory === category.name;

                  const count =
                    category.name === "All Projects"
                      ? projects.length
                      : projects.filter(
                          (project) =>
                            project.category === category.name
                        ).length;

                  return (
                    <button
                      key={category.name}
                      onClick={() =>
                        selectCategory(category.name)
                      }
                      className={`group rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-1 hover:shadow-md ${
                        isSelected
                          ? "border-[#8F5368] bg-[#641C32]/10 shadow-sm"
                          : "border-border bg-card hover:border-[#8F5368]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className={`rounded-xl p-3 ${
                            isSelected
                              ? "bg-[#641C32] text-white"
                              : "bg-muted text-foreground group-hover:bg-[#641C32]/10 group-hover:text-[#641C32]"
                          }`}
                        >
                          <Icon size={21} />
                        </div>

                        <ArrowUpRight
                          size={17}
                          className="text-muted-foreground transition group-hover:text-[#641C32]"
                        />
                      </div>

                      <h3 className="mt-4 text-sm font-semibold leading-5">
                        {category.name}
                      </h3>

                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        {category.description}
                      </p>

                      <p className="mt-3 text-xs font-medium text-[#641C32] dark:text-[#D7A9B8]">
                        {count} projects
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredCategories.length === 0 && (
              <div className="rounded-2xl border border-border bg-card p-8 text-center">
                <Search
                  className="mx-auto text-muted-foreground"
                  size={28}
                />

                <p className="mt-3 font-semibold">
                  No categories found
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Try searching with another keyword.
                </p>
              </div>
            )}
          </section>

          {/* Project tabs and filters */}
          <section
            id="projects-list"
            className="space-y-5 scroll-mt-24"
          >
            <div className="flex flex-wrap gap-2 border-b border-border">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                    activeTab === tab
                      ? "border-[#641C32] text-[#641C32] dark:text-[#D7A9B8]"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {activeTab}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  {activeTab === "Find Collaborations"
                    ? "Explore projects that are looking for collaborators."
                    : activeTab === "My Projects"
                      ? "Your published and saved project workspace."
                      : "Browse projects shared by the ZUNO community."}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1 sm:min-w-64">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) =>
                      setSearchQuery(e.target.value)
                    }
                    placeholder="Search projects or categories..."
                    className="w-full rounded-xl border border-border bg-card py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#641C32] focus:ring-2 focus:ring-[#641C32]/10"
                  />
                </div>

                <select
                  value={projectType}
                  onChange={(e) =>
                    setProjectType(
                      e.target.value as (typeof projectTypes)[number]
                    )
                  }
                  className="rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:border-[#641C32]"
                >
                  {projectTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Selected category:
              </span>

              <span className="inline-flex items-center gap-2 rounded-full bg-[#641C32]/10 px-3 py-1.5 text-xs font-semibold text-[#641C32] dark:text-[#D7A9B8]">
                {selectedCategory}

                {selectedCategory !== "All Projects" && (
                  <button
                    onClick={() =>
                      setSelectedCategory("All Projects")
                    }
                    aria-label="Clear selected category"
                  >
                    <X size={13} />
                  </button>
                )}
              </span>

              {projectType !== "All Types" && (
                <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium">
                  {projectType}
                </span>
              )}

              {(selectedCategory !== "All Projects" ||
                projectType !== "All Types" ||
                searchQuery !== "") && (
                <button
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#641C32] hover:underline dark:text-[#D7A9B8]"
                >
                  Clear filters
                </button>
              )}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#641C32]/20 border-t-[#641C32]" />

                <p className="mt-4 text-sm text-muted-foreground">
                  Loading projects from ZUNO...
                </p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/5 px-5 py-10 text-center">
                <h3 className="font-bold text-red-600">
                  Unable to load projects
                </h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  {error}
                </p>

                <button
                  onClick={fetchProjects}
                  className="mt-4 rounded-xl bg-[#641C32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4D1426]"
                >
                  Try Again
                </button>
              </div>
            ) : activeTab === "My Projects" ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 px-5 py-12 text-center sm:px-10">
                <FolderKanban
                  className="mx-auto text-[#641C32]"
                  size={28}
                />

                <h3 className="mt-5 text-lg font-bold">
                  Your project space is ready
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  Projects you create and publish will appear here.
                  Build your portfolio and showcase your work.
                </p>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 px-5 py-12 text-center sm:px-10">
                <Rocket
                  className="mx-auto text-[#641C32]"
                  size={28}
                />

                <h3 className="mt-5 text-lg font-bold">
                  No projects found
                </h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  Try changing your category, search or project type.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProjects.map((project) => (
                  <article
                    key={project._id}
                    className="overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="h-48 w-full object-cover"
                    />

                    <div className="space-y-3 p-4">
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#641C32]/10 px-2.5 py-1 text-xs font-semibold text-[#641C32] dark:text-[#D7A9B8]">
                          {project.level}
                        </span>

                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                          {project.type}
                        </span>
                      </div>

                      <h3 className="font-bold">
                        {project.title}
                      </h3>

                      <p className="min-h-[44px] text-sm leading-6 text-muted-foreground">
                        {project.description}
                      </p>

                      <p className="text-xs font-medium text-[#641C32] dark:text-[#D7A9B8]">
                        Tech: {project.tech}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {project.category}
                      </p>

                      <button
                        onClick={() =>
                          setSelectedProject(project)
                        }
                        className="w-full rounded-xl bg-[#641C32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4D1426]"
                      >
                        View Project Details →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Collaboration section */}
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-[#641C32]/10 p-3 text-[#641C32] dark:text-[#D7A9B8]">
                <Users size={23} />
              </div>

              <div>
                <h3 className="font-bold">
                  Build something together.
                </h3>

                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Great ideas happen when different disciplines meet.
                  Connect developers, designers, researchers, biotechnology
                  students and innovators to create meaningful solutions.
                </p>
              </div>
            </div>
          </section>

          <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">
            ZUNO · Discover. Connect. Build. Grow.
          </footer>
        </main>
      </div>

      {/* Project details modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-background text-foreground shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedProject.image}
              alt={selectedProject.title}
              className="h-56 w-full object-cover"
            />

            <div className="space-y-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-xl font-bold">
                  {selectedProject.title}
                </h2>

                <button
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close details"
                  className="rounded-lg p-1 hover:bg-muted"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-sm leading-6 text-muted-foreground">
                {selectedProject.description}
              </p>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[#641C32]/10 px-3 py-1 text-xs font-semibold text-[#641C32] dark:text-[#D7A9B8]">
                  {selectedProject.level}
                </span>

                <span className="rounded-full bg-muted px-3 py-1 text-xs">
                  {selectedProject.type}
                </span>
              </div>

              <p className="text-sm">
                <strong>Category:</strong>{" "}
                {selectedProject.category}
              </p>

              <p className="text-sm">
                <strong>Technologies:</strong>{" "}
                {selectedProject.tech || "Not specified"}
              </p>

              {selectedProject.owner?.name && (
                <p className="text-sm">
                  <strong>Created by:</strong>{" "}
                  {selectedProject.owner.name}
                </p>
              )}

              {selectedProject.repositoryUrl && (
                <a
                  href={selectedProject.repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex text-sm font-semibold text-[#641C32] hover:underline"
                >
                  View Repository ↗
                </a>
              )}

              {selectedProject.liveUrl && (
                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-4 inline-flex text-sm font-semibold text-[#641C32] hover:underline"
                >
                  Live Demo ↗
                </a>
              )}

              <p className="text-xs text-muted-foreground">
                {selectedProject.status
                  ? `Status: ${selectedProject.status}`
                  : "Shared by the ZUNO community."}
              </p>

              <button
                onClick={() => setSelectedProject(null)}
                className="w-full rounded-xl bg-[#641C32] px-4 py-3 text-sm font-semibold text-white hover:bg-[#4D1426]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
