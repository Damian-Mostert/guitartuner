"use client";

import Link from "next/link";
import { useSettings } from "@/context/SettingsContext";

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-subtle)] sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium text-card-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSetting, resetSettings } = useSettings();

  return (
    <main className="h-screen overflow-y-auto bg-background px-4 py-8 text-foreground sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <div className="rounded-2xl border border-border bg-surface-translucent p-6 shadow-[var(--shadow-elevated)] backdrop-blur-[var(--backdrop-blur)] sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">GuitarTuner</p>
              <h1 className="text-3xl font-bold text-foreground">Settings</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Adjust audio, tuning, and feedback preferences. Changes are saved on this device.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Back to tuner
            </Link>
          </div>

          <section className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-foreground">Audio</h2>
            <div className="space-y-3">
              <SettingRow
                title="Microphone sensitivity"
                description="Controls how strongly microphone input is analyzed for pitch detection."
              >
                <label className="flex w-full items-center gap-3 sm:w-64">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.microphoneSensitivity}
                    onChange={(e) => updateSetting("microphoneSensitivity", Number(e.target.value))}
                    className="w-full accent-primary"
                    aria-label="Microphone sensitivity"
                  />
                  <span className="w-10 text-right text-sm text-muted-foreground">{settings.microphoneSensitivity}%</span>
                </label>
              </SettingRow>

              <SettingRow
                title="Input volume"
                description="Adjusts input gain before detection where supported. Values are clamped to avoid excessive amplification."
              >
                <label className="flex w-full items-center gap-3 sm:w-64">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.inputVolume}
                    onChange={(e) => updateSetting("inputVolume", Number(e.target.value))}
                    className="w-full accent-primary"
                    aria-label="Input volume"
                  />
                  <span className="w-10 text-right text-sm text-muted-foreground">{settings.inputVolume}%</span>
                </label>
              </SettingRow>

              <SettingRow
                title="Noise cancellation"
                description="Requests browser noise suppression/echo cancellation when supported. Unsupported browsers fall back safely."
              >
                <label className="inline-flex items-center gap-3 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={settings.noiseCancellation}
                    onChange={(e) => updateSetting("noiseCancellation", e.target.checked)}
                    className="h-4 w-4 accent-primary"
                    aria-label="Noise cancellation"
                  />
                  <span>{settings.noiseCancellation ? "On" : "Off"}</span>
                </label>
              </SettingRow>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-foreground">Tuner</h2>
            <div className="space-y-3">
              <SettingRow
                title="Auto tuning detection"
                description="Automatically detects the closest string/note while tuning."
              >
                <label className="inline-flex items-center gap-3 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={settings.autoTuningDetection}
                    onChange={(e) => updateSetting("autoTuningDetection", e.target.checked)}
                    className="h-4 w-4 accent-primary"
                    aria-label="Auto tuning detection"
                  />
                  <span>{settings.autoTuningDetection ? "On" : "Off"}</span>
                </label>
              </SettingRow>

              <SettingRow
                title="Tuning stability"
                description="Higher values smooth readings for stability; lower values respond faster to pitch changes."
              >
                <label className="flex w-full items-center gap-3 sm:w-64">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.tuningStability}
                    onChange={(e) => updateSetting("tuningStability", Number(e.target.value))}
                    className="w-full accent-primary"
                    aria-label="Tuning stability"
                  />
                  <span className="w-10 text-right text-sm text-muted-foreground">{settings.tuningStability}%</span>
                </label>
              </SettingRow>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-foreground">Feedback</h2>
            <div className="space-y-3">
              <SettingRow
                title="Sound feedback"
                description="Plays a short confirmation sound when a note is tuned in tune (without repeating while it stays in tune)."
              >
                <label className="inline-flex items-center gap-3 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={settings.soundFeedback}
                    onChange={(e) => updateSetting("soundFeedback", e.target.checked)}
                    className="h-4 w-4 accent-primary"
                    aria-label="Sound feedback"
                  />
                  <span>{settings.soundFeedback ? "On" : "Off"}</span>
                </label>
              </SettingRow>
            </div>
          </section>

          <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">Stored locally as <code className="rounded bg-muted px-1 py-0.5 text-muted-foreground">guitartuner-settings-v1</code>.</p>
            <button
              type="button"
              onClick={resetSettings}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Reset defaults
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
