interface PillProps {
  children: React.ReactNode;
  color?: "teal" | "amber" | "red" | "blue" | "purple";
}

const styles: Record<string, React.CSSProperties> = {
  teal:   { background: "rgba(45,212,191,.15)",  color: "var(--teal)"   },
  amber:  { background: "rgba(246,183,60,.15)",  color: "var(--amber)"  },
  red:    { background: "rgba(240,106,106,.15)", color: "var(--red)"    },
  blue:   { background: "rgba(79,156,249,.15)",  color: "var(--blue)"   },
  purple: { background: "rgba(167,139,250,.15)", color: "var(--purple)" },
};

export default function Pill({ children, color = "teal" }: PillProps) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "3px 9px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        whiteSpace: "nowrap",
        ...styles[color],
      }}
    >
      {children}
    </span>
  );
}
