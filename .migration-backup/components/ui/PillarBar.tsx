interface PillarBarProps {
  name: string;
  score: number;
  color?: string;
}

export default function PillarBar({
  name,
  score,
  color = "var(--teal)",
}: PillarBarProps) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 5,
          fontSize: 12,
          color: "var(--muted)",
        }}
      >
        <span>{name}</span>
        <span style={{ fontWeight: 600, color: "var(--txt)" }}>{score}</span>
      </div>
      <div
        style={{
          height: 7,
          background: "var(--line)",
          borderRadius: 6,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${score}%`,
            borderRadius: 6,
            background: `linear-gradient(90deg, var(--blue), ${color})`,
            transition: "width 0.6s ease",
          }}
        />
      </div>
    </div>
  );
}
