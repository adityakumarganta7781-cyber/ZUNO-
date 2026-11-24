
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ModuleLayout from "@/components/ModuleLayout";
import HackathonFilters, {
  type HackathonFiltersState,
} from "@/components/HackathonFilters";
import {
  CalendarDays,
  MapPin,
  Users,
  Trophy,
  Code2,
  Loader2,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Hackathon = {
  _id: string;
  title: string;
  description: string;
  category: string;
  bannerImage?: string;
  startDate: string;
  endDate: string;
  venue: string;
  mode: "Online" | "Offline" | "Hybrid";
  meetingLink?: string;
  university?: string;
  organizerName: string;
  capacity: number;
  registrations: {
    user: string | { _id: string };
    registeredAt?: string;
  }[];
  registrationDeadline?: string | null;
  tags: string[];
  status: string;
};

const initialFilters: HackathonFiltersState = {
  fee: "All",
  mode: "All",
  state: "All India",
  city: "All Cities",
  domain: "All Domains",
  search: "",
};

function formatDate(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "Date not available";

  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getRegistrationId(registration: Hackathon["registrations"][number]) {
  return typeof registration.user === "string"
    ? registration.user
    : registration.user?._id;
}

export default function HackathonsPage() {
  const [filters, setFilters] =
    useState<HackathonFiltersState>(initialFilters);

  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchHackathons = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [eventsResponse, registrationsResponse] = await Promise.all([
        fetch(`${API_URL}/api/events?category=Hackathon&limit=50`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
        fetch(`${API_URL}/api/events/my-registrations`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      const eventsData = await eventsResponse.json();

      if (!eventsResponse.ok) {
        throw new Error(
          eventsData.message || "Unable to load hackathons."
        );
      }

      setHackathons(
        Array.isArray(eventsData.events) ? eventsData.events : []
      );

      if (registrationsResponse.ok) {
        const registrationsData = await registrationsResponse.json();

        const ids = (registrationsData.events || [])
          .filter((event: Hackathon) => event.category === "Hackathon")
          .map((event: Hackathon) => event._id);

        setRegisteredIds(ids);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading hackathons."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHackathons();
  }, [fetchHackathons]);

  const filteredHackathons = useMemo(() => {
    return hackathons.filter((hackathon) => {
      const searchText = filters.search.trim().toLowerCase();

      const searchableText = [
        hackathon.title,
        hackathon.description,
        hackathon.venue,
        hackathon.university,
        hackathon.organizerName,
        ...(hackathon.tags || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (searchText && !searchableText.includes(searchText)) {
        return false;
      }

      if (
        filters.mode !== "All" &&
        hackathon.mode !== filters.mode
      ) {
        return false;
      }

      const locationText = [
        hackathon.venue,
        hackathon.university,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (
        filters.city !== "All Cities" &&
        !locationText.includes(filters.city.toLowerCase())
      ) {
        return false;
      }

      if (
        filters.state !== "All India" &&
        !locationText.includes(filters.state.toLowerCase())
      ) {
        return false;
      }

      if (
        filters.domain !== "All Domains" &&
        !searchableText.includes(filters.domain.toLowerCase())
      ) {
        return false;
      }

      if (filters.fee !== "All") {
        const feeTags = (hackathon.tags || [])
          .map((tag) => tag.toLowerCase());

        if (!feeTags.includes(filters.fee.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [hackathons, filters]);

  async function handleRegister(hackathonId: string) {
    setRegisteringId(hackathonId);
    setNotice("");
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/events/${hackathonId}/register`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setRegisteredIds((previous) => [...previous, hackathonId]);
      setNotice(data.message || "Successfully registered!");
      await fetchHackathons();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to register for this hackathon."
      );
    } finally {
      setRegisteringId("");
    }
  }

  return (
    <ModuleLayout>
      <div className="space-y-8">
        <section>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
            <Code2 size={14} />
            ZUNO OPPORTUNITIES
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Hackathons
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
                Discover hackathons, build innovative solutions,
                collaborate with teams and showcase your skills.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchHackathons}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#641C32] via-[#762B45] to-[#8F5368] p-7 text-white sm:p-9">
          <div className="relative z-10 max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#F3E5E9]">
              Think. Build. Innovate.
            </p>

            <h2 className="text-2xl font-bold sm:text-3xl">
              Turn your ideas into real-world solutions.
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#F3E5E9]">
              Explore upcoming hackathons and find opportunities
              to learn, compete and connect with innovators.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-sm font-medium">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2">
                <Trophy size={15} />
                Compete
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2">
                <Users size={15} />
                Collaborate
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2">
                <Code2 size={15} />
                Innovate
              </span>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border border-white/20" />
          <div className="pointer-events-none absolute -bottom-28 right-12 h-72 w-72 rounded-full border border-white/20" />
        </section>

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-700 dark:text-green-400">
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Find your next hackathon</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Use the filters to narrow down available events.
              </p>
            </div>

            <span className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold text-muted-foreground">
              {filteredHackathons.length} found
            </span>
          </div>

          <HackathonFilters
            filters={filters}
            setFilters={setFilters}
          />

          <p className="mt-3 text-xs text-muted-foreground">
            Location and domain filters search the event venue,
            university and tags. The fee filter uses Free/Paid tags.
            Add a fee field to the backend event model for dedicated
            fee-based filtering.
          </p>
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Available Hackathons</h2>
            <span className="text-sm text-muted-foreground">
              Latest published events
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card">
              <Loader2 size={30} className="animate-spin text-[#762B45]" />
              <p className="text-sm text-muted-foreground">
                Loading hackathons...
              </p>
            </div>
          ) : filteredHackathons.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Code2 size={26} className="text-muted-foreground" />
              </div>

              <h3 className="text-lg font-bold">
                No hackathons found
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                There are no published hackathons matching these
                filters. Try changing your search or check again later.
              </p>

              <button
                type="button"
                onClick={() => setFilters(initialFilters)}
                className="mt-5 rounded-xl bg-[#641C32] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#762B45]"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredHackathons.map((hackathon) => {
                const isRegistered = registeredIds.includes(hackathon._id);
                const isFull =
                  hackathon.registrations.length >= hackathon.capacity;

                const deadlinePassed =
                  !!hackathon.registrationDeadline &&
                  new Date(hackathon.registrationDeadline) < new Date();

                const eventStarted =
                  new Date(hackathon.startDate) <= new Date();

                const registrationClosed =
                  isFull || deadlinePassed || eventStarted;

                return (
                  <article
                    key={hackathon._id}
                    className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    {hackathon.bannerImage ? (
                      <div className="h-44 overflow-hidden bg-muted">
                        <img
                          src={hackathon.bannerImage}
                          alt={hackathon.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-[#641C32] to-[#8F5368]">
                        <Code2 size={48} className="text-white/80" />
                      </div>
                    )}

                    <div className="space-y-4 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#641C32]/10 px-3 py-1 text-xs font-semibold text-[#8F5368] dark:text-[#D7A9B8]">
                          Hackathon
                        </span>

                        <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                          {hackathon.mode}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg font-bold leading-snug">
                          {hackathon.title}
                        </h3>

                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                          {hackathon.description}
                        </p>
                      </div>

                      <div className="space-y-2.5 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CalendarDays size={16} className="shrink-0" />
                          <span>
                            {formatDate(hackathon.startDate)} –{" "}
                            {formatDate(hackathon.endDate)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin size={16} className="shrink-0" />
                          <span className="line-clamp-1">
                            {hackathon.venue}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Users size={16} className="shrink-0" />
                          <span>
                            {hackathon.registrations.length} /{" "}
                            {hackathon.capacity} registered
                          </span>
                        </div>
                      </div>

                      {hackathon.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {hackathon.tags.slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="border-t border-border pt-4">
                        <p className="mb-3 text-xs text-muted-foreground">
                          Organized by{" "}
                          <span className="font-semibold text-foreground">
                            {hackathon.organizerName}
                          </span>
                        </p>

                        {isRegistered ? (
                          <div className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-500/10 px-4 py-3 text-sm font-semibold text-green-700 dark:text-green-400">
                            <CheckCircle2 size={17} />
                            Registered
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              registrationClosed ||
                              registeringId === hackathon._id
                            }
                            onClick={() => handleRegister(hackathon._id)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#641C32] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#762B45] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {registeringId === hackathon._id ? (
                              <>
                                <Loader2 size={17} className="animate-spin" />
                                Registering...
                              </>
                            ) : isFull ? (
                              "Registration Full"
                            ) : deadlinePassed ? (
                              "Deadline Passed"
                            ) : eventStarted ? (
                              "Event Started"
                            ) : (
                              <>
                                Register Now
                                <ExternalLink size={16} />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </ModuleLayout>
  );
}
