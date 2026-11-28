
"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";
import {
  Search,
  Users,
  UserCheck,
  UserRoundPlus,
  Clock3,
  Sparkles,
  GraduationCap,
  ArrowUpRight,
  Network as NetworkIcon,
  Send,
  Check,
  X,
  UserMinus,
  RefreshCw,
  AlertCircle
} from "lucide-react";

type Tab = "discover" | "connections" | "requests";

type Student = {
  _id: string;
  name?: string;
  university?: string;
  universityId?: string;
  course?: string;
  year?: string;
  bio?: string;
  skills?: string[];
  interests?: string[];
  profileImage?: string;
  connection?: {
    status: string;
    direction: "sent" | "received";
  } | null;
};

type ConnectionItem = {
  connectionId: string;
  student: Student;
  connectedAt?: string;
};

type RequestItem = {
  connectionId: string;
  student: Student;
  createdAt?: string;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

export default function NetworkPage() {
  const [activeTab, setActiveTab] = useState<Tab>("discover");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<RequestItem[]>([]);
  const [sentRequests, setSentRequests] = useState<RequestItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 0
  });

  const fetchAPI = useCallback(async (endpoint: string, options: RequestInit = {}) => {
    const response = await fetch(`${API_URL}/api/discovery${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      },
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  }, []);

  const loadStudents = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search: search.trim(),
        page: String(page),
        limit: "12"
      });

      const data = await fetchAPI(`/?${params.toString()}`);

      setStudents(Array.isArray(data.students) ? data.students : []);
      setPagination(
        data.pagination || {
          total: 0,
          page: 1,
          limit: 12,
          totalPages: 0
        }
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load students"
      );
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [fetchAPI, search]);

  const loadConnections = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchAPI("/connections");
      setConnections(Array.isArray(data.connections) ? data.connections : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load connections"
      );
      setConnections([]);
    } finally {
      setLoading(false);
    }
  }, [fetchAPI]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchAPI("/requests");

      setReceivedRequests(
        Array.isArray(data.received) ? data.received : []
      );

      setSentRequests(
        Array.isArray(data.sent) ? data.sent : []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load requests"
      );
      setReceivedRequests([]);
      setSentRequests([]);
    } finally {
      setLoading(false);
    }
  }, [fetchAPI]);

  const refreshCurrentTab = useCallback(async () => {
    if (activeTab === "discover") {
      await loadStudents(pagination.page);
    } else if (activeTab === "connections") {
      await loadConnections();
    } else {
      await loadRequests();
    }
  }, [
    activeTab,
    pagination.page,
    loadStudents,
    loadConnections,
    loadRequests
  ]);

  useEffect(() => {
    if (activeTab === "discover") {
      const timer = setTimeout(() => {
        loadStudents(1);
      }, 350);

      return () => clearTimeout(timer);
    }

    if (activeTab === "connections") {
      loadConnections();
    }

    if (activeTab === "requests") {
      loadRequests();
    }
  }, [
    activeTab,
    search,
    loadStudents,
    loadConnections,
    loadRequests
  ]);

  const performAction = async (
    actionKey: string,
    endpoint: string,
    method: string,
    body?: object
  ) => {
    setActionLoading(actionKey);
    setError("");
    setSuccessMessage("");

    try {
      const data = await fetchAPI(endpoint, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {})
      });

      setSuccessMessage(data.message || "Action completed successfully");

      await refreshCurrentTab();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to complete action"
      );
    } finally {
      setActionLoading(null);
    }
  };

  const sendRequest = (studentId: string) => {
    performAction(
      studentId,
      `/connect/${studentId}`,
      "POST"
    );
  };

  const respondToRequest = (
    connectionId: string,
    action: "accept" | "reject"
  ) => {
    performAction(
      connectionId,
      `/requests/${connectionId}`,
      "PATCH",
      { action }
    );
  };

  const cancelRequest = (connectionId: string) => {
    performAction(
      connectionId,
      `/requests/${connectionId}`,
      "DELETE"
    );
  };

  const removeConnection = (connectionId: string) => {
    performAction(
      connectionId,
      `/connections/${connectionId}`,
      "DELETE"
    );
  };

  const renderStudentCard = (
    student: Student,
    mode: "discover" | "connection" | "received" | "sent",
    connectionId?: string
  ) => {
    const name = student.name || "ZUNO Member";
    const initials = name
      .split(" ")
      .filter(Boolean)
      .map(part => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return (
      <article
        key={connectionId || student._id}
        className="rounded-2xl border border-border bg-card p-5 transition hover:border-[#9B526B]/50 hover:shadow-md"
      >
        <div className="flex items-start gap-4">
          {student.profileImage ? (
            <img
              src={student.profileImage}
              alt={name}
              className="h-14 w-14 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#641C32] text-lg font-bold text-white">
              {initials || "Z"}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">{name}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {student.course || "Student"}
              {student.year ? ` · ${student.year}` : ""}
            </p>
            {student.university && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <GraduationCap size={14} />
                <span className="truncate">{student.university}</span>
              </p>
            )}
          </div>
        </div>

        {student.bio && (
          <p className="mt-4 line-clamp-2 text-sm leading-6 text-muted-foreground">
            {student.bio}
          </p>
        )}

        {student.skills && student.skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {student.skills.slice(0, 4).map(skill => (
              <span
                key={skill}
                className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
              >
                {skill}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5 border-t border-border pt-4">
          {mode === "discover" && (
            <>
              {!student.connection && (
                <button
                  type="button"
                  disabled={actionLoading === student._id}
                  onClick={() => sendRequest(student._id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#641C32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7B2A45] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <UserRoundPlus size={16} />
                  {actionLoading === student._id
                    ? "Sending..."
                    : "Connect"}
                </button>
              )}

              {student.connection?.status === "pending" &&
                student.connection.direction === "sent" && (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm font-semibold text-muted-foreground">
                    <Clock3 size={16} />
                    Request sent
                  </div>
                )}

              {student.connection?.status === "pending" &&
                student.connection.direction === "received" && (
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm font-semibold text-muted-foreground">
                    <UserCheck size={16} />
                    Request received
                  </div>
                )}

              {student.connection?.status === "accepted" && (
                <div className="flex items-center justify-center gap-2 rounded-xl bg-muted px-4 py-2.5 text-sm font-semibold text-muted-foreground">
                  <Check size={16} />
                  Connected
                </div>
              )}
            </>
          )}

          {mode === "connection" && connectionId && (
            <button
              type="button"
              disabled={actionLoading === connectionId}
              onClick={() => removeConnection(connectionId)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground transition hover:border-red-300 hover:text-red-600 disabled:opacity-60"
            >
              <UserMinus size={16} />
              {actionLoading === connectionId
                ? "Removing..."
                : "Remove connection"}
            </button>
          )}

          {mode === "received" && connectionId && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={actionLoading === connectionId}
                onClick={() => respondToRequest(connectionId, "accept")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#641C32] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7B2A45] disabled:opacity-60"
              >
                <Check size={16} />
                Accept
              </button>

              <button
                type="button"
                disabled={actionLoading === connectionId}
                onClick={() => respondToRequest(connectionId, "reject")}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm font-semibold text-muted-foreground transition hover:text-red-600 disabled:opacity-60"
              >
                <X size={16} />
                Reject
              </button>
            </div>
          )}

          {mode === "sent" && connectionId && (
            <button
              type="button"
              disabled={actionLoading === connectionId}
              onClick={() => cancelRequest(connectionId)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground transition hover:text-red-600 disabled:opacity-60"
            >
              <X size={16} />
              {actionLoading === connectionId
                ? "Cancelling..."
                : "Cancel request"}
            </button>
          )}
        </div>
      </article>
    );
  };

  const renderEmptyState = (
    icon: React.ReactNode,
    title: string,
    description: string
  ) => (
    <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
        {icon}
      </div>
      <h3 className="mt-5 text-xl font-bold">{title}</h3>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
        {description}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      
<aside
  onMouseEnter={() => setMenuOpen(true)}
  onMouseLeave={() => setMenuOpen(false)}
  className={`fixed inset-y-0 left-0 z-50 hidden md:block transition-[width] duration-300 ease-in-out ${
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

        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
                <Sparkles size={14} />
                ZUNO GLOBAL NETWORK
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Network
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Discover and connect with students, researchers, creators
                and professionals who are part of the ZUNO community.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3">
              <Users size={21} className="text-muted-foreground" />
              <div>
                <p className="text-sm font-bold">ZUNO Community</p>
                <p className="text-xs text-muted-foreground">
                  Grow together
                </p>
              </div>
            </div>
          </div>

          <section className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#641C32] via-[#762B45] to-[#8F5368] p-7 text-white sm:p-9">
            <div className="relative z-10 max-w-2xl">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#F3E5E9]">
                Discover. Connect. Build. Grow.
              </p>

              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Great opportunities begin with meaningful connections.
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#F3E5E9]">
                Find people who share your interests, exchange ideas
                and build meaningful collaborations within the ZUNO
                global community.
              </p>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("discover");
                  document.getElementById("network-directory")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                  });
                }}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#641C32] transition hover:bg-[#F8F3F4]"
              >
                Discover members
                <ArrowUpRight size={17} />
              </button>
            </div>

            <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border border-white/20" />
            <div className="pointer-events-none absolute -bottom-28 right-12 h-72 w-72 rounded-full border border-white/20" />
          </section>

          <section id="network-directory" className="scroll-mt-24">
            <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-4">
              {[
                { key: "discover" as Tab, label: "Discover People", icon: Search },
                { key: "connections" as Tab, label: "My Network", icon: UserCheck },
                { key: "requests" as Tab, label: "Requests", icon: Clock3 }
              ].map(tab => {
                const Icon = tab.icon;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      activeTab === tab.key
                        ? "bg-[#641C32] text-white"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon size={16} />
                    {tab.label}
                    {tab.key === "requests" && receivedRequests.length > 0 && (
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                        {receivedRequests.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-300/50 bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/20 dark:text-red-300">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {successMessage && (
              <div className="mb-5 rounded-xl border border-green-300/50 bg-green-50 p-4 text-sm text-green-700 dark:bg-green-950/20 dark:text-green-300">
                {successMessage}
              </div>
            )}

            <div className="mb-5 flex justify-end">
              <button
                type="button"
                onClick={refreshCurrentTab}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-muted disabled:opacity-60"
              >
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>

            {activeTab === "discover" && (
              <>
                <label className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-card px-4">
                  <Search size={18} className="shrink-0 text-muted-foreground" />
                  <input
                    type="search"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search ZUNO members by name, university or skills..."
                    className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                </label>

                {loading ? (
                  <div className="py-16 text-center text-sm text-muted-foreground">
                    Loading ZUNO members...
                  </div>
                ) : students.length > 0 ? (
                  <>
                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">
                        {pagination.total} member{pagination.total === 1 ? "" : "s"} found
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {students.map(student =>
                        renderStudentCard(student, "discover")
                      )}
                    </div>

                    {pagination.totalPages > 1 && (
                      <div className="mt-8 flex items-center justify-center gap-4">
                        <button
                          type="button"
                          disabled={pagination.page <= 1}
                          onClick={() => loadStudents(pagination.page - 1)}
                          className="rounded-xl border border-border px-4 py-2 text-sm font-semibold disabled:opacity-40"
                        >
                          Previous
                        </button>

                        <span className="text-sm text-muted-foreground">
                          Page {pagination.page} of {pagination.totalPages}
                        </span>

                        <button
                          type="button"
                          disabled={pagination.page >= pagination.totalPages}
                          onClick={() => loadStudents(pagination.page + 1)}
                          className="rounded-xl border border-border px-4 py-2 text-sm font-semibold disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  renderEmptyState(
                    <NetworkIcon size={30} className="text-muted-foreground" />,
                    "No members found",
                    search.trim()
                      ? "No ZUNO members match your search. Try another name, university or skill."
                      : "There are no other registered student accounts to display yet. As students join ZUNO, their profiles will appear here."
                  )
                )}
              </>
            )}

            {activeTab === "connections" && (
              loading ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  Loading your network...
                </div>
              ) : connections.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {connections.map(item =>
                    renderStudentCard(
                      item.student,
                      "connection",
                      item.connectionId
                    )
                  )}
                </div>
              ) : (
                renderEmptyState(
                  <UserCheck size={34} className="text-muted-foreground" />,
                  "Your network starts here",
                  "You haven't connected with anyone yet. Discover ZUNO members and send connection requests to build your network."
                )
              )
            )}

            {activeTab === "requests" && (
              loading ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  Loading connection requests...
                </div>
              ) : (
                <div className="space-y-8">
                  <div>
                    <div className="mb-4 flex items-center gap-2">
                      <UserRoundPlus size={19} />
                      <h3 className="text-lg font-bold">Received requests</h3>
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                        {receivedRequests.length}
                      </span>
                    </div>

                    {receivedRequests.length > 0 ? (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {receivedRequests.map(item =>
                          renderStudentCard(
                            item.student,
                            "received",
                            item.connectionId
                          )
                        )}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                        No incoming connection requests.
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="mb-4 flex items-center gap-2">
                      <Send size={19} />
                      <h3 className="text-lg font-bold">Sent requests</h3>
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                        {sentRequests.length}
                      </span>
                    </div>

                    {sentRequests.length > 0 ? (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {sentRequests.map(item =>
                          renderStudentCard(
                            item.student,
                            "sent",
                            item.connectionId
                          )
                        )}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                      You haven&apos;t sent any connection requests.
                      </p>
                    )}
                  </div>
                </div>
              )
            )}
          </section>

          <section className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                <GraduationCap size={21} />
              </div>
              <h3 className="mt-4 font-bold">
                Connect across universities
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Meet students and professionals from universities
                participating in ZUNO.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                <Users size={21} />
              </div>
              <h3 className="mt-4 font-bold">
                Build your community
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Find collaborators, exchange knowledge and grow
                your professional relationships.
              </p>
            </div>
          </section>

          <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
            ZUNO Network · A community built around real members.
          </div>
        </main>
      </div>
    </div>
  );
}
