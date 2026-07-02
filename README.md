# MirrorHub

Десктопное приложение для Windows, которое принимает AirPlay-трансляцию с iPhone / iPad / Mac. Поддерживает **до 4 устройств одновременно** — каждое в своей карточке, со своим именем и статусом.

Под капотом использует [UxPlay](https://github.com/FDH2/UxPlay) — открытую реализацию AirPlay-сервера.

**Стек:** Tauri 2 (Rust) + React + TypeScript + Vite

## Возможности

- 📱 До 4 устройств одновременно — каждый слот запускает отдельный процесс UxPlay на своём порту (7000, 7010, 7020, 7030)
- 🟢 Живой статус подключения: ожидание / подключено / ошибка, таймер сессии и IP устройства
- ✏️ Переименование слотов (клик по названию, когда трансляция остановлена)
- ⚙️ Глобальные настройки: разрешение, FPS, битрейт (по умолчанию 1920×1080, 60 fps, 5000 kbps)
- 📶 BLE-обнаружение через `uxplay-bluetooth-beacon.exe` — iPhone видит приёмник даже в другой подсети (актуально для корпоративных сетей, где mDNS/Bonjour не проходит)

## Как это работает

```
iPhone/iPad ──AirPlay──▶ UxPlay (отдельный процесс на слот) ──▶ окно трансляции
                              ▲
MirrorHub (Tauri) ────────────┘  запускает/останавливает процессы,
                                 следит за статусом подключения
```

Подключение определяется двумя способами параллельно:

1. **Парсинг вывода UxPlay** — мгновенно: строки `Accepted IPv4 client`, `Remote: <IP>`, `Connection closed` в stdout/stderr.
2. **netstat по PID** — запасной метод для GUI-сборок UxPlay, где вывод недоступен: каждые 2 секунды проверяются ESTABLISHED-соединения процесса.

## Требования

- Windows 10/11
- [Node.js](https://nodejs.org/) 18+
- [Rust](https://www.rust-lang.org/tools/install) (stable) — для сборки Tauri
- **UxPlay для Windows** — сам бинарник в репозиторий не входит. Варианты:
  - `uxplay-windows.exe` (самодостаточная сборка с Bonjour и GStreamer) — рекомендуется;
  - либо `uxplay.exe` + Apple Bonjour (mDNSResponder) + GStreamer runtime.

  Положите его рядом с `.exe` приложения или в `Program Files\uxplay-windows`. При запуске приложение само проверит зависимости и подскажет, чего не хватает.

## Запуск в режиме разработки

```bash
npm install
npm run tauri dev
```

## Сборка релиза

```bash
npm run tauri build
```

Результат:
- exe: `src-tauri/target/release/airplay-receiver.exe`
- MSI-установщик: `src-tauri/target/release/bundle/msi/MirrorHub_0.1.0_x64_en-US.msi`

## Структура проекта

```
├── src/                        # Фронтенд (React + TypeScript)
│   ├── App.tsx                 # Состояние слотов, роутинг событий uxplay_status
│   ├── types.ts                # DeviceSlot, GlobalConfig
│   └── components/
│       ├── MainScreen.tsx      # Список карточек + кнопка «Добавить устройство»
│       ├── SlotCard.tsx        # Карточка слота: статус, имя, таймер, ▶/■/×
│       ├── SettingsModal.tsx   # Глобальные настройки (разрешение/fps/битрейт)
│       ├── DepsScreen.tsx      # Экран проверки зависимостей
│       └── InstructionsScreen.tsx
├── src-tauri/                  # Бэкенд (Rust)
│   ├── src/main.rs             # AppState, команды: check_dependencies, start_slot, stop_slot
│   ├── src/deps.rs             # Поиск uxplay и проверка зависимостей
│   └── src/uxplay.rs           # Запуск процессов, детект подключения, BLE-beacon
├── index.html
├── package.json
└── vite.config.ts
```

## Планы

- Сохранение слотов и настроек на диск (Tauri store plugin)
- Автозапуск при входе в Windows
- Сворачивание в трей
- Уведомления Windows при подключении устройства
- Поддержка Android через ADB (захват экрана + управление)

## Лицензия

MIT
