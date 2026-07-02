import { useState } from "react";
import { GlobalConfig } from "../types";

interface Props {
  config: GlobalConfig;
  onSave: (config: GlobalConfig) => void;
  onClose: () => void;
}

const RESOLUTIONS = ["1920x1080", "1280x720", "854x480"];
const FPS_OPTIONS = [60, 30, 24];
const BITRATE_OPTIONS = [10000, 5000, 2000, 1000];

export function SettingsModal({ config, onSave, onClose }: Props) {
  const [local, setLocal] = useState<GlobalConfig>({ ...config });

  function handleSave() {
    onSave(local);
    onClose();
  }

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.modal} onClick={(e) => e.stopPropagation()}>
        <div style={S.header}>
          <h2 style={S.title}>Настройки качества</h2>
          <button onClick={onClose} style={S.closeBtn}>✕</button>
        </div>

        <p style={S.subtitle}>Применяется ко всем устройствам</p>

        <div style={S.form}>
          <Field label="Разрешение">
            <Select
              value={local.resolution}
              options={RESOLUTIONS}
              onChange={(v) => setLocal({ ...local, resolution: v })}
            />
          </Field>

          <Field label="Частота кадров">
            <Select
              value={String(local.fps)}
              options={FPS_OPTIONS.map(String)}
              labels={FPS_OPTIONS.map(f => `${f} fps`)}
              onChange={(v) => setLocal({ ...local, fps: Number(v) })}
            />
          </Field>

          <Field label="Битрейт">
            <Select
              value={String(local.bitrate)}
              options={BITRATE_OPTIONS.map(String)}
              labels={BITRATE_OPTIONS.map(b => `${b} Kbps`)}
              onChange={(v) => setLocal({ ...local, bitrate: Number(v) })}
            />
          </Field>
        </div>

        <div style={S.actions}>
          <button onClick={onClose} style={S.btnSecondary}>Отмена</button>
          <button onClick={handleSave} style={S.btnPrimary}>Сохранить</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={S.label}>{label}</label>
      {children}
    </div>
  );
}

function Select({ value, options, labels, onChange }: {
  value: string;
  options: string[];
  labels?: string[];
  onChange: (v: string) => void;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={S.select}>
      {options.map((o, i) => (
        <option key={o} value={o}>{labels ? labels[i] : o}</option>
      ))}
    </select>
  );
}

const S: Record<string, React.CSSProperties> = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
    backdropFilter: "blur(4px)",
  },
  modal: {
    background: "#141414",
    border: "1px solid var(--border-strong)",
    borderRadius: 16,
    padding: "22px 22px 20px",
    width: 360,
    boxShadow: "var(--shadow)",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: "-0.3px",
  },
  subtitle: {
    fontSize: 12,
    color: "var(--text-muted)",
    marginBottom: 18,
  },
  closeBtn: {
    background: "transparent",
    color: "var(--text-muted)",
    fontSize: 16,
    padding: "2px 6px",
    borderRadius: 6,
    border: "none",
  },
  form: {
    borderTop: "1px solid var(--border)",
    paddingTop: 16,
  },
  label: {
    display: "block",
    fontSize: 11,
    fontWeight: 600,
    color: "var(--text-muted)",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  select: {
    width: "100%",
    padding: "9px 12px",
    background: "var(--bg-hover)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--text-primary)",
    fontSize: 14,
    fontFamily: "inherit",
    outline: "none",
    cursor: "pointer",
  },
  actions: {
    display: "flex",
    gap: 8,
    marginTop: 20,
    paddingTop: 16,
    borderTop: "1px solid var(--border)",
  },
  btnPrimary: {
    flex: 1,
    padding: "10px 0",
    borderRadius: 8,
    background: "var(--accent)",
    color: "#fff",
    fontWeight: 600,
    fontSize: 14,
    border: "none",
    cursor: "pointer",
  },
  btnSecondary: {
    flex: 1,
    padding: "10px 0",
    borderRadius: 8,
    background: "var(--bg-hover)",
    color: "var(--text-secondary)",
    fontWeight: 500,
    fontSize: 14,
    border: "none",
    cursor: "pointer",
  },
};
