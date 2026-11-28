
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  SlidersHorizontal,
  Network,
  FolderKanban,
  CalendarDays,
  BriefcaseBusiness,
  Rocket,
  BookOpen,
  Store,
  ChevronLeft,
  Sparkles,
} from "lucide-react";

type SidebarProps = {
  menuOpen: boolean;
  onMenuToggle: () => void;
};

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Discover", href: "/discover", icon: Compass },
  { name: "Filters", href: "/filters", icon: SlidersHorizontal },
  { name: "Network", href: "/network", icon: Network },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "Events", href: "/events", icon: CalendarDays },
  { name: "Opportunities", href: "/opportunities", icon: BriefcaseBusiness },
  { name: "Startups", href: "/startups", icon: Rocket },
  { name: "Knowledge Hub", href: "/knowledge-hub", icon: BookOpen },
  { name: "Marketplace", href: "/marketplace", icon: Store },
];

export default function Sidebar({
  menuOpen,
  onMenuToggle,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={`flex h-screen w-full flex-col overflow-hidden border-r border-white/10 bg-[#3D0B25] text-white shadow-xl transition-all duration-300 ease-in-out ${
        menuOpen ? "items-stretch" : "items-center"
      }`}
    >
      <div
        className={`flex h-[76px] shrink-0 items-center border-b border-white/10 transition-all duration-300 ${
          menuOpen ? "justify-between px-5" : "justify-center px-2"
        }`}
      >
        <Link
          href="/dashboard"
          className="flex min-w-0 items-center gap-3 overflow-hidden"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
            <Sparkles size={23} />
          </div>

          <span
            className={`whitespace-nowrap text-2xl font-extrabold tracking-wider transition-all duration-200 ${
              menuOpen
                ? "translate-x-0 opacity-100"
                : "pointer-events-none w-0 -translate-x-3 overflow-hidden opacity-0"
            }`}
          >
            ZUNO
          </span>
        </Link>

        {menuOpen && (
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="Collapse sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft size={19} />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-2 overflow-x-hidden overflow-y-auto px-3 py-5">
        {navigation.map((item) => {
          const Icon = item.icon;

          const isActive =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={!menuOpen ? item.name : undefined}
              className={`group relative flex h-12 items-center overflow-hidden rounded-xl transition-all duration-300 ${
                menuOpen ? "gap-4 px-3" : "justify-center px-0"
              } ${
                isActive
                  ? "bg-white text-[#641C32] shadow-md"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon
                size={21}
                className="h-[21px] w-[21px] shrink-0 transition-transform duration-300 group-hover:scale-110"
              />

              <span
                className={`whitespace-nowrap text-sm font-semibold transition-all duration-200 ${
                  menuOpen
                    ? "translate-x-0 opacity-100"
                    : "pointer-events-none absolute left-14 -translate-x-2 opacity-0"
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        {!menuOpen && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onMenuToggle}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft
                size={20}
                className="rotate-180"
              />
            </button>
          </div>
        )}

        {menuOpen && (
          <div className="rounded-xl bg-white/5 px-3 py-3">
            <p className="text-xs font-semibold tracking-wide text-white/90">
              ZUNO
            </p>
            <p className="mt-1 text-[11px] text-white/50">
              Discover. Connect. Build. Grow.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
