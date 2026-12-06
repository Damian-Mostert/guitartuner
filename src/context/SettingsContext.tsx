"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface AppSettings {
  microphoneSensitivity: number; // 0-100
  inputVolume: number; // 0-100
  noiseCancellation: boolean;
  autoTuningDetection: boolean;
  tuningStability: number; // 0-100
  soundFeedback: boolean;
}

export const SETTINGS_STORAGE_KEY = "guitartuner-settings-v1";

export const DEFAULT_SETTINGS: AppSettings = {
  microphoneSensitivity: 70,
  inputVolume: 80,
  noiseCancellation: true,
  autoTuningDetection: true,
  tuningStability: 50,
  soundFeedback: true,
};

interface SettingsContextType {
  settings: AppSettings;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function sanitizeSettings(value: unknown): AppSettings {
  if (!value || typeof value !== "object") return DEFAULT_SETTINGS;
  const v = value as Partial<Record<keyof AppSettings, unknown>>;

  return {
    microphoneSensitivity: clampNumber(v.microphoneSensitivity, 0, 100, DEFAULT_SETTINGS.microphoneSensitivity),
    inputVolume: clampNumber(v.inputVolume, 0, 100, DEFAULT_SETTINGS.inputVolume),
    noiseCancellation: isBoolean(v.noiseCancellation) ? v.noiseCancellation : DEFAULT_SETTINGS.noiseCancellation,
    autoTuningDetection: isBoolean(v.autoTuningDetection) ? v.autoTuningDetection : DEFAULT_SETTINGS.autoTuningDetection,
    tuningStability: clampNumber(v.tuningStability, 0, 100, DEFAULT_SETTINGS.tuningStability),
    soundFeedback: isBoolean(v.soundFeedback) ? v.soundFeedback : DEFAULT_SETTINGS.soundFeedback,
  };
}

function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setSettings(loadSettings());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write failures.
    }
  }, [settings, mounted]);

  const updateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => sanitizeSettings({ ...prev, [key]: value }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo(() => ({ settings, updateSetting, resetSettings }), [settings, updateSetting, resetSettings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = (): SettingsContextType => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
};
