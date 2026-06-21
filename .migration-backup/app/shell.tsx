"use client";

import { useState, useEffect } from "react";
import { TierProvider } from "@/context/TierContext";
import Sidebar from "@/components/layout/Sidebar";

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [query]);
  return matches;
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const isMobile = useMediaQuery("(max-width: 800px)");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) setMobileOpen(false);
  }, [isMobile]);

  return (
    <TierProvider>
      <div style={{ display: "flex", minHeight: "100vh", position: "relative" }}>
        {/* Mobile hamburger */}
        {isMobile && !mobileOpen && (
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            style={{
              position: "fixed",
              top: 14,
              left: 14,
              zIndex: 20,
              width: 36,
              height: 36,
              borderRadius: 8,
              border: "1px solid var(--line)",
              background: "var(--panel)",
              color: "var(--teal)",
              fontSize: 18,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ☰
          </button>
        )}

        {/* Sidebar — overlay on mobile, inline on desktop */}
        {isMobile ? (
          mobileOpen && (
            <>
              <div
                onClick={() => setMobileOpen(false)}
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,.5)",
                  zIndex: 14,
                }}
              />
              <div style={{ position: "fixed", top: 0, left: 0, zIndex: 15, height: "100vh" }}>
                <Sidebar />
              </div>
            </>
          )
        ) : (
          <Sidebar />
        )}

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            marginLeft: isMobile ? 0 : undefined,
          }}
        >
          {children}
        </div>
      </div>
    </TierProvider>
  );
}
