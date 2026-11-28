
"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const hasNavigated = useRef(false);

  useEffect(() => {
    if (loading || hasNavigated.current) return;

    const handleIntroComplete = (event: MessageEvent) => {
      if (event.data?.type !== "ZUNO_INTRO_COMPLETE") return;

      if (hasNavigated.current) return;

      hasNavigated.current = true;

      router.replace(user ? "/dashboard" : "/login");
    };

    window.addEventListener("message", handleIntroComplete);

    return () => {
      window.removeEventListener("message", handleIntroComplete);
    };
  }, [loading, user, router]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#14040A]">
      <iframe
        src="/zuno-intro.html"
        title="ZUNO Animated Introduction"
        className="h-full w-full border-0"
        allow="autoplay"
      />
    </main>
  );
}
