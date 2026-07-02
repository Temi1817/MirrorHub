export type ConnectionStatus = "waiting" | "connected" | "error" | "stopped";

export interface DeviceSlot {
  id: string;
  name: string;
  status: ConnectionStatus;
  connectedDevice: string | null;
  connectedAt: number | null;
  errorMessage: string | null;
  port: number;
}

export interface DepsStatus {
  bonjour: boolean;
  gstreamer: boolean;
  uxplay: boolean;
}

export interface GlobalConfig {
  resolution: string;
  fps: number;
  bitrate: number;
}
