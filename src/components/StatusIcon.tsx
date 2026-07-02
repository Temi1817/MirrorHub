import { ConnectionStatus } from "../types";

interface Props {
  status: ConnectionStatus;
  size?: number;
}

const COLORS: Record<ConnectionStatus, string> = {
  waiting:   "var(--accent-yellow)",
  connected: "var(--accent-green)",
  error:     "var(--accent-red)",
  stopped:   "var(--text-muted)",
};

const PULSE: Record<ConnectionStatus, boolean> = {
  waiting: true,
  connected: false,
  error: false,
  stopped: false,
};

export function StatusIcon({ status, size = 12 }: Props) {
  const color = COLORS[status];
  const pulse = PULSE[status];

  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {pulse && (
        <span style={{
          position: "absolute",
          width: size * 2,
          height: size * 2,
          borderRadius: "50%",
          background: color,
          opacity: 0.25,
          animation: "pulse 1.8s ease-in-out infinite",
        }} />
      )}
      <span style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: color,
        display: "block",
        flexShrink: 0,
      }} />
    </span>
  );
}
