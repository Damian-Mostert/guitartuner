"use client";

import React, { useEffect, useRef, useState } from "react";
import { MIC_GRANTED_AT_KEY } from "@/context/PitchContext";

const DISMISS_KEY = "guitartuner-pwa-install-dismissed";
const INSTALLED_KEY = "guitartuner-pwa-installed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const touch = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
  return mobileUa || touch;
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const displayModeStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return displayModeStandalone || iosStandalone;
}

function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return isIos && isSafari;
}

function readBool(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeBool(key: string, value: boolean) {
  try {
    if (value) window.localStorage.setItem(key, "1");
    else window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export default function PwaInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [iosInstructions, setIosInstructions] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownRef = useRef(false);
  const installedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const markInstalled = () => {
      installedRef.current = true;
      writeBool(INSTALLED_KEY, true);
      setVisible(false);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    if (isStandaloneMode() || readBool(INSTALLED_KEY)) {
      markInstalled();
      return;
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
    };

    const onInstalled = () => {
      markInstalled();
    };

    const canShow = () => {
      if (shownRef.current) return false;
      if (installedRef.current) return false;
      if (!isMobileDevice()) return false;
      if (isStandaloneMode()) return false;
      if (readBool(DISMISS_KEY) || readBool(INSTALLED_KEY)) return false;
      return true;
    };

    const showPrompt = () => {
      if (!canShow()) return;
      shownRef.current = true;
      setIosInstructions(false);
      setVisible(true);
    };

    const scheduleAfterGrant = (grantTimeMs: number) => {
      if (!canShow()) return;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const elapsed = Date.now() - grantTimeMs;
      const remaining = Math.max(0, 20000 - elapsed);
      // If the grant was long ago, do not retroactively spam; only show when within a reasonable window or fresh.
      // "Timing consistently without repeatedly triggering the popup" - we schedule once per page lifecycle.
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        // Re-check iOS/native availability at show time.
        if (isIosSafari()) setIosInstructions(true);
        showPrompt();
      }, remaining);
    };

    const handleMicGranted = () => {
      scheduleAfterGrant(Date.now());
    };

    const handlePermissionState = async () => {
      // If mic permission was granted previously, apply intended timing consistently without repeatedly triggering.
      // We use stored grant timestamp (set by PitchContext on actual successful grant) when available.
      try {
        const stored = window.localStorage.getItem(MIC_GRANTED_AT_KEY);
        if (stored) {
          const ts = Number(stored);
          if (Number.isFinite(ts) && ts > 0) {
            // Only schedule if this appears to be a recent grant in this session lifecycle.
            // Avoid showing on every page load long after grant: use session marker.
            const sessionKey = "guitartuner-pwa-grant-handled";
            if (window.sessionStorage.getItem(sessionKey) === "1") return;
            window.sessionStorage.setItem(sessionKey, "1");
            // If permission is currently granted (or cannot be checked), schedule from stored grant time.
            if (navigator.permissions?.query) {
              try {
                const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
                if (status.state === "granted") {
                  scheduleAfterGrant(ts);
                }
                return;
              } catch {
                // Permissions API unsupported for microphone; fall back to stored timestamp.
              }
            }
            scheduleAfterGrant(ts);
            return;
          }
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("guitartuner:mic-granted", handleMicGranted as EventListener);
    void handlePermissionState();

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("guitartuner:mic-granted", handleMicGranted as EventListener);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const handleDismiss = () => {
    writeBool(DISMISS_KEY, true);
    setVisible(false);
  };

  const handleInstall = async () => {
    if (isIosSafari()) {
      if (iosInstructions) {
        writeBool(DISMISS_KEY, true);
        setVisible(false);
        return;
      }
      setIosInstructions(true);
      return;
    }
    if (!deferredPromptRef.current) {
      // No native prompt available (non-iOS unsupported case): show iOS-style instructions as fallback guidance.
      setIosInstructions(true);
      return;
    }
    const promptEvent = deferredPromptRef.current;
    deferredPromptRef.current = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        writeBool(INSTALLED_KEY, true);
        setVisible(false);
      } else {
        writeBool(DISMISS_KEY, true);
        setVisible(false);
      }
    } catch {
      // If prompt fails, keep dismissal conservative.
      writeBool(DISMISS_KEY, true);
      setVisible(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] p-4 sm:inset-auto sm:right-4 sm:bottom-4 sm:max-w-sm">
      <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-[var(--shadow-elevated)]">
        <p className="text-base font-semibold text-foreground">Get the GuitarTuner App!</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Take your tuner anywhere. Install GuitarTuner on your device for a faster, convenient experience.
        </p>

        {iosInstructions && (
          <div className="mt-3 rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground">
            On iOS Safari: tap <span className="font-medium text-foreground">Share</span>, then choose <span className="font-medium text-foreground">Add to Home Screen</span>.
          </div>
        )}

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Install App
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
