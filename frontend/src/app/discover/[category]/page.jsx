"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Copy, ExternalLink, Search, X } from "lucide-react";
import Sidebar from "@/components/sidebar";
import Topbar from "@/components/topbar";

const item = (name, desc, tag, url = "") => ({ name, desc, tag, url });

const categories = {
  courses: {
    title: "Certification Courses",
    intro: "Develop industry-ready skills, strengthen your portfolio and earn certifications.",
    sections: [
      {
        heading: "Free and affordable learning platforms",
        items: [
          item("NPTEL", "IITs and IISc offer online courses. Many courses can be audited for free; certification exams may have a fee.", "Learning platform", "https://nptel.ac.in/"),
          item("Coursera", "Explore university and industry courses. Financial aid may be available for eligible courses.", "Courses", "https://www.coursera.org/"),
          item("Google Career Certificates", "Job-focused learning paths in data analytics, UX design, project management and other fields.", "Career skills", "https://grow.google/certificates/"),
          item("Startup India Learning Program", "Learn startup fundamentals including idea validation, business models, finance and pitching.", "Entrepreneurship", "https://www.startupindia.gov.in/content/sih/en/learning-and-development_v2.html"),
        ],
      },
      {
        heading: "Popular learning domains",
        items: [
          item("AI and Machine Learning", "Build foundations in Python, machine learning, deep learning and generative AI.", "Technology"),
          item("Web and Mobile Development", "Learn HTML, CSS, JavaScript, React, Node.js, Flutter and React Native.", "Development"),
          item("Cybersecurity", "Explore networking, security fundamentals, privacy and ethical security practices.", "Technology"),
          item("Biotechnology and Bioinformatics", "Explore genomics, molecular biology tools, Biopython and computational biology.", "Life sciences"),
        ],
      },
    ],
  },
  startups: {
    title: "Startup Ecosystem",
    intro: "Explore startup programs, funding opportunities, incubators and mentors across Andhra Pradesh, Telangana and India.",
    sections: [
      {
        heading: "Funding, grants and startup support",
        items: [
          item("Andhra Pradesh Innovation Society", "Check current state startup initiatives, eligibility and application windows through the official portal.", "Andhra Pradesh", "https://apit.ap.gov.in/"),
          item("T-Spark · Telangana Innovation Cell", "Explore Telangana startup grants and support for prototypes, talent, research and marketing. Check whether a call is currently open.", "Telangana", "https://startup.telangana.gov.in/grants/"),
          item("Startup India Seed Fund Scheme", "The scheme supports eligible startups through approved incubators. Review current guidelines and participating incubators.", "India-wide", "https://seedfund.startupindia.gov.in/faq"),
          item("T-Hub", "A startup ecosystem connecting founders with programs, mentors, investors and industry partners.", "Hyderabad", "https://www.t-hub.co/startups"),
          item("Hyderabad Angels", "An angel-investor network for startups seeking investment. Review its current application and pitching process.", "Investment network", "https://hyderabadangels.in/startups/"),
        ],
      },
      {
        heading: "Incubators and college innovation centres",
        items: [
          item("IIT Hyderabad · iTIC", "Explore pre-incubation, incubation and accelerator support, particularly for technology-led ventures.", "Telangana", "https://itic.iith.ac.in/about-us"),
          item("IIIT Hyderabad · CIE", "Startup support with a strong focus on deep technology and innovation-led ventures.", "Telangana", "https://cie.iiit.ac.in/about/"),
          item("Andhra University · Aa-Hub", "Explore university-linked incubation and entrepreneurship support. Confirm current programs directly with the university.", "Andhra Pradesh", "https://www.andhrauniversity.edu.in/"),
          item("SRM University–AP · Hatchlab", "Explore the university's startup and incubation ecosystem and its current opportunities.", "Andhra Pradesh", "https://www.srmap.edu.in/"),
          item("Vignan TBI", "A technology business incubator at VFSTR, Vadlamudi, with areas including agriculture, biotechnology, renewable energy and waste management.", "Andhra Pradesh", "https://vignan.ac.in/vignantbi/aboutus.php"),
        ],
      },
      {
        heading: "Startup essentials",
        items: [
          item("DPIIT Startup Recognition", "Review the official eligibility criteria and recognition process before applying.", "Recognition", "https://www.startupindia.gov.in/content/sih/en/startupgov/startup_recognition_page.html"),
          item("Startup Intellectual Property Protection", "Learn about support for patents, trademarks and designs under the relevant government initiatives.", "Intellectual property", "https://ipindia.gov.in/"),
        ],
      },
    ],
  },
  hackathons: {
    title: "Hackathons and Competitions",
    intro: "Challenge yourself, solve real-world problems and showcase what you can build.",
    sections: [
      {
        heading: "Platforms and opportunities",
        items: [
          item("Smart India Hackathon", "A national-level platform where student teams work on problem statements from organizations and government departments.", "India", "https://www.sih.gov.in/"),
          item("Devfolio", "Discover hackathons, register with a team and submit projects through the platform.", "Hackathons", "https://devfolio.co/"),
          item("Major League Hacking", "Explore student hackathons and builder communities, including online and in-person events.", "Global", "https://mlh.io/"),
        ],
      },
      {
        heading: "Prepare for a strong submission",
        items: [
          item("Build a balanced team", "Combine complementary skills such as frontend, backend, design, research and pitching.", "Teamwork"),
          item("Choose one clear problem", "Understand the user and build a focused prototype instead of adding too many unrelated features.", "Strategy"),
          item("Prepare a short demo", "Explain the problem, solution, working prototype, impact and next steps clearly.", "Presentation"),
        ],
      },
    ],
  },
  internships: {
    title: "Internships and Careers",
    intro: "Find internship opportunities and prepare for your next academic or professional step.",
    sections: [
      {
        heading: "Internship platforms",
        items: [
          item("Internshala", "Explore internships and entry-level opportunities across multiple domains. Verify each listing before applying.", "Platform", "https://internshala.com/"),
          item("AICTE Internship Portal", "Explore internship opportunities listed through the AICTE platform.", "Government", "https://internship.aicte-india.org/"),
          item("National Career Service", "Explore career services, job listings and related resources from the Government of India.", "Government", "https://www.ncs.gov.in/"),
        ],
      },
      {
        heading: "Get application-ready",
        items: [
          item("Resume and portfolio", "Showcase two or three relevant projects, measurable contributions and working GitHub or portfolio links.", "Preparation"),
          item("LinkedIn profile", "Keep your headline, education, skills, projects and certifications updated.", "Professional profile"),
          item("Interview preparation", "Revise your subject fundamentals, explain your projects and practise common interview questions.", "Preparation"),
        ],
      },
    ],
  },
  research: {
    title: "Research and Innovation",
    intro: "Explore research pathways, connect with academic mentors and turn questions into meaningful projects.",
    sections: [
      {
        heading: "How to get started",
        items: [
          item("Contact faculty members", "Write a concise email describing your interests, relevant skills and why you want to contribute to a specific research area.", "Getting started"),
          item("Explore university research centres", "Ask your department about active laboratories, faculty projects, research groups and student opportunities.", "Campus"),
          item("Present your work", "Look for suitable student conferences, poster sessions and reputable journals. Check submission guidelines and publication fees.", "Showcase"),
        ],
      },
      {
        heading: "Interdisciplinary focus areas",
        items: [
          item("Bioinformatics and life sciences", "Explore genomics, protein analysis, biological databases and computational biology.", "Biotechnology"),
          item("Renewable energy and sustainability", "Investigate solar energy, waste management, clean technology and environmental monitoring.", "Sustainability"),
          item("IoT and smart agriculture", "Explore sensors, automation and data-driven approaches to agricultural challenges.", "Engineering"),
        ],
      },
    ],
  },
  events: {
    title: "Workshops and Events",
    intro: "Learn from experts, practise new skills and connect with the student community.",
    sections: [
      {
        heading: "Types of events to explore",
        items: [
          item("Workshops", "Hands-on sessions in AI, web development, biotechnology, electronics, design and more.", "Learn"),
          item("Webinars and talks", "Expert sessions about careers, research, entrepreneurship and emerging technologies.", "Learn"),
          item("Meetups and community events", "Meet peers, mentors and potential collaborators with shared interests.", "Network"),
        ],
      },
      {
        heading: "Coming soon on ZUNO",
        items: [
          item("Event calendar", "A centralized place for event listings, reminders, registrations and participation history.", "Planned feature"),
        ],
      },
    ],
  },
  projects: {
    title: "Student Projects",
    intro: "Find project inspiration, explore technologies and discover opportunities to collaborate.",
    sections: [
      {
        heading: "Project inspiration",
        items: [
          item("AI Chatbot", "Beginner · JavaScript, AI API. Build a chatbot that answers questions and guides users.", "Beginner"),
          item("Student Portal", "Beginner · HTML, CSS, JavaScript. Create a portal for student profiles, notices and resources.", "Beginner"),
          item("Expense Tracker", "Intermediate · Flutter, Firebase. Track expenses, budgets and savings.", "Intermediate"),
          item("Smart Home Automation", "Intermediate · ESP32, IoT. Build a prototype to monitor and control connected devices.", "Intermediate"),
          item("Protein Data Explorer", "Advanced · Python, data visualization. Explore and visualize biological or protein datasets.", "Advanced"),
        ],
      },
      {
        heading: "Continue exploring",
        items: [
          item("Browse project categories", "Open the ZUNO Projects module to explore project ideas by discipline.", "Explore", "/projects/categories"),
        ],
      },
    ],
  },
  scholarships: {
    title: "Scholarships and Fellowships",
    intro: "Discover financial support for education, research and professional development.",
    sections: [
      {
        heading: "Where to search",
        items: [
          item("National Scholarship Portal", "Explore central and state government scholarship schemes and their current application details.", "Government", "https://scholarships.gov.in/"),
          item("Your university or college", "Ask your institution about merit-based, need-based, department and research scholarships.", "Campus"),
          item("Company and foundation programs", "Check official foundation and corporate websites for eligibility, application dates and award conditions.", "Private"),
        ],
      },
      {
        heading: "Before applying",
        items: [
          item("Check eligibility", "Review course, year of study, academic marks, income and other scheme-specific requirements.", "Checklist"),
          item("Prepare documents", "Keep required marksheets, identity documents, income certificates and bank details ready. Share them only through trusted official portals.", "Checklist"),
          item("Track deadlines", "Application windows change. Confirm dates on the official scheme website before submitting.", "Checklist"),
        ],
      },
    ],
  },
};

function normalizeCategory(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function DiscoverCategoryPage() {
  const params = useParams();
  const category = normalizeCategory(params?.category);
  const data = category ? categories[category] : null;

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(true);

  const filteredSections = useMemo(() => {
    if (!data) return [];
    const searchTerm = query.trim().toLowerCase();

    return data.sections
      .map((section) => ({
        ...section,
        items: section.items.filter((entry) =>
          `${entry.name} ${entry.desc} ${entry.tag}`.toLowerCase().includes(searchTerm)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [data, query]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelected(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!selected) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);

  useEffect(() => {
    setCopied(false);
  }, [selected]);

  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#FBF8F9] text-[#321520]">
        <main className="mx-auto max-w-3xl px-6 py-20">
          <div className="rounded-3xl border border-[#eadde3] bg-white p-8 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#70223f]">ZUNO Discover</p>
            <h1 className="mt-3 text-3xl font-bold">Category not found</h1>
            <p className="mt-3 text-sm leading-6 text-[#81737a]">
              This Discover category does not exist. Return to Discover and choose a category from the available list.
            </p>
            <Link href="/discover" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#70223f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#581a32]">
              <ArrowLeft size={16} /> Back to Discover
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FBF8F9] text-[#321520]">
      <aside
        className={`fixed inset-y-0 left-0 z-50 hidden transition-[width] duration-300 md:block ${
          menuOpen ? "w-64" : "w-[76px]"
        }`}
      >
        <Sidebar
          menuOpen={menuOpen}
          onMenuToggle={() => setMenuOpen((current) => !current)}
        />
      </aside>

      <div className={`min-h-screen transition-[margin] duration-300 ${
        menuOpen ? "md:ml-64" : "md:ml-[76px]"
      }`}>
        <div className="sticky top-0 z-40">
          <Topbar />
        </div>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-6 lg:px-8">
          <Link href="/discover" className="inline-flex items-center gap-2 text-sm font-semibold text-[#70223f] transition hover:gap-3">
            <ArrowLeft size={16} /> Back to Discover
          </Link>

          <section className="mt-6 rounded-3xl border border-[#eadde3] bg-gradient-to-br from-[#f4e9ee] via-white to-[#f8f1f4] p-6 sm:p-9">
            <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#70223f]">Explore by category</span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{data.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#81737a] sm:text-base">{data.intro}</p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <div className="relative w-full max-w-2xl">
                <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9a858e]" />
                <input
                  type="search"
                  className="w-full rounded-xl border border-[#e6d8df] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#a39299] focus:border-[#70223f] focus:ring-2 focus:ring-[#70223f]/10"
                  placeholder={`Search in ${data.title}...`}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label={`Search ${data.title}`}
                />
              </div>
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e6d8df] bg-white px-4 py-3 text-sm font-semibold text-[#70223f] hover:bg-[#f8f1f4]"
                >
                  <X size={16} /> Clear search
                </button>
              )}
            </div>
          </section>

          <div className="mt-8 space-y-9">
            {filteredSections.length > 0 ? (
              filteredSections.map((section) => (
                <section key={section.heading}>
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#8a5368]">Discover</p>
                      <h2 className="mt-1 text-xl font-bold sm:text-2xl">{section.heading}</h2>
                    </div>
                    <span className="text-xs font-medium text-[#8a7880]">{section.items.length} {section.items.length === 1 ? "resource" : "resources"}</span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {section.items.map((entry) => (
                      <article key={entry.name} className="flex h-full flex-col rounded-2xl border border-[#eadde3] bg-white p-5 shadow-[0_4px_18px_rgba(70,25,43,0.04)] transition duration-200 hover:-translate-y-1 hover:border-[#c99eaf] hover:shadow-[0_12px_28px_rgba(70,25,43,0.09)]">
                        <div className="flex items-start justify-between gap-3">
                          <span className="rounded-full bg-[#f5edf1] px-3 py-1.5 text-[11px] font-bold text-[#70223f]">{entry.tag}</span>
                          <button
                            type="button"
                            onClick={() => setSelected(entry)}
                            aria-label={`View details for ${entry.name}`}
                            className="rounded-lg p-1.5 text-[#8a7880] transition hover:bg-[#f8f1f4] hover:text-[#70223f]"
                          >
                            <ArrowUpRight size={18} />
                          </button>
                        </div>

                        <h3 className="mt-4 text-lg font-bold leading-snug">{entry.name}</h3>
                        <p className="mt-2 flex-1 text-sm leading-6 text-[#81737a]">{entry.desc}</p>

                        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#f0e7eb] pt-4">
                          <button
                            type="button"
                            onClick={() => setSelected(entry)}
                            className="text-sm font-bold text-[#70223f] hover:underline"
                          >
                            View details
                          </button>
                          {entry.url && (
                            entry.url.startsWith("/") ? (
                              <Link href={entry.url} className="inline-flex items-center gap-1 text-sm font-bold text-[#70223f] hover:underline">
                                Open on ZUNO <ArrowUpRight size={14} />
                              </Link>
                            ) : (
                              <a href={entry.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-[#70223f] hover:underline">
                                Official website <ExternalLink size={14} />
                              </a>
                            )
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <section className="rounded-2xl border border-dashed border-[#d9c4ce] bg-white px-6 py-14 text-center">
                <Search size={28} className="mx-auto text-[#a88a97]" />
                <h2 className="mt-4 text-lg font-bold">No matching resources</h2>
                <p className="mt-2 text-sm text-[#81737a]">Try a different keyword or clear your search.</p>
                <button type="button" onClick={() => setQuery("")} className="mt-5 rounded-xl bg-[#70223f] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#581a32]">
                  Clear search
                </button>
              </section>
            )}
          </div>

          <footer className="mt-12 border-t border-[#eadde3] py-6 text-xs leading-6 text-[#8a7880]">
            <p>Information, eligibility, fees and deadlines may change. Always verify details on the official website before applying or making payments.</p>
            <p className="mt-2 font-semibold text-[#70223f]">ZUNO · Discover. Connect. Build. Grow.</p>
          </footer>
        </main>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1b0b12]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="discover-detail-title" className="w-full max-w-xl overflow-y-auto rounded-3xl border border-[#eadde3] bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex rounded-full bg-[#f5edf1] px-3 py-1.5 text-[11px] font-bold text-[#70223f]">{selected.tag}</span>
                <h2 id="discover-detail-title" className="mt-4 text-2xl font-bold">{selected.name}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close details" className="rounded-xl p-2 text-[#806b74] hover:bg-[#f8f1f4] hover:text-[#70223f]">
                <X size={20} />
              </button>
            </div>

            <p className="mt-4 text-sm leading-7 text-[#81737a]">{selected.desc}</p>

            <div className="mt-5 rounded-2xl bg-[#faf5f7] p-4">
              <h3 className="text-sm font-bold">Recommended next steps</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#65515a]">
                <li>Open the official source and review the latest information.</li>
                <li>Check eligibility, fees, dates and requirements before proceeding.</li>
                <li>Save the resource and discuss relevant opportunities with your mentors or team.</li>
              </ol>
            </div>

            {selected.url && (
              <div className="mt-4 break-all rounded-xl border border-[#eadde3] bg-white p-3 text-xs text-[#806b74]">
                {selected.url}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {selected.url && (
                selected.url.startsWith("/") ? (
                  <Link href={selected.url} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#70223f] px-4 py-3 text-sm font-bold text-white hover:bg-[#581a32]">
                    Open on ZUNO <ArrowUpRight size={16} />
                  </Link>
                ) : (
                  <a href={selected.url} target="_blank" rel="noopener noreferrer" className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#70223f] px-4 py-3 text-sm font-bold text-white hover:bg-[#581a32]">
                    Visit official website <ExternalLink size={16} />
                  </a>
                )
              )}
              {selected.url && !selected.url.startsWith("/") && (
                <button type="button" onClick={() => copyLink(selected.url)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f5edf1] px-4 py-3 text-sm font-bold text-[#70223f] hover:bg-[#eddee5]">
                  <Copy size={15} /> {copied ? "Copied" : "Copy link"}
                </button>
              )}
              <button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-[#eadde3] px-4 py-3 text-sm font-bold text-[#65515a] hover:bg-[#faf5f7]">
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
