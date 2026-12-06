"use client";

import React, { useEffect, useRef, useState } from "react";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const OCTAVES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function noteToFrequency(noteName: string, octave: number): number {
  const noteIndex = NOTE_NAMES.indexOf(noteName as (typeof NOTE_NAMES)[number]);
  const safeIndex = noteIndex >= 0 ? noteIndex : 9; // A
  const midi = (octave + 1) * 12 + safeIndex;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clampFrequency(value: number): number {
  if (!Number.isFinite(value)) return 440;
  return Math.min(5000, Math.max(20, value));
}

export default function TuningFork() {
  const [noteName, setNoteName] = useState<string>("A");
  const [octave, setOctave] = useState<number>(4);
  const [frequency, setFrequency] = useState<number>(440);
  const [volume, setVolume] = useState<number>(30); // 0-100
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stopTone = () => {
    const osc = oscRef.current;
    const gain = gainRef.current;
    const ctx = audioCtxRef.current;
    if (osc && gain && ctx) {
      try {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.015);
        osc.stop(now + 0.05);
      } catch {
        try { osc.stop(); } catch { /* ignore */ }
      }
    }
    oscRef.current = null;
    gainRef.current = null;
    setIsPlaying(false);
  };

  const ensureContext = async (): Promise<AudioContext | null> => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      return ctx;
    } catch {
      setError("Audio is not available in this browser.");
      return null;
    }
  };

  const startTone = async (freq: number) => {
    setError(null);
    const ctx = await ensureContext();
    if (!ctx) return;

    // Stop any existing oscillator first.
    if (oscRef.current) {
      stopTone();
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine"; // clear tuning reference
    osc.frequency.setValueAtTime(clampFrequency(freq), ctx.currentTime);
    const safeVolume = Math.min(0.25, Math.max(0, volume / 100 * 0.25)); // prevent clipping
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, safeVolume), ctx.currentTime + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    oscRef.current = osc;
    gainRef.current = gain;
    setIsPlaying(true);
  };

  useEffect(() => {
    const osc = oscRef.current;
    const ctx = audioCtxRef.current;
    if (osc && ctx) {
      osc.frequency.setValueAtTime(clampFrequency(frequency), ctx.currentTime);
    }
  }, [frequency]);

  useEffect(() => {
    const gain = gainRef.current;
    const ctx = audioCtxRef.current;
    if (gain && ctx) {
      const safeVolume = Math.min(0.25, Math.max(0, volume / 100 * 0.25));
      gain.gain.setTargetAtTime(Math.max(0.0001, safeVolume), ctx.currentTime, 0.02);
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      const osc = oscRef.current;
      const gain = gainRef.current;
      const ctx = audioCtxRef.current;
      if (osc && gain && ctx) {
        try {
          const now = ctx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setTargetAtTime(0.0001, now, 0.015);
          osc.stop(now + 0.05);
        } catch {
          try { osc.stop(); } catch { /* ignore */ }
        }
      }
      oscRef.current = null;
      gainRef.current = null;
      if (ctx && ctx.state !== "closed") {
        void ctx.close();
      }
      audioCtxRef.current = null;
    };
  }, []);

  const applyNote = (nextName: string, nextOctave: number) => {
    setNoteName(nextName);
    setOctave(nextOctave);
    const nextFreq = clampFrequency(noteToFrequency(nextName, nextOctave));
    setFrequency(Number(nextFreq.toFixed(2)));
  };

  return (
    <div className="mt-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[var(--shadow-subtle)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Tuning Fork</h2>
          <p className="text-sm text-muted-foreground">Generate a continuous reference tone at any pitch.</p>
        </div>
        <div className={`rounded-full px-3 py-1 text-xs font-medium ${isPlaying ? "bg-success-muted text-success-foreground" : "bg-muted text-muted-foreground"}`}>
          {isPlaying ? "Playing" : "Stopped"}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-foreground">Note</span>
          <select
            value={noteName}
            onChange={(e) => applyNote(e.target.value, octave)}
            className="w-full rounded border border-input bg-background p-2 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            aria-label="Tuning fork note"
          >
            {NOTE_NAMES.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-foreground">Octave</span>
          <select
            value={octave}
            onChange={(e) => applyNote(noteName, Number(e.target.value))}
            className="w-full rounded border border-input bg-background p-2 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            aria-label="Tuning fork octave"
          >
            {OCTAVES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-foreground">Custom frequency (Hz)</span>
          <input
            type="number"
            min={20}
            max={5000}
            step={0.01}
            value={frequency}
            onChange={(e) => {
              const next = clampFrequency(Number(e.target.value));
              setFrequency(next);
            }}
            className="w-full rounded border border-input bg-background p-2 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            aria-label="Custom frequency in hertz"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-foreground">Output volume</span>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-primary"
              aria-label="Tuning fork output volume"
            />
            <span className="w-10 text-right text-sm text-muted-foreground">{volume}%</span>
          </div>
        </label>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3 text-sm">
        <p className="text-muted-foreground">Current reference</p>
        <p className="text-lg font-semibold text-foreground">{noteName}{octave} · {frequency.toFixed(2)} Hz</p>
      </div>

      {error && <p className="mt-3 text-sm text-danger" role="status">{error}</p>}

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => void startTone(frequency)}
          className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Play
        </button>
        <button
          type="button"
          onClick={stopTone}
          className="inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Stop
        </button>
      </div>
    </div>
  );
}
