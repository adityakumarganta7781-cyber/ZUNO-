
"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail, ShieldCheck, RefreshCw, ArrowLeft, CheckCircle2 } from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

export default function VerifyEmailPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const registeredEmail = params.get("email");

    if (registeredEmail) {
      setEmail(registeredEmail.trim().toLowerCase());
    }
  }, []);

  const handleVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit verification code.");
      return;
    }

    setVerifying(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/verify-email`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Email verification failed.");
      }

      setVerified(true);
      setMessage(data.message || "Your email has been verified successfully.");
      setOtp("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setResending(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/resend-verification`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase()
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to resend verification code."
        );
      }

      setMessage(data.message || "A new verification code has been sent to your email.");
      setOtp("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend verification code."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F3F4] px-5 py-10 text-[#301B22]">
      <div className="w-full max-w-md rounded-2xl border border-[#E8DADF] bg-white p-8 shadow-xl shadow-[#641C32]/5">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#641C32] text-white shadow-lg">
            {verified ? (
              <CheckCircle2 size={32} />
            ) : (
              <ShieldCheck size={32} />
            )}
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#641C32]">
            {verified ? "Email Verified!" : "Verify Your Email"}
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#7D656D]">
            {verified
              ? "Your ZUNO account email has been successfully verified. You can now sign in."
              : "We've sent a 6-digit verification code to your email address. Enter the code below to activate your account."}
          </p>
        </div>

        {verified ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
              <CheckCircle2
                size={25}
                className="mx-auto mb-2 text-green-600"
              />
              <p className="text-sm font-medium text-green-700">
                {message || "Email verification completed successfully."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full rounded-xl bg-[#641C32] py-3 font-semibold text-white transition hover:bg-[#4F1628]"
            >
              Continue to Login
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleVerify} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Email Address
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 focus-within:border-[#641C32]">
                  <Mail size={18} className="shrink-0 text-[#8F5368]" />

                  <input
                    type="email"
                    required
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent py-3 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  6-Digit Verification Code
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  placeholder="Enter OTP"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="w-full rounded-xl border border-[#E8DADF] bg-[#F8F3F4] px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-[#641C32] outline-none transition focus:border-[#641C32]"
                />

                <p className="mt-2 text-xs text-[#7D656D]">
                  Enter the 6-digit code received in your email.
                </p>
              </div>

              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              {message && (
                <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying || resending}
                className="w-full rounded-xl bg-[#641C32] py-3 font-semibold text-white shadow-md transition hover:bg-[#4F1628] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {verifying ? "Verifying..." : "Verify Email"}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="mb-3 text-sm text-[#7D656D]">
                Didn&apos;t receive the code?
              </p>

              <button
                type="button"
                onClick={handleResend}
                disabled={resending || verifying}
                className="inline-flex items-center gap-2 font-semibold text-[#641C32] transition hover:text-[#4F1628] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={resending ? "animate-spin" : ""}
                />
                {resending ? "Sending..." : "Resend Verification Code"}
              </button>
            </div>
          </>
        )}

        <div className="mt-7 border-t border-[#E8DADF] pt-5 text-center">
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#7D656D] transition hover:text-[#641C32]"
          >
            <ArrowLeft size={16} />
            Back to Login
          </button>
        </div>

      </div>
    </main>
  );
}
