
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [introComplete, setIntroComplete] = useState(false);

  useEffect(() => {
    const handleIntroComplete = (event: MessageEvent) => {
      if (event.data?.type === "ZUNO_INTRO_COMPLETE") {
        setIntroComplete(true);
      }
    };

    window.addEventListener("message", handleIntroComplete);

    return () => {
      window.removeEventListener("message", handleIntroComplete);
    };
  }, []);

  useEffect(() => {
    if (!introComplete || loading) return;

    router.replace(user ? "/dashboard" : "/login");
  }, [introComplete, loading, user, router]);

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
