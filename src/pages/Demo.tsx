import { useState } from "react";
import { CountRoll } from "../components/CountRoll";
import { DecodeText } from "../components/DecodeText";
import { Oscilloscope } from "../components/Oscilloscope";
import { RallyPanel } from "../components/RallyPanel";
import { Readout } from "../components/Readout";
import { SegmentMeter } from "../components/SegmentMeter";
import { TierLadder } from "../components/TierLadder";
import { TrajectoryRadar } from "../components/TrajectoryRadar";
import { Waterfall } from "../components/Waterfall";
import { strengthOf, tierFor, TIER_LABEL } from "../lib/signal";

const SAMPLE_BODY = [
  "TLM SEQ 17893",
  "MET +17893 D 04:12:56",
  "PWR BUS 26.31 V",
  "RTG OUT 213.9 W",
  "TWTA A TEMP -61.7 C",
  "PRT CNT 1176 /S",
  "TAPE POS 61.3 PCT",
  "MODE DATA PLAYBACK",
  "EOM",
].join("\n");

const SWATCHES: Array<[string, string]> = [
  ["VOID", "bg-void"],
  ["CONSOLE", "bg-console"],
  ["SIGNAL", "bg-signal"],
  ["SIGNAL DIM", "bg-signal-dim"],
  ["AMBER", "bg-amber"],
];

/** Isolated validation route for the CRT visual system. Not linked from nav. */
export function Demo() {
  const [sim, setSim] = useState(23);
  const s = strengthOf(sim, 200);
  const tier = tierFor(sim, 200);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-10 sm:px-6">
      <h1 className="bloom text-lg font-semibold tracking-[0.35em]">
        SYSTEM CHECK
      </h1>

      <section className="flex flex-col gap-4">
        <label
          htmlFor="sim"
          className="text-[10px] tracking-[0.3em] text-signal-dim"
        >
          SIMULATED LISTENERS: {String(sim).padStart(3, "0")}
        </label>
        <input
          id="sim"
          type="range"
          min={1}
          max={250}
          value={sim}
          onChange={(e) => setSim(Number(e.target.value))}
          className="w-full"
        />
        <div className="grid grid-cols-3 gap-4">
          <Readout label="STRENGTH" value={s.toFixed(3)} />
          <Readout label="TIER" value={TIER_LABEL[tier]} alert={tier === "lock"} />
          <Readout label="TARGET" value="200" />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          OSCILLOSCOPE
        </h2>
        <Oscilloscope strength={s} className="h-28 w-full border border-signal-dim" />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          WATERFALL + SEGMENT METER
        </h2>
        <Waterfall
          strength={s}
          locked={tier === "lock"}
          className="h-32 w-full border border-signal-dim"
        />
        <SegmentMeter value={s} locked={tier === "lock"} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          COUNT ROLL
        </h2>
        <CountRoll value={sim} className="bloom text-4xl tracking-widest" />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          TIER LADDER
        </h2>
        <TierLadder listeners={sim} threshold={200} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          RALLY PANEL
        </h2>
        <RallyPanel listeners={sim} threshold={200} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          TRAJECTORY RADAR
        </h2>
        <TrajectoryRadar className="aspect-square w-full max-w-xs border border-signal-dim" />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          PROGRESSIVE DECODE
        </h2>
        <div className="border border-signal-dim bg-console p-4">
          <DecodeText
            body={SAMPLE_BODY}
            seq={17893}
            listeners={sim}
            threshold={200}
            locked={sim >= 200}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">PALETTE</h2>
        <div className="flex flex-wrap gap-4">
          {SWATCHES.map(([name, cls]) => (
            <div key={name} className="flex flex-col items-center gap-2">
              <div className={`h-12 w-16 border border-signal-dim ${cls}`} />
              <span className="text-[9px] tracking-[0.25em] text-signal-dim">
                {name}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[10px] tracking-[0.3em] text-signal-dim">
          PHOSPHOR BLOOM
        </h2>
        <p className="bloom text-xl tracking-[0.3em] text-signal">SIGNAL</p>
        <p className="bloom-amber text-xl tracking-[0.3em] text-amber">ALERT</p>
      </section>
    </div>
  );
}
