import React from "react";
import { usePitch } from "@/context/PitchContext";

interface PitchDetectorProps {
  label: string;
  autoDetect?: boolean;
}

const PitchDetectorComponent: React.FC<PitchDetectorProps> = ({
  label,
  autoDetect = false,
}) => {
   const { currentFreq, direction, detectedNote, diff } = usePitch();

  const needlePosition = Math.max(-115, Math.min(115, diff * 10)); // clamp between -50 and 50

  const getColor = () => {
    if (direction === "Perfect") return "bg-success";
    if (direction === "Tune Up") return "bg-warning";
    if (direction === "Tune Down") return "bg-danger";
    return "bg-muted-foreground";
  };

  const getBgColor = () => {
    if (direction === "Perfect") return "bg-success-muted";
    if (direction === "Tune Up") return "bg-warning-muted";
    if (direction === "Tune Down") return "bg-danger-muted";
    return "bg-muted";
  };

  return (
    <div className="w-full">
      <div className="mb-2 text-center text-lg font-bold text-foreground">{label}</div>

      <div className="flex flex-col items-center justify-center">
        {autoDetect && detectedNote && (
          <div className="mb-2 text-5xl font-bold text-accent-1">{detectedNote.label}</div>
        )}
        <div className="mb-4 text-3xl font-semibold text-primary">
          {currentFreq ? `${currentFreq.toFixed(1)} Hz` : "Listening..."}
        </div>

        <div className={`relative mb-3 h-4 w-64 rounded-full ${getBgColor()} shadow-inner`} style={{transition:"all 0.5s" }}>
          <div
            className={`absolute top-0 left-1/2 h-4 w-1 ${getColor()}`}
            style={{ transform: `translateX(${needlePosition}px)`,transition:"all 0.5s" }}
          />
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 transform text-sm text-muted-foreground">0</div>
          <div className="absolute -top-5 left-0 text-sm text-muted-foreground">-50</div>
          <div className="absolute -top-5 right-0 text-sm text-muted-foreground">+50</div>
        </div>

        <div className={`text-lg font-semibold ${direction === "Perfect" ? "text-success" : "text-danger"}`}>
          {direction}
        </div>
      </div>
    </div>
  );
};

export default PitchDetectorComponent;
