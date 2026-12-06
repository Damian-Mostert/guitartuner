"use client";

import PitchDetector from "@/components/pitchDetector";
import React from "react";
import { useTuner } from "@/context/TunerContext";
import tunings from "@/data/tunings";
import { Circle, CircleCheck } from "lucide-react";
import Image from "next/image";
import { PitchProvider } from "@/context/PitchContext";
import { usePWA } from "@/context/PwaContext";
import StringInstrumentDisplay from "@/components/stringInstrumentDisplay";
import TuningFork from "@/components/tuningFork";

const GuitarTuner: React.FC = () => {
	const {
		tuningType,
		setTuningType,
		currentTuning,
		selectedNote,
		setSelectedNote,
		autoDetect,
		setAutoDetect,
		playTone,
	} = useTuner();

	const {
    isOffline,
    canUpdate,
    updateInfo,
    update
  } = usePWA();

	return (
		<PitchProvider autoDetect={autoDetect} targetFreq={autoDetect ? -1 : selectedNote?.frequency ?? -1} notes={currentTuning.notes}>
			<main className="relative flex h-screen w-screen items-end justify-center overflow-hidden bg-background text-foreground lg:items-center">
				<Image priority width={600} height={600} alt={currentTuning.name} className="absolute left-0 h-[90vh] object-contain object-top-left lg:rotate-45 lg:object-bottom-left" src={currentTuning.icon}/>
				<div className="p-4 pb-10">
					<div className="relative z-40 w-full max-w-md rounded-2xl border border-glass-border bg-surface-glass p-4 shadow-[var(--shadow-elevated)] backdrop-blur-[var(--backdrop-blur)]">
						<Image priority width={80} height={80} alt="Guitartuner.co.za" className="mx-auto mb-2 h-20 w-auto" src="/logo.webp"/>
						<div className="mb-6 flex w-full items-center gap-2">
							<label className="block font-semibold text-foreground">Instrument</label>
							<select
								value={tuningType}
								onChange={(e) => {
									setTuningType(e.target.value);
									setSelectedNote(null);
								}}
								className="w-full rounded border border-input bg-card p-2 text-card-foreground focus:outline-none focus:ring-2 focus:ring-ring"
							>
								{Object.entries(tunings).map(([key, value]) => (
									<option key={key} value={key}>
										{value.name}
									</option>
								))}
							</select>
						</div>

						{tuningType !== "tuningFork" && (
						<div className="mb-6 flex w-full items-center gap-2 px-1 lg:w-max"> 
							<button onClick={()=>{
								setAutoDetect(!autoDetect); 
							}} className="cursor-pointe flex items-center gap-2 font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
								Auto Detect
								{autoDetect?<CircleCheck className="text-primary"/>:<Circle className="text-muted-foreground"/>}
							</button>
						</div>
						)}
						{tuningType === "tuningFork" ? (
							<TuningFork />
						) : (
							<>
						{!autoDetect && (
							<StringInstrumentDisplay
                notes={currentTuning.notes}
                selectedNote={selectedNote}
                setSelectedNote={setSelectedNote}
                playTone={playTone}
                soundType={currentTuning.soundType}
              />
						)}

						<div className="mt-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[var(--shadow-subtle)]">
							<PitchDetector
								label={
									autoDetect
										? `Auto Detect (${tunings[tuningType].name})`
										: selectedNote
										? `Tuning: ${selectedNote.label}`
										: ""
								}
								autoDetect={autoDetect}
							/>
						</div>
							</>
						)}
						<div className="mt-4 text-center">
							<a href="/terms" className="text-sm text-muted-foreground underline transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
								Terms &amp; Conditions
							</a>
						</div>
					</div> 
				</div> 
        <div className="absolute top-16 right-2 z-40">
          {isOffline ? <div className="rounded-md border border-border bg-info-muted p-2 text-sm text-foreground shadow-[var(--shadow-subtle)]">
              You are offline
          </div>:<>
            {canUpdate && <div className="rounded-md border border-border bg-warning-muted p-2 text-sm text-foreground shadow-[var(--shadow-subtle)]">
                Update available {updateInfo} <button onClick={update} className="ml-2 rounded-md border border-border bg-card px-2 py-1 text-card-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Update</button>
            </div>}
          </>}
        </div>
			</main>
		</PitchProvider>
	);
};

export default GuitarTuner;
