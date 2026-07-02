interface Props {
  deviceName: string;
  onClose: () => void;
}

export function InstructionsScreen({ deviceName, onClose }: Props) {
  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={panelStyle} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Как подключить iPhone</h2>
          <button onClick={onClose} style={closeBtnStyle}>✕</button>
        </div>

        <div style={{ overflowY: "auto", flex: 1, paddingRight: 4 }}>
          <p style={{ color: "var(--text-secondary)", fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
            Убедитесь, что iPhone и компьютер находятся в одной Wi-Fi сети.
          </p>

          <ol style={{ paddingLeft: 0, listStyle: "none" }}>
            {STEPS.map((step, i) => (
              <li key={i} style={stepStyle}>
                <span style={stepNumStyle}>{i + 1}</span>
                <div>
                  <p style={{ fontWeight: 600, marginBottom: 4 }}>{step.title}</p>
                  <p style={{ color: "var(--text-secondary)", fontSize: 13, lineHeight: 1.5 }}>
                    {step.desc.replace("{{name}}", deviceName)}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div style={tipStyle}>
            <span style={{ fontSize: 18 }}>💡</span>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Если компьютер не появился в списке — убедитесь, что служба{" "}
              <strong style={{ color: "var(--text-primary)" }}>Apple Bonjour</strong> установлена
              и запущена. Иногда помогает перезапустить Wi-Fi на телефоне.
            </p>
          </div>
        </div>

        <button onClick={onClose} style={btnStyle}>Понятно</button>
      </div>
    </div>
  );
}

const STEPS = [
  {
    title: "Запустите приёмник",
    desc: "На компьютере нажмите кнопку «▶ Запустить» и дождитесь статуса «Ожидание подключения».",
  },
  {
    title: "Откройте Пункт управления",
    desc: "На iPhone проведите пальцем вниз от правого верхнего угла экрана (или снизу — на старых моделях).",
  },
  {
    title: "Нажмите «Повтор экрана»",
    desc: "Найдите кнопку с прямоугольником и стрелкой — это «Повтор экрана» (Screen Mirroring).",
  },
  {
    title: "Выберите устройство",
    desc: "В появившемся списке найдите «{{name}}» и нажмите на него.",
  },
  {
    title: "Трансляция началась",
    desc: "Экран iPhone появится в окне UxPlay. Чтобы остановить — нажмите «Стоп» в приложении или отключите повтор экрана на iPhone.",
  },
];

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.6)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 100,
};

const panelStyle: React.CSSProperties = {
  background: "var(--bg-secondary)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius)",
  padding: 24,
  width: 460,
  maxHeight: "85vh",
  display: "flex",
  flexDirection: "column",
  boxShadow: "var(--shadow)",
};

const headerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  marginBottom: 16,
  flexShrink: 0,
};

const closeBtnStyle: React.CSSProperties = {
  background: "transparent",
  color: "var(--text-muted)",
  fontSize: 18,
  padding: "2px 6px",
  borderRadius: 6,
};

const stepStyle: React.CSSProperties = {
  display: "flex",
  gap: 14,
  marginBottom: 18,
  alignItems: "flex-start",
};

const stepNumStyle: React.CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: "50%",
  background: "var(--accent)",
  color: "#fff",
  fontWeight: 700,
  fontSize: 13,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const tipStyle: React.CSSProperties = {
  display: "flex",
  gap: 12,
  alignItems: "flex-start",
  background: "rgba(59,130,246,0.08)",
  border: "1px solid rgba(59,130,246,0.2)",
  borderRadius: "var(--radius-sm)",
  padding: "12px 16px",
  marginBottom: 20,
};

const btnStyle: React.CSSProperties = {
  marginTop: 4,
  width: "100%",
  padding: "11px 0",
  borderRadius: "var(--radius-sm)",
  background: "var(--accent)",
  color: "#fff",
  fontWeight: 600,
  fontSize: 14,
  flexShrink: 0,
};
