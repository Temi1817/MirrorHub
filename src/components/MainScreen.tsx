import { DeviceSlot, GlobalConfig } from "../types";
import { SlotCard } from "./SlotCard";

interface Props {
  slots: DeviceSlot[];
  globalConfig: GlobalConfig;
  onStart: (slot: DeviceSlot) => void;
  onStop: (slotId: string) => void;
  onAdd: () => void;
  onRemove: (slotId: string) => void;
  onRename: (slotId: string, name: string) => void;
  onOpenSettings: () => void;
  onOpenInstructions: (slotName: string) => void;
}

export function MainScreen({
  slots, globalConfig,
  onStart, onStop, onAdd, onRemove, onRename,
  onOpenSettings, onOpenInstructions,
}: Props) {
  const canAdd = slots.length < 4;

  return (
    <div style={S.layout}>
      <header style={S.header}>
        <div style={S.logo}>
          <LogoMark />
          <span style={S.logoText}>MirrorHub</span>
        </div>
        <div style={S.headerRight}>
          <span style={S.slotCount}>{slots.length}/4 устройства</span>
          <IconBtn title="Настройки" onClick={onOpenSettings}>
            <GearIcon />
          </IconBtn>
        </div>
      </header>

      <main style={S.main}>
        <div style={S.list}>
          {slots.map(slot => (
            <SlotCard
              key={slot.id}
              slot={slot}
              canRemove={slots.length > 1}
              onStart={() => onStart(slot)}
              onStop={() => onStop(slot.id)}
              onRemove={() => onRemove(slot.id)}
              onRename={(name) => onRename(slot.id, name)}
              onOpenInstructions={() => onOpenInstructions(slot.name)}
            />
          ))}

          {canAdd && (
            <button style={S.addBtn} onClick={onAdd}>
              <span style={S.addIcon}>+</span>
              <span style={S.addText}>Добавить устройство</span>
            </button>
          )}
        </div>

        {slots.every(s => s.status === "stopped" || s.status === "error") && (
          <p style={S.hint}>
            Нажмите ▶ рядом с устройством, затем на iPhone:<br />
            Пункт управления → Повтор экрана → выберите имя
          </p>
        )}
      </main>

      <footer style={S.footer}>
        <span style={S.footerText}>
          {globalConfig.resolution}&ensp;·&ensp;{globalConfig.fps} fps&ensp;·&ensp;{globalConfig.bitrate} Kbps
        </span>
      </footer>
    </div>
  );
}

function LogoMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="1" y="1" width="7" height="7" rx="2" fill="white" opacity="0.9"/>
      <rect x="10" y="1" width="7" height="7" rx="2" fill="white" opacity="0.35"/>
      <rect x="1" y="10" width="7" height="7" rx="2" fill="white" opacity="0.35"/>
      <rect x="10" y="10" width="7" height="7" rx="2" fill="white" opacity="0.9"/>
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor">
      <path d="M5.85 1.5h3.3l.36 1.44a4.5 4.5 0 0 1 1.08.63l1.44-.45 1.65 2.86-1.08.99a4.5 4.5 0 0 1 0 1.26l1.08.99-1.65 2.86-1.44-.45A4.5 4.5 0 0 1 9.21 12.06l-.36 1.44H5.85l-.36-1.44A4.5 4.5 0 0 1 4.41 11.43l-1.44.45L1.32 9.02l1.08-.99a4.5 4.5 0 0 1 0-1.26L1.32 5.78l1.65-2.86 1.44.45A4.5 4.5 0 0 1 5.49 2.94L5.85 1.5ZM7.5 9.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z"/>
    </svg>
  );
}

function IconBtn({ title, onClick, children }: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button title={title} onClick={onClick} style={S.iconBtn}>
      {children}
    </button>
  );
}

const S: Record<string, React.CSSProperties> = {
  layout: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 20px",
    borderBottom: "1px solid var(--border)",
    flexShrink: 0,
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    color: "var(--text-primary)",
  },
  logoText: {
    fontWeight: 700,
    fontSize: 14,
    letterSpacing: "-0.3px",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  slotCount: {
    fontSize: 12,
    color: "var(--text-muted)",
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 7,
    background: "transparent",
    color: "var(--text-muted)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "none",
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    padding: "20px 20px 0",
    gap: 16,
    overflowY: "auto",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  addBtn: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "14px 16px",
    background: "transparent",
    border: "1px dashed rgba(255,255,255,0.1)",
    borderRadius: 12,
    color: "var(--text-muted)",
    cursor: "pointer",
    width: "100%",
    textAlign: "left",
  },
  addIcon: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    background: "rgba(255,255,255,0.06)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 16,
    flexShrink: 0,
  },
  addText: {
    fontSize: 13,
    fontWeight: 500,
  },
  hint: {
    fontSize: 12,
    color: "var(--text-muted)",
    textAlign: "center",
    lineHeight: 1.8,
    paddingBottom: 4,
  },
  footer: {
    padding: "10px 20px",
    borderTop: "1px solid var(--border)",
    flexShrink: 0,
    display: "flex",
    justifyContent: "center",
  },
  footerText: {
    fontSize: 11,
    color: "var(--text-muted)",
  },
};
