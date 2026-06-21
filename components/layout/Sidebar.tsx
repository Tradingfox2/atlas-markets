"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Dashboard", icon: "⊞" },
  { href: "/asset", label: "Asset Analysis", icon: "◎" },
  { href: "/research", label: "Quant Research", icon: "Σ" },
  { href: "/insights", label: "Insights", icon: "◫" },
  { href: "/screener", label: "Screener", icon: "⌗" },
  { href: "/discover", label: "Discover", icon: "✦" },
  { href: "/calendar", label: "Calendar", icon: "▦" },
  { href: "/ipo", label: "IPO Center", icon: "◈" },
  { href: "/reviews", label: "Reviews", icon: "☰" },
];

export default function Sidebar({ collapsed }: { collapsed?: boolean }) {
  const pathname = usePathname();

  return (
    <aside
      style={{
        width: collapsed ? 60 : 230,
        minWidth: collapsed ? 60 : 230,
        background: "linear-gradient(180deg,#101725,#0c1118)",
        borderRight: "1px solid var(--line)",
        padding: collapsed ? "20px 8px" : "20px 14px",
        position: "sticky",
        top: 0,
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transition: "width 0.2s, min-width 0.2s, padding 0.2s",
      }}
    >
      {/* Brand */}
      <div style={{ marginBottom: 28, padding: collapsed ? "4px 0" : "4px 10px", textAlign: collapsed ? "center" : "left" }}>
        <div
          style={{
            fontSize: collapsed ? 20 : 18,
            fontWeight: 700,
            color: "var(--teal)",
            letterSpacing: "-0.3px",
          }}
        >
          {collapsed ? "A" : "Atlas Markets"}
        </div>
        {!collapsed && (
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
            pocket financial analyst
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1 }}>
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: collapsed ? "center" : "flex-start",
                gap: collapsed ? 0 : 10,
                padding: collapsed ? "10px 0" : "9px 12px",
                borderRadius: 10,
                marginBottom: 3,
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                color: active ? "var(--teal)" : "var(--muted)",
                background: active ? "rgba(45,212,191,.1)" : "transparent",
                borderLeft: active
                  ? "3px solid var(--teal)"
                  : "3px solid transparent",
                transition: "all 0.15s",
                textDecoration: "none",
              }}
            >
              <span style={{ fontSize: collapsed ? 18 : 15, opacity: active ? 1 : 0.6 }}>
                {item.icon}
              </span>
              {!collapsed && item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div
          style={{
            borderTop: "1px solid var(--line)",
            paddingTop: 14,
            fontSize: 11,
            color: "var(--muted)",
            lineHeight: 1.5,
          }}
        >
          For educational purposes only.
          <br />
          Not investment advice.
        </div>
      )}
    </aside>
  );
}
