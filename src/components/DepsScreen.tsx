import { DepsStatus } from "../types";

interface Props {
  deps: DepsStatus | null;
  onRetry: () => void;
}

interface DepRowProps {
  label: string;
  ok: boolean;
  detail: string;
  installUrl?: string;
  installLabel?: string;
}

function DepRow({ label, ok, detail, installUrl, installLabel }: DepRowProps) {
  return (
    <div style={{
      display: "flex",
      alignItems: "flex-start",
      gap: 14,
      padding: "14px 16px",
      background: ok ? "rgba(34,197,94,0.05)" : "rgba(239,68,68,0.05)",
      border: `1px solid ${ok ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)"}`,
      borderRadius: 10,
      marginBottom: 8,
    }}>
      <span style={{
        width: 20,
        height: 20,
        borderRadius: "50%",
        background: ok ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
        color: ok ? "#22c55e" : "#ef4444",
        fontSize: 11,
        fontWeight: 800,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        marginTop: 1,
      }}>
        {ok ? "✓" : "✕"}
      </span>
      <div style={{ flex: 1 }}>
        <div style={{
          fontWeight: 600,
          fontSize: 14,
          color: ok ? "#22c55e" : "#ef4444",
          marginBottom: 4,
        }}>
          {label}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6 }}>
          {detail}
        </div>
        {!ok && installUrl && (
          <a
            href={installUrl}
            target="_blank"
            rel="noreferrer"
            style={{ display: "inline-block", marginTop: 8, fontSize: 12, color: "var(--accent)" }}
          >
            {installLabel ?? "Скачать →"}
          </a>
        )}
      </div>
    </div>
  );
}

export function DepsScreen({ deps, onRetry }: Props) {
  if (!deps) {
    return (
      <div style={S.center}>
        <div style={S.spinner} />
        <p style={{ color: "var(--text-muted)", marginTop: 18, fontSize: 13 }}>
          Проверка компонентов…
        </p>
      </div>
    );
  }

  const allOk = deps.bonjour && deps.gstreamer && deps.uxplay;

  return (
    <div style={S.container}>
      <div style={S.card}>
        <div style={S.cardHeader}>
          <div style={{
            width: 40, height: 40, borderRadius: "50%",
            background: allOk ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, marginBottom: 14,
          }}>
            {allOk ? "✓" : "!"}
          </div>
          <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6, letterSpacing: "-0.3px" }}>
            {allOk ? "Всё готово" : "Нужны компоненты"}
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: 13, lineHeight: 1.6 }}>
            {allOk
              ? "Все зависимости найдены. Приложение готово к работе."
              : "Без этих компонентов приём трансляции невозможен."}
          </p>
        </div>

        <div style={{ marginTop: 20 }}>
          <DepRow
            label="uxplay-windows"
            ok={deps.uxplay}
            detail={deps.uxplay
              ? "Найден. AirPlay-приёмник готов."
              : "Не найден. Установите через MSI или распакуйте рядом с приложением."}
            installUrl="https://github.com/leapbtw/uxplay-windows/releases/latest"
            installLabel="Скачать uxplay-windows →"
          />
          <DepRow
            label="mDNS / Bonjour"
            ok={deps.bonjour}
            detail={deps.bonjour
              ? "Доступен. iPhone увидит компьютер в списке AirPlay."
              : "Не обнаружен. В uxplay-windows встроен. Для uxplay.exe нужен Apple Bonjour."}
            installUrl="https://support.apple.com/kb/DL999"
            installLabel="Скачать Bonjour →"
          />
          <DepRow
            label="GStreamer"
            ok={deps.gstreamer}
            detail={deps.gstreamer
              ? "Найден. Видеодекодирование доступно."
              : "Не найден. В uxplay-windows встроен. Для uxplay.exe установите пакет MSVC 64-бит."}
            installUrl="https://gstreamer.freedesktop.org/download/"
            installLabel="Скачать GStreamer →"
          />
        </div>

        <button onClick={onRetry} style={S.btn}>
          Проверить снова
        </button>
      </div>
    </div>
  );
}

const S: Record<string, React.CSSProperties> = {
  center: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  spinner: {
    width: 32,
    height: 32,
    border: "2px solid var(--border)",
    borderTopColor: "var(--accent)",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  container: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    overflowY: "auto",
  },
  card: {
    background: "var(--bg-card)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: "28px 24px",
    width: "100%",
    maxWidth: 480,
    boxShadow: "var(--shadow)",
  },
  cardHeader: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    paddingBottom: 20,
    borderBottom: "1px solid var(--border)",
  },
  btn: {
    marginTop: 16,
    width: "100%",
    padding: "12px 0",
    borderRadius: 10,
    background: "var(--accent)",
    color: "#fff",
    fontWeight: 600,
    fontSize: 14,
  },
};
