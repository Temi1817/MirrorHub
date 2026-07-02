import { useEffect, useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { DeviceSlot, DepsStatus, GlobalConfig } from "./types";
import { DepsScreen } from "./components/DepsScreen";
import { MainScreen } from "./components/MainScreen";
import { SettingsModal } from "./components/SettingsModal";
import { InstructionsScreen } from "./components/InstructionsScreen";

type Screen = "checking_deps" | "deps_missing" | "main" | "settings" | "instructions";

const DEFAULT_CONFIG: GlobalConfig = {
  resolution: "1920x1080",
  fps: 60,
  bitrate: 5000,
};

function createSlot(name: string, port: number): DeviceSlot {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name,
    status: "stopped",
    connectedDevice: null,
    connectedAt: null,
    errorMessage: null,
    port,
  };
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("checking_deps");
  const [deps, setDeps] = useState<DepsStatus | null>(null);
  const [slots, setSlots] = useState<DeviceSlot[]>([createSlot("iPhone 1", 7000)]);
  const [globalConfig, setGlobalConfig] = useState<GlobalConfig>(DEFAULT_CONFIG);
  const [instructionsName, setInstructionsName] = useState("Устройство");

  const checkDeps = useCallback(async () => {
    setScreen("checking_deps");
    setDeps(null);
    try {
      const result = await invoke<DepsStatus>("check_dependencies");
      const allOk = result.bonjour && result.gstreamer && result.uxplay;
      setDeps(result);
      setScreen(allOk ? "main" : "deps_missing");
    } catch {
      setDeps({ bonjour: false, gstreamer: false, uxplay: false });
      setScreen("deps_missing");
    }
  }, []);

  useEffect(() => { checkDeps(); }, [checkDeps]);

  useEffect(() => {
    const unlisten = listen<{ slot_id: string; status: string; device?: string; message?: string }>(
      "uxplay_status",
      ({ payload }) => {
        setSlots(prev => prev.map(slot => {
          if (slot.id !== payload.slot_id) return slot;
          return {
            ...slot,
            status: payload.status as DeviceSlot["status"],
            connectedDevice: payload.device ?? slot.connectedDevice,
            connectedAt:
              payload.status === "connected" ? Date.now()
              : payload.status === "waiting" ? slot.connectedAt
              : null,
            errorMessage: payload.message ?? null,
          };
        }));
      }
    );
    return () => { unlisten.then(fn => fn()); };
  }, []);

  async function handleStart(slot: DeviceSlot) {
    setSlots(prev => prev.map(s => s.id === slot.id
      ? { ...s, status: "waiting", errorMessage: null }
      : s
    ));
    try {
      await invoke("start_slot", {
        slotId: slot.id,
        config: {
          device_name: slot.name,
          resolution: globalConfig.resolution,
          fps: globalConfig.fps,
          bitrate: globalConfig.bitrate,
          port: slot.port,
        },
      });
    } catch (e) {
      setSlots(prev => prev.map(s => s.id === slot.id
        ? { ...s, status: "error", errorMessage: String(e) }
        : s
      ));
    }
  }

  async function handleStop(slotId: string) {
    try {
      await invoke("stop_slot", { slotId });
    } catch { /* ignored */ }
  }

  function handleAddSlot() {
    if (slots.length >= 4) return;
    const usedPorts = new Set(slots.map(s => s.port));
    let port = 7000;
    while (usedPorts.has(port)) port += 10;
    const num = slots.length + 1;
    setSlots(prev => [...prev, createSlot(`iPhone ${num}`, port)]);
  }

  async function handleRemoveSlot(slotId: string) {
    const slot = slots.find(s => s.id === slotId);
    if (slot && (slot.status === "waiting" || slot.status === "connected")) {
      await handleStop(slotId);
    }
    setSlots(prev => prev.filter(s => s.id !== slotId));
  }

  function handleRenameSlot(slotId: string, name: string) {
    setSlots(prev => prev.map(s => s.id === slotId ? { ...s, name } : s));
  }

  function handleOpenInstructions(slotName: string) {
    setInstructionsName(slotName);
    setScreen("instructions");
  }

  if (screen === "checking_deps" || screen === "deps_missing") {
    return <DepsScreen deps={deps} onRetry={checkDeps} />;
  }

  return (
    <>
      <MainScreen
        slots={slots}
        globalConfig={globalConfig}
        onStart={handleStart}
        onStop={handleStop}
        onAdd={handleAddSlot}
        onRemove={handleRemoveSlot}
        onRename={handleRenameSlot}
        onOpenSettings={() => setScreen("settings")}
        onOpenInstructions={handleOpenInstructions}
      />
      {screen === "settings" && (
        <SettingsModal
          config={globalConfig}
          onSave={setGlobalConfig}
          onClose={() => setScreen("main")}
        />
      )}
      {screen === "instructions" && (
        <InstructionsScreen
          deviceName={instructionsName}
          onClose={() => setScreen("main")}
        />
      )}
    </>
  );
}
