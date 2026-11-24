
"use client";

import React from "react";

export type HackathonFiltersState = {
  fee: string;
  mode: string;
  state: string;
  city: string;
  domain: string;
  search: string;
};

type Props = {
  filters: HackathonFiltersState;
  setFilters: React.Dispatch<React.SetStateAction<HackathonFiltersState>>;
};

const domains = [
  "All Domains",
  "AI/ML",
  "Web Development",
  "App Development",
  "Cybersecurity",
  "IoT",
  "Blockchain",
  "Data Science",
  "Cloud Computing",
  "Robotics",
  "Open Innovation",
];

const citiesByState: Record<string, string[]> = {
  "All India": ["All Cities"],
  "Andhra Pradesh": [
    "All Cities",
    "Vijayawada",
    "Visakhapatnam",
    "Guntur",
    "Tirupati",
    "Bhimavaram",
    "Kakinada",
    "Eluru",
    "Rajahmundry",
    "Nellore",
    "Anantapur",
    "Kadapa",
    "Kurnool",
    "Amaravati",
  ],
  Telangana: [
    "All Cities",
    "Hyderabad",
    "Warangal",
    "Karimnagar",
    "Nizamabad",
    "Khammam",
    "Siddipet",
    "Mahbubnagar",
    "Ramagundam",
  ],
  "Tamil Nadu": [
    "All Cities",
    "Chennai",
    "Coimbatore",
    "Madurai",
    "Tiruchirappalli",
    "Salem",
    "Tiruppur",
    "Vellore",
    "Erode",
  ],
  Karnataka: [
    "All Cities",
    "Bengaluru",
    "Mysuru",
    "Mangaluru",
    "Hubballi",
    "Belagavi",
    "Davangere",
    "Shivamogga",
  ],
  Kerala: [
    "All Cities",
    "Kochi",
    "Thiruvananthapuram",
    "Kozhikode",
    "Thrissur",
    "Kollam",
    "Kannur",
    "Alappuzha",
  ],
  Maharashtra: [
    "All Cities",
    "Mumbai",
    "Pune",
    "Nagpur",
    "Nashik",
    "Aurangabad",
    "Kolhapur",
    "Thane",
  ],
  Delhi: [
    "All Cities",
    "New Delhi",
    "Dwarka",
    "Rohini",
    "Saket",
  ],
  Gujarat: [
    "All Cities",
    "Ahmedabad",
    "Surat",
    "Vadodara",
    "Rajkot",
    "Gandhinagar",
    "Bhavnagar",
  ],
  "Uttar Pradesh": [
    "All Cities",
    "Lucknow",
    "Noida",
    "Kanpur",
    "Agra",
    "Varanasi",
    "Prayagraj",
    "Ghaziabad",
    "Meerut",
  ],
};

const states = [
  "All India",
  "Andhra Pradesh",
  "Telangana",
  "Tamil Nadu",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Delhi",
  "Gujarat",
  "Uttar Pradesh",
];

export default function HackathonFilters({
  filters,
  setFilters,
}: Props) {
  const update = (key: keyof HackathonFiltersState, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      fee: "All",
      mode: "All",
      state: "All India",
      city: "All Cities",
      domain: "All Domains",
      search: "",
    });
  };

  const availableCities =
    citiesByState[filters.state] || ["All Cities"];

  return (
    <div className="w-full rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Filter Hackathons
        </h2>

        <button
          type="button"
          onClick={clearFilters}
          className="text-sm font-medium text-[#762B45] hover:underline dark:text-[#D99AAD]"
        >
          Clear Filters
        </button>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search hackathons, cities or domains..."
          value={filters.search}
          onChange={(e) => update("search", e.target.value)}
          className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none transition focus:border-[#762B45] focus:ring-2 focus:ring-[#762B45]/10 dark:border-gray-700"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Participation Fee
          </label>

          <select
            value={filters.fee}
            onChange={(e) => update("fee", e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="All">All</option>
            <option value="Free">Free</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Event Mode
          </label>

          <select
            value={filters.mode}
            onChange={(e) => update("mode", e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="All">All Modes</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            State
          </label>

          <select
            value={filters.state}
            onChange={(e) => {
              setFilters((prev) => ({
                ...prev,
                state: e.target.value,
                city: "All Cities",
              }));
            }}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            {states.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            City
          </label>

          <select
            value={availableCities.includes(filters.city) ? filters.city : "All Cities"}
            onChange={(e) => update("city", e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            {availableCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Domain
          </label>

          <select
            value={filters.domain}
            onChange={(e) => update("domain", e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            {domains.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
