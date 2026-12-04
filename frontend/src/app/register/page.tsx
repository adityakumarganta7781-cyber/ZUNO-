
"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  parsePhoneNumberFromString,
  type CountryCode
} from "libphonenumber-js";
import {
  UserPlus,
  Mail,
  Lock,
  Phone,
  User,
  GraduationCap,
  BookOpen,
  Building2,
  BookMarked,
  Eye,
  EyeOff,
  ChevronDown,
  Search
} from "lucide-react";

type Role = "student" | "faculty";

type University = {
  id: string;
  name: string;
  courses: string[];
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production" ? "" : "http://localhost:5001")
).replace(/\/+$/, "");

const countries: {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
  maxLength: number;
}[] = [
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳", maxLength: 10 },
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸", maxLength: 10 },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪", maxLength: 13 },
  { code: "KR", name: "South Korea", dialCode: "+82", flag: "🇰🇷", maxLength: 11 },
  { code: "JP", name: "Japan", dialCode: "+81", flag: "🇯🇵", maxLength: 10 }
];

export default function RegisterPage() {
  const router = useRouter();
  const { register, loading, user } = useAuth();

  const [role, setRole] = useState<Role>("student");
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>("IN");
  const [showPassword, setShowPassword] = useState(false);

  const [universities, setUniversities] = useState<University[]>([]);
  const [universitiesLoading, setUniversitiesLoading] = useState(true);
  const [universitiesError, setUniversitiesError] = useState("");
  const [universitySearch, setUniversitySearch] = useState("");
  const [showUniversityOptions, setShowUniversityOptions] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    university: "",
    course: "",
    year: ""
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isActive = true;

    const fetchUniversities = async () => {
      try {
        const response = await fetch(`${API_URL}/api/universities`, {
          method: "GET",
          headers: {
            Accept: "application/json"
          },
          cache: "no-store"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load universities.");
        }

        if (isActive) {
          setUniversities(
            Array.isArray(data.universities) ? data.universities : []
          );
        }
      } catch (err) {
        if (isActive) {
          setUniversitiesError(
            err instanceof Error
              ? err.message
              : "Unable to load universities. Please refresh the page."
          );
        }
      } finally {
        if (isActive) {
          setUniversitiesLoading(false);
        }
      }
    };

    void fetchUniversities();

    return () => {
      isActive = false;
    };
  }, []);

  const selectedUniversity = universities.find(
    (university) => university.name === form.university
  );

  const availableCourses = selectedUniversity?.courses ?? [];

  const filteredUniversities = universities.filter((university) =>
    university.name.toLowerCase().includes(universitySearch.trim().toLowerCase())
  );

  const selectedCountryConfig = countries.find(
    (country) => country.code === selectedCountry
  );

  const phoneNumber = form.phone.trim()
    ? parsePhoneNumberFromString(form.phone, selectedCountry)
    : undefined;

  const isPhoneValid =
    !!phoneNumber &&
    phoneNumber.isValid() &&
    form.phone.length <= (selectedCountryConfig?.maxLength ?? 15) &&
    (selectedCountry !== "IN" || form.phone.length === 10);

  const handlePhoneChange = (value: string) => {
    const digits = value.replace(/\D/g, "");
    const maxLength = selectedCountryConfig?.maxLength ?? 15;

    setForm({
      ...form,
      phone: digits.slice(0, maxLength)
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!phoneNumber || !isPhoneValid) {
      setError("Please enter a valid phone number for the selected country.");
      return;
    }

    setSubmitting(true);

    try {
      const registrationData = {
        ...form,
        phone: phoneNumber.number,
        role,
        year: role === "student" ? form.year : ""
      };

      await register(registrationData);

      router.push(
        `/verify-email?email=${encodeURIComponent(
          form.email.trim().toLowerCase()
        )}`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F8F3F4] text-[#641C32]">
        Loading...
      </div>
    );
  }

  if (user) {
    const dashboard =
      user.role === "faculty" ? "/faculty-dashboard" : "/dashboard";

    return (
      <div className="grid min-h-screen place-items-center bg-[#F8F3F4]">
        <Link
          href={dashboard}
          className="rounded-xl bg-[#641C32] px-6 py-3 font-semibold text-white"
        >
          Go to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F3F4] px-5 py-10 text-[#301B22]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E8DADF] bg-white p-8 shadow-xl shadow-[#641C32]/5">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#641C32] text-white shadow-lg">
            <UserPlus size={27} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#641C32]">
            Join ZUNO
          </h1>

          <p className="mt-2 text-sm text-[#7D656D]">
            Discover. Connect. Build. Grow.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="mb-3 block text-sm font-semibold">
              Choose your account type
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setRole("student");
                  setForm((current) => ({ ...current, course: "" }));
                }}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition ${
                  role === "student"
                    ? "border-[#641C32] bg-[#F8F3F4] text-[#641C32]"
                    : "border-[#E8DADF] text-[#7D656D] hover:border-[#B98A99]"
                }`}
              >
                <GraduationCap size={27} />
                <span className="font-semibold">Student</span>
                <span className="text-xs">Student account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole("faculty");
                  setForm((current) => ({ ...current, course: "" }));
                }}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition ${
                  role === "faculty"
                    ? "border-[#641C32] bg-[#F8F3F4] text-[#641C32]"
                    : "border-[#E8DADF] text-[#7D656D] hover:border-[#B98A99]"
                }`}
              >
                <BookOpen size={27} />
                <span className="font-semibold">Faculty</span>
                <span className="text-xs">Faculty account</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Full name
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 focus-within:border-[#641C32]">
              <User size={18} className="text-[#8F5368]" />
              <input
                required
                type="text"
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className="w-full bg-transparent py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Email address
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 focus-within:border-[#641C32]">
              <Mail size={18} className="text-[#8F5368]" />
              <input
                required
                type="email"
                placeholder="Enter your email"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                className="w-full bg-transparent py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Phone number
            </label>

            <div className="flex items-center rounded-xl border border-[#E8DADF] bg-[#F8F3F4] focus-within:border-[#641C32]">

              <Phone
                size={18}
                className="ml-4 shrink-0 text-[#8F5368]"
              />

              <div className="relative ml-2 shrink-0">
                <select
                  value={selectedCountry}
                  onChange={(e) => {
                    setSelectedCountry(e.target.value as CountryCode);
                    setForm({ ...form, phone: "" });
                  }}
                  aria-label="Select country"
                  className="max-w-[125px] appearance-none bg-transparent py-3 pl-2 pr-7 text-sm font-medium outline-none"
                >
                  {countries.map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.flag} {country.dialCode}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#8F5368]"
                />
              </div>

              <div className="h-7 w-px bg-[#E8DADF]" />

              <input
                required
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={selectedCountryConfig?.maxLength ?? 15}
                placeholder="Enter phone number"
                value={form.phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                className="min-w-0 w-full bg-transparent px-3 py-3 outline-none"
              />
            </div>

            <p className="mt-2 text-xs text-[#7D656D]">
              {selectedCountryConfig?.name} ({selectedCountryConfig?.dialCode})
              {" · "}
              Maximum {selectedCountryConfig?.maxLength} digits
            </p>

            {form.phone.length > 0 && !isPhoneValid && (
              <p className="mt-1 text-xs text-red-500">
                Enter a valid phone number for this country.
              </p>
            )}

            {isPhoneValid && (
              <p className="mt-1 text-xs text-green-700">
                Valid phone number
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              University / Institution
            </label>

            <div className="relative">
              <div className="flex items-center gap-3 rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 focus-within:border-[#641C32]">
                <Building2 size={18} className="shrink-0 text-[#8F5368]" />
                <input
                  required
                  type="text"
                  role="combobox"
                  aria-label="Search and select university"
                  aria-autocomplete="list"
                  aria-expanded={showUniversityOptions}
                  aria-controls="university-options"
                  autoComplete="off"
                  placeholder={
                    universitiesLoading
                      ? "Loading universities..."
                      : "Search your university..."
                  }
                  value={showUniversityOptions ? universitySearch : form.university}
                  disabled={universitiesLoading || !!universitiesError}
                  onFocus={() => {
                    setUniversitySearch("");
                    setShowUniversityOptions(true);
                  }}
                  onBlur={() => {
                    setShowUniversityOptions(false);
                    setUniversitySearch("");
                  }}
                  onChange={(e) => {
                    setUniversitySearch(e.target.value);
                    setShowUniversityOptions(true);
                    if (form.university) {
                      setForm((current) => ({
                        ...current,
                        university: "",
                        course: ""
                      }));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setShowUniversityOptions(false);
                      setUniversitySearch("");
                    }
                    if (e.key === "Enter" && showUniversityOptions && filteredUniversities.length > 0) {
                      e.preventDefault();
                      const university = filteredUniversities[0];
                      setForm((current) => ({
                        ...current,
                        university: university.name,
                        course: ""
                      }));
                      setUniversitySearch("");
                      setShowUniversityOptions(false);
                    }
                  }}
                  className="w-full min-w-0 bg-transparent py-3 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
                <Search size={17} className="shrink-0 text-[#8F5368]" />
              </div>

              {showUniversityOptions && !universitiesLoading && !universitiesError && (
                <div
                  id="university-options"
                  role="listbox"
                  className="absolute z-30 mt-2 max-h-60 w-full overflow-y-auto rounded-xl border border-[#E8DADF] bg-white p-1 shadow-xl"
                >
                  {filteredUniversities.length > 0 ? (
                    filteredUniversities.map((university) => (
                      <button
                        key={university.id}
                        type="button"
                        role="option"
                        aria-selected={form.university === university.name}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setForm((current) => ({
                            ...current,
                            university: university.name,
                            course: ""
                          }));
                          setUniversitySearch("");
                          setShowUniversityOptions(false);
                        }}
                        className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-[#301B22] transition hover:bg-[#F8F3F4] focus:bg-[#F8F3F4] focus:outline-none"
                      >
                        {university.name}
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-sm text-[#7D656D]">
                      No universities found. Try another search.
                    </p>
                  )}
                </div>
              )}
            </div>

            {universitiesError && (
              <p className="mt-2 text-xs text-red-500">
                {universitiesError} Please refresh the page and try again.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              {role === "student" ? "Course / Program" : "Department"}
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 focus-within:border-[#641C32]">
              <BookMarked size={18} className="shrink-0 text-[#8F5368]" />

              {role === "student" ? (
                <select
                  required
                  value={form.course}
                  disabled={!selectedUniversity || availableCourses.length === 0}
                  onChange={(e) =>
                    setForm({ ...form, course: e.target.value })
                  }
                  className="w-full bg-transparent py-3 outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">
                    {!form.university
                      ? "Select a university first"
                      : availableCourses.length === 0
                        ? "No courses available"
                        : "Select your course"}
                  </option>
                  {availableCourses.map((course) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  type="text"
                  placeholder="e.g. Department of Biotechnology"
                  value={form.course}
                  onChange={(e) =>
                    setForm({ ...form, course: e.target.value })
                  }
                  className="w-full bg-transparent py-3 outline-none"
                />
              )}
            </div>

            {role === "student" &&
              selectedUniversity &&
              availableCourses.length === 0 && (
                <p className="mt-2 text-xs text-[#7D656D]">
                  No courses are currently listed for this university. Please
                  contact the ZUNO team to update its course list.
                </p>
              )}
          </div>

          {role === "student" && (
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Current year of study
              </label>

              <select
                required
                value={form.year}
                onChange={(e) =>
                  setForm({ ...form, year: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 py-3 outline-none focus:border-[#641C32]"
              >
                <option value="">Select your year</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
                <option value="5">5th Year</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Password
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 focus-within:border-[#641C32]">
              <Lock size={18} className="shrink-0 text-[#8F5368]" />

              <input
                required
                type={showPassword ? "text" : "password"}
                minLength={8}
                placeholder="Create a password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                className="w-full bg-transparent py-3 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="shrink-0 text-[#8F5368] hover:text-[#641C32]"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#641C32] py-3 font-semibold text-white shadow-md transition hover:bg-[#4F1628] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? "Creating account..."
              : `Create ${role === "student" ? "Student" : "Faculty"} Account`}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#7D656D]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#641C32] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
