
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  AlertCircle,
  UserRound,
  Building2,
  Users,
  FileText,
  BookOpen,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type DetailData = Record<string, any>;

const typeConfig: Record<
  string,
  { title: string; icon: any; endpoint: (id: string) => string }
> = {
  student: {
    title: "Student Profile",
    icon: UserRound,
    endpoint: (id) => `/api/discovery/students/${id}`,
  },
  university: {
    title: "University Details",
    icon: Building2,
    endpoint: (id) => `/api/universities/${id}`,
  },
  community: {
    title: "Community Details",
    icon: Users,
    endpoint: (id) => `/api/communities/${id}`,
  },
  resource: {
    title: "Resource Details",
    icon: BookOpen,
    endpoint: (id) => `/api/resources/${id}`,
  },
};

function getObject(data: any): DetailData {
  if (!data || typeof data !== "object") return {};

  return (
    data.data ||
    data.user ||
    data.university ||
    data.community ||
    data.resource ||
    data
  );
}

function readableLabel(value: string) {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function isDisplayable(value: any) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    typeof value !== "function" &&
    typeof value !== "object"
  );
}

export default function DetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const type = String(params.type || "");
  const id = String(params.id || "");
  const communityId = searchParams.get("communityId");

  const [data, setData] = useState<DetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDetails() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        let result: any;

        if (type === "post") {
          if (!communityId) {
            throw new Error(
              "Community information is missing for this post."
            );
          }

          const response = await fetch(
            `${API_URL}/api/communities/${communityId}/posts?page=1&limit=50`,
            { credentials: "include" }
          );

          if (!response.ok) {
            throw new Error(`Unable to load post (${response.status}).`);
          }

          const payload = await response.json();
          const posts =
            payload.posts || payload.data?.posts || payload.data || [];
          const postList = Array.isArray(posts) ? posts : [];

          result = postList.find(
            (post: any) => String(post._id || post.id) === id
          );

          if (!result) {
            throw new Error("Post not found in the community response.");
          }
        } else {
          const config = typeConfig[type];

          if (!config) {
            throw new Error("This detail type is not supported.");
          }

          const response = await fetch(
            `${API_URL}${config.endpoint(id)}`,
            { credentials: "include" }
          );

          if (!response.ok) {
            throw new Error(`Unable to load details (${response.status}).`);
          }

          const payload = await response.json();
          result = getObject(payload);

          if (payload.success === false) {
            throw new Error(payload.message || "Unable to load details.");
          }
        }

        if (!cancelled) {
          setData(result);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (type && id) {
      loadDetails();
    } else {
      setError("The requested details could not be identified.");
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [type, id, communityId]);

  const config = typeConfig[type];
  const Icon = type === "post" ? FileText : config?.icon || FileText;

  const title =
    data?.name ||
    data?.title ||
    data?.fullName ||
    data?.username ||
    (type === "post" ? "Community Post" : "Details");

  const excludedKeys = [
    "_id",
    "__v",
    "password",
    "passwordHash",
    "token",
    "refreshToken",
    "createdAt",
    "updatedAt",
  ];

  const fields = data
    ? Object.entries(data).filter(
        ([key, value]) =>
          !excludedKeys.includes(key) &&
          isDisplayable(value) &&
          !key.toLowerCase().includes("password")
      )
    : [];

  const surfaceClass =
    "rounded-3xl border border-[#E9DCE1] bg-white shadow-sm dark:border-[#49313B] dark:bg-[#1B1519]";

  const fieldClass =
    "min-w-0 rounded-xl bg-[#F8F3F4] p-4 dark:bg-[#2A2025]";

  const labelClass =
    "mb-2 text-xs font-semibold uppercase tracking-wide text-[#8F5368] dark:text-[#C69AAA]";

  const valueClass =
    "break-words text-sm font-medium text-[#301B22] dark:text-[#F8F3F4]";

  const actionClass =
    "inline-flex items-center gap-2 rounded-xl bg-[#641C32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#762B45]";

  return (
    <div className="min-h-screen bg-[#F8F3F4] text-[#301B22] transition-colors duration-300 dark:bg-[#100D10] dark:text-[#F8F3F4]">
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">

        <button
          onClick={() => router.back()}
          className="mb-7 inline-flex items-center gap-2 rounded-xl border border-[#E9DCE1] bg-white px-4 py-2.5 text-sm font-semibold text-[#641C32] transition hover:bg-[#F8F3F4] dark:border-[#49313B] dark:bg-[#1B1519] dark:text-[#E8C9D4] dark:hover:bg-[#2A2025]"
        >
          <ArrowLeft size={17} />
          Go Back
        </button>

        {loading && (
          <div className="flex min-h-[350px] flex-col items-center justify-center gap-4">
            <Loader2 className="animate-spin text-[#641C32] dark:text-[#C69AAA]" size={38} />
            <p className="text-sm text-[#8F5368] dark:text-[#C0AAB3]">
              Loading details...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className={`${surfaceClass} mx-auto mt-12 max-w-xl p-8 text-center`}>
            <AlertCircle className="mx-auto mb-4 text-red-500" size={42} />

            <h1 className="text-xl font-bold">
              Unable to Load Details
            </h1>

            <p className="mt-3 text-sm text-[#8F5368] dark:text-[#C0AAB3]">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className={`${actionClass} mt-6`}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && data && (
          <>
            <section className={`${surfaceClass} overflow-hidden`}>
              <div className="h-2 bg-gradient-to-r from-[#641C32] via-[#762B45] to-[#8F5368]" />

              <div className="p-7 sm:p-10">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8F3F4] text-[#641C32] dark:bg-[#39232D] dark:text-[#E8C9D4]">
                  <Icon size={30} />
                </div>

                <p className="text-sm font-semibold uppercase tracking-wider text-[#641C32] dark:text-[#C69AAA]">
                  {config?.title || "Community Post"}
                </p>

                <h1 className="mt-3 break-words text-3xl font-bold text-[#301B22] dark:text-[#F8F3F4] sm:text-4xl">
                  {title}
                </h1>

                {data.description && (
                  <p className="mt-4 max-w-3xl whitespace-pre-wrap leading-7 text-[#765D67] dark:text-[#C0AAB3]">
                    {data.description}
                  </p>
                )}

                {data.content && (
                  <p className="mt-4 max-w-3xl whitespace-pre-wrap leading-7 text-[#765D67] dark:text-[#C0AAB3]">
                    {data.content}
                  </p>
                )}

                {data.image && (
                  <img
                    src={data.image}
                    alt={title}
                    className="mt-7 max-h-96 w-full rounded-2xl object-cover"
                  />
                )}

                {data.logo && (
                  <img
                    src={data.logo}
                    alt={`${title} logo`}
                    className="mt-7 h-24 w-24 rounded-xl border border-[#E9DCE1] bg-white object-contain p-2 dark:border-[#49313B] dark:bg-[#2A2025]"
                  />
                )}
              </div>
            </section>

            <section className={`${surfaceClass} mt-7 p-7 sm:p-9`}>
              <h2 className="mb-6 text-xl font-bold text-[#301B22] dark:text-[#F8F3F4]">
                Information
              </h2>

              {fields.length === 0 ? (
                <p className="text-sm text-[#8F5368] dark:text-[#C0AAB3]">
                  No additional information is available.
                </p>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {fields.map(([key, value]) => {
                    if (
                      ["description", "content", "image", "logo"].includes(key)
                    ) {
                      return null;
                    }

                    return (
                      <div key={key} className={fieldClass}>
                        <p className={labelClass}>
                          {readableLabel(key)}
                        </p>

                        <p className={valueClass}>
                          {String(value)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {data.website && (
                <a
                  href={data.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${actionClass} mt-7`}
                >
                  Visit Website
                  <ExternalLink size={16} />
                </a>
              )}

              {data.resourceUrl && (
                <a
                  href={data.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${actionClass} mt-7`}
                >
                  Open Resource
                  <ExternalLink size={16} />
                </a>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
