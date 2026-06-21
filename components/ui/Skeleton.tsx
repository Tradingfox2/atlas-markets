"use client";

export default function Skeleton({
  width,
  height = 14,
  borderRadius = 6,
  style,
}: {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className="skeleton"
      style={{
        width: width ?? "100%",
        height,
        borderRadius,
        ...style,
      }}
    />
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: "var(--radius)",
        padding: 18,
      }}
    >
      <Skeleton width="40%" height={16} style={{ marginBottom: 14 }} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          width={`${70 + Math.random() * 30}%`}
          height={12}
          style={{ marginBottom: i < lines - 1 ? 10 : 0 }}
        />
      ))}
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0" }}>
      <Skeleton width={36} height={36} borderRadius={10} />
      <div style={{ flex: 1 }}>
        <Skeleton width="60%" height={13} style={{ marginBottom: 6 }} />
        <Skeleton width="40%" height={11} />
      </div>
      <Skeleton width={50} height={22} borderRadius={999} />
    </div>
  );
}
