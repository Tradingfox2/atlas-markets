interface TickerAvatarProps {
  ticker: string;
  iconColor?: string;
  size?: number;
  borderRadius?: number;
}

export default function TickerAvatar({
  ticker,
  iconColor = "var(--teal)",
  size = 38,
  borderRadius = 9,
}: TickerAvatarProps) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius,
        background: "var(--panel2)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.29,
        fontWeight: 700,
        color: iconColor,
        flexShrink: 0,
      }}
    >
      {ticker.slice(0, 2)}
    </div>
  );
}
