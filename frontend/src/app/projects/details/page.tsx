"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const FALLBACK_PROJECT_IMAGE =
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=85";

function ProjectDetailsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const title = searchParams.get("title") || "Project Details";
  const category = searchParams.get("category") || "General";
  const level = searchParams.get("level") || "Beginner";
  const tech = searchParams.get("tech") || "Not specified";
  const description =
    searchParams.get("description") || "No description available.";
  const image = searchParams.get("image") || FALLBACK_PROJECT_IMAGE;

  return (
    <main className="min-h-screen bg-[#faf8f9] px-4 py-8 text-[#321520] md:px-8 md:py-12">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.back()}
          className="mb-6 rounded-xl border border-[#e5d9df] bg-white px-5 py-3 font-semibold text-[#70223f] transition hover:bg-[#f4edf1]"
        >
          ← Back to Projects
        </button>

        <article className="overflow-hidden rounded-3xl border border-[#e9dfe4] bg-white shadow-sm">
          <div className="h-64 w-full overflow-hidden bg-[#f4edf1] md:h-[420px]">
            <img
              src={image}
              alt={title}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = FALLBACK_PROJECT_IMAGE;
              }}
            />
          </div>

          <div className="p-6 md:p-10">
            <div className="mb-5 flex flex-wrap gap-3">
              <span className="rounded-full bg-[#f4edf1] px-4 py-2 text-sm font-semibold text-[#70223f]">
                {level}
              </span>
              <span className="rounded-full bg-[#f4edf1] px-4 py-2 text-sm font-semibold text-[#70223f]">
                {category}
              </span>
            </div>

            <p className="mb-3 text-xs font-bold uppercase tracking-[2px] text-[#70223f]">
              ZUNO Project Showcase
            </p>
            <h1 className="mb-5 text-3xl font-bold md:text-4xl">{title}</h1>
            <p className="text-base leading-8 text-[#81737a]">{description}</p>

            <section className="mt-9 rounded-2xl bg-[#faf5f7] p-6">
              <h2 className="mb-3 text-xl font-bold">Technologies Required</h2>
              <p className="leading-7 text-[#70223f]">{tech}</p>
            </section>

            <section className="mt-8">
              <h2 className="mb-3 text-xl font-bold">Project Overview</h2>
              <p className="leading-7 text-[#81737a]">
                Explore the project concept, understand its requirements, and
                identify how the listed technologies can be used to develop
                the solution.
              </p>
            </section>

            <div className="mt-10 border-t border-[#e9dfe4] pt-6">
              <p className="text-sm text-[#81737a]">
                More project resources and collaboration features can be added
                in the next development step.
              </p>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}

export default function ProjectDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#faf8f9] p-10 text-[#70223f]">
          Loading project details...
        </main>
      }
    >
      <ProjectDetailsContent />
    </Suspense>
  );
}
