import { useEffect, useRef, useState } from "react";
import { ConnectionStatus, DeviceSlot } from "../types";

const STATUS_LABEL: Record<ConnectionStatus, string> = {
  stopped:   "Остановлено",
  waiting:   "Ожидание…",
  connected: "Подключено",
  error:     "Ошибка",
};

const DOT_COLOR: Record<ConnectionStatus, string> = {
  stopped:   "rgba(255,255,255,0.15)",
  waiting:   "#f59e0b",
  connected: "#22c55e",
  error:     "#ef4444",
};

function useDuration(connectedAt: number | null): string {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!connectedAt) return;
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [connectedAt]);

  if (!connectedAt) return "";
  const secs = Math.floor((Date.now() - connectedAt) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface Props {
  slot: DeviceSlot;
  canRemove: boolean;
  onStart: () => void;
  onStop: () => void;
  onRemove: () => void;
  onRename: (name: string) => void;
  onOpenInstructions: () => void;
}

export function SlotCard({ slot, canRemove, onStart, onStop, onRemove, onRename, onOpenInstructions }: Props) {
  const isRunning = slot.status === "waiting" || slot.status === "connected";
  const duration = useDuration(slot.connectedAt);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(slot.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setDraft(slot.name); }, [slot.name]);

  function commitRename() {
    const trimmed = draft.trim();
    if (trimmed) onRename(trimmed);
    else setDraft(slot.name);
    setEditing(false);
  }

  function startEdit() {
    if (isRunning) return;
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }

  return (
    <div style={S.card}>
      {/* Left: dot + name + status */}
      <div style={S.left}>
        <span style={{
          ...S.dot,
          background: DOT_COLOR[slot.status],
          boxShadow: slot.status === "connected"
            ? "0 0 8px rgba(34,197,94,0.5)"
            : slot.status === "waiting"
            ? "0 0 8px rgba(245,158,11,0.4)"
            : "none",
          animation: slot.status === "waiting" ? "orbPulse 2s ease-in-out infinite" : "none",
        }} />

        <div style={S.info}>
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={e => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") { setDraft(slot.name); setEditing(false); }
              }}
              style={S.nameInput}
              maxLength={40}
            />
          ) : (
            <span
              style={{ ...S.name, cursor: isRunning ? "default" : "text" }}
              title={isRunning ? undefined : "Нажмите чтобы переименовать"}
              onClick={startEdit}
            >
              {slot.name}
            </span>
          )}

          <span style={S.statusText}>
            {STATUS_LABEL[slot.status]}
            {slot.status === "connected" && duration && (
              <span style={S.timer}>{duration}</span>
            )}
            {slot.status === "connected" && slot.connectedDevice && (() => {
              const m = slot.connectedDevice.match(/\(([^)]+)\)/);
              const ip = m ? m[1] : null;
              return ip ? <span style={S.ip}>{ip}</span> : null;
            })()}
            {slot.status === "error" && slot.errorMessage && (
              <span style={{ color: "#ef4444", marginLeft: 6 }}>— {slot.errorMessage}</span>
            )}
          </span>
        </div>
      </div>

      {/* Right: actions */}
      <div style={S.actions}>
        {slot.status === "stopped" || slot.status === "error" ? (
          <ActionBtn onClick={onStart} accent>▶</ActionBtn>
        ) : (
          <ActionBtn onClick={onStop} danger>■</ActionBtn>
        )}

        {!isRunning && (
          <ActionBtn onClick={onOpenInstructions} title="Инструкция">?</ActionBtn>
        )}

        {canRemove && !isRunning && (
          <ActionBtn onClick={onRemove} title="Удалить слот">×</ActionBtn>
        )}
      </div>
    </div>
  );
}

function ActionBtn({ onClick, children, accent, danger, title }: {
  onClick: () => void;
  children: React.ReactNode;
  accent?: boolean;
  danger?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        fontSize: 14,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        background: accent
          ? "var(--accent)"
          : danger
          ? "rgba(239,68,68,0.12)"
          : "rgba(255,255,255,0.04)",
        color: accent
          ? "#fff"
          : danger
          ? "#ef4444"
          : "var(--text-muted)",
      }}
    >
      {children}
    </button>
  );
}

const S: Record<string, React.CSSProperties> = {
  card: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 16px",
    background: "var(--bg-card)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    gap: 12,
  },
  left: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    flexShrink: 0,
    transition: "background 0.4s, box-shadow 0.4s",
  },
  info: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    fontWeight: 600,
    color: "var(--text-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  nameInput: {
    fontSize: 14,
    fontWeight: 600,
    color: "var(--text-primary)",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid var(--accent)",
    borderRadius: 6,
    padding: "1px 6px",
    outline: "none",
    fontFamily: "inherit",
    width: 160,
  },
  statusText: {
    fontSize: 12,
    color: "var(--text-muted)",
    display: "flex",
    alignItems: "center",
    gap: 0,
  },
  timer: {
    marginLeft: 8,
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
    color: "#22c55e",
    fontSize: 12,
  },
  ip: {
    marginLeft: 8,
    fontSize: 11,
    color: "rgba(255,255,255,0.28)",
    fontVariantNumeric: "tabular-nums",
  },
  actions: {
    display: "flex",
    gap: 4,
    flexShrink: 0,
  },
};
