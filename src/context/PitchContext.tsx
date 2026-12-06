"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import { PitchDetector } from "pitchy";
import { useSettings } from "@/context/SettingsContext";

interface Note {
  label: string;
  frequency: number;
}

interface PitchContextType {
  currentFreq: number | null;
  direction: string;
  detectedNote: Note | null;
  diff: number;
}

const PitchContext = createContext<PitchContextType | undefined>(undefined);

interface PitchProviderProps {
  children: ReactNode;
  targetFreq: number;
  autoDetect: boolean;
  notes: Note[];
}

export const MIC_GRANTED_AT_KEY = "guitartuner-mic-granted-at";

export const PitchProvider: React.FC<PitchProviderProps> = ({
  children,
  targetFreq,
  autoDetect,
  notes,
}) => {
  const { settings } = useSettings();
  const [currentFreq, setCurrentFreq] = useState<number | null>(null);
  const [direction, setDirection] = useState<string>("");
  const [detectedNote, setDetectedNote] = useState<Note | null>(null);
  const [diff, setDiff] = useState<number>(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const detectorRef = useRef<ReturnType<typeof PitchDetector.forFloat32Array> | null>(null);
  const recentFreqs = useRef<number[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const settingsRef = useRef(settings);
  const notesRef = useRef(notes);
  const targetFreqRef = useRef(targetFreq);
  const autoDetectRef = useRef(autoDetect);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { notesRef.current = notes; }, [notes]);
  useEffect(() => { targetFreqRef.current = targetFreq; }, [targetFreq]);
  useEffect(() => { autoDetectRef.current = autoDetect; }, [autoDetect]);

  useEffect(() => {
    if (gainNodeRef.current && audioContextRef.current) {
      const gain = Math.min(1.5, Math.max(0, settings.inputVolume / 100));
      gainNodeRef.current.gain.setValueAtTime(gain, audioContextRef.current.currentTime);
    }
  }, [settings.inputVolume]);

  const smoothFrequency = (newFreq: number) => {
    const stability = Math.min(100, Math.max(0, settingsRef.current.tuningStability));
    const maxSamples = Math.max(2, Math.round(2 + (stability / 100) * 14)); // 2..16
    recentFreqs.current.push(newFreq);
    if (recentFreqs.current.length > maxSamples) {
      recentFreqs.current.splice(0, recentFreqs.current.length - maxSamples);
    }
    const sum = recentFreqs.current.reduce((a, b) => a + b, 0);
    return sum / recentFreqs.current.length;
  };

    useEffect(() => {
        let intervalId: ReturnType<typeof setInterval> | null = null;
        let cancelled = false;

        const stopExisting = async () => {
          if (intervalId) clearInterval(intervalId);
          intervalId = null;
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
          }
          if (audioContextRef.current && audioContextRef.current.state !== "closed") {
            try { await audioContextRef.current.close(); } catch { /* ignore */ }
          }
          audioContextRef.current = null;
          analyserRef.current = null;
          gainNodeRef.current = null;
          detectorRef.current = null;
          recentFreqs.current = [];
        };

        const initMic = async () => {
            try {
              const audioConstraints: MediaTrackConstraints = {
                echoCancellation: settings.noiseCancellation,
                noiseSuppression: settings.noiseCancellation,
                autoGainControl: false,
              };
              let stream: MediaStream;
              try {
                stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
              } catch {
                // Fallback for unsupported constraint combinations/browsers.
                stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              }

              if (cancelled) {
                stream.getTracks().forEach((t) => t.stop());
                return;
              }

              streamRef.current = stream;
              try {
                const existing = window.localStorage.getItem(MIC_GRANTED_AT_KEY);
                if (!existing) window.localStorage.setItem(MIC_GRANTED_AT_KEY, String(Date.now()));
              } catch { /* ignore */ }
              window.dispatchEvent(new CustomEvent("guitartuner:mic-granted"));

              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              audioContextRef.current = audioCtx;

              const analyser = audioCtx.createAnalyser();
              analyser.fftSize = 2048;
              analyserRef.current = analyser;

              const gainNode = audioCtx.createGain();
              const initialGain = Math.min(1.5, Math.max(0, settingsRef.current.inputVolume / 100));
              gainNode.gain.setValueAtTime(initialGain, audioCtx.currentTime);
              gainNodeRef.current = gainNode;

              const source = audioCtx.createMediaStreamSource(stream);
              source.connect(gainNode);
              gainNode.connect(analyser);

              const buffer = new Float32Array(analyser.fftSize);
              detectorRef.current = PitchDetector.forFloat32Array(analyser.fftSize);

              const update = () => {
              if (!analyserRef.current || !detectorRef.current || !audioContextRef.current) return;

              analyserRef.current.getFloatTimeDomainData(buffer);
              const [pitch, clarity] = detectorRef.current.findPitch(buffer, audioContextRef.current.sampleRate);

              const sensitivity = Math.min(100, Math.max(0, settingsRef.current.microphoneSensitivity));
              const clarityThreshold = 0.98 - (sensitivity / 100) * 0.2; // 0.98..0.78
              if (clarity > clarityThreshold && pitch > 0) {
                  const smoothed = smoothFrequency(pitch);
                  setCurrentFreq(smoothed);

                  let refFreq = targetFreqRef.current;
                  if (autoDetectRef.current && notesRef.current.length) {
                  const closest = notesRef.current.reduce((prev, curr) =>
                      Math.abs(curr.frequency - smoothed) < Math.abs(prev.frequency - smoothed) ? curr : prev
                  );
                  setDetectedNote(closest);
                  refFreq = closest.frequency;
                  }

                  const difference = smoothed - refFreq;
                  setDiff(difference);

                  if (Math.abs(difference) < 1.5) {
                  setDirection("Perfect");
                  } else if (difference > 0) {
                  setDirection("Tune Down");
                  } else {
                  setDirection("Tune Up");
                  }
              }
              };

              intervalId = setInterval(update, 75);
            } catch (err) {
              console.warn("[Pitch] Microphone init failed", err);
            }
        };

        void (async () => {
          await stopExisting();
          if (!cancelled) await initMic();
        })();

        // Only clean up on unmount or when noiseCancellation changes
        return () => {
            cancelled = true;
            if (intervalId) clearInterval(intervalId);
            if (streamRef.current) {
              streamRef.current.getTracks().forEach((t) => t.stop());
              streamRef.current = null;
            }
            if (audioContextRef.current && audioContextRef.current.state !== "closed") {
              void audioContextRef.current.close();
            }
        };
    }, [settings.noiseCancellation]);


    useEffect(() => {
    const resumeAudio = () => {
        if (audioContextRef.current?.state === "suspended") {
        void audioContextRef.current.resume();
        }
    };
    window.addEventListener("click", resumeAudio);
    return () => window.removeEventListener("click", resumeAudio);
    }, []);


  return (
    <PitchContext.Provider value={{ currentFreq, direction, detectedNote, diff }}>
      {children}
    </PitchContext.Provider>
  );
};

export const usePitch = (): PitchContextType => {
  const context = useContext(PitchContext);
  if (!context) {
    throw new Error("usePitch must be used within a PitchProvider");
  }
  return context;
};
