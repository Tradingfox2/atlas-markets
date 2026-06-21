/**
 * Compliance disclaimers (RESEARCH.md §8.3 / §8.4).
 *
 * - "standing": the educational-only / not-advice notice that must appear on
 *   every screen showing analysis (MiFID II publisher's exclusion + consumer
 *   protection).
 * - "ai": the EU AI Act Art. 50 transparency label. MUST be co-located with the
 *   AI-generated output it refers to — not in a footer.
 */

interface DisclaimerProps {
  variant?: "standing" | "ai";
  style?: React.CSSProperties;
}

const box = (accent: string): React.CSSProperties => ({
  padding: "12px 16px",
  background: `rgba(${accent},.06)`,
  borderRadius: 8,
  border: `1px solid rgba(${accent},.2)`,
});

const text: React.CSSProperties = {
  margin: 0,
  fontSize: 11,
  color: "var(--muted)",
  lineHeight: 1.5,
};

export default function Disclaimer({ variant = "standing", style }: DisclaimerProps) {
  if (variant === "ai") {
    return (
      <div style={{ ...box("167,139,250"), ...style }}>
        <p style={text}>
          <strong style={{ color: "var(--purple)" }}>AI-generated.</strong> This
          analysis is produced with AI assistance and may contain errors. It is
          for educational purposes only and does not constitute investment advice.
          Verify all data independently before making any decision.
        </p>
      </div>
    );
  }

  return (
    <div style={{ ...box("79,156,249"), ...style }}>
      <p style={text}>
        <strong style={{ color: "var(--blue)" }}>For educational and
        informational purposes only.</strong> Not investment advice, not a
        recommendation, not an offer or solicitation. Atlas Markets is not a
        broker, investment adviser, or custodian. Investing involves risk,
        including possible loss of principal. Past performance is not a reliable
        indicator of future results.
      </p>
    </div>
  );
}
