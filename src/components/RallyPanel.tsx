import { memo, useState } from "react";
import { CountRoll } from "./CountRoll";

interface RallyPanelProps {
  listeners: number;
  threshold: number;
}

/**
 * The gap to full lock, stated plainly, with the text to go get those people.
 * Every number here is measured. There is no timer and no deadline — the
 * window is open exactly as long as enough people stay connected.
 */
function RallyPanelImpl({ listeners, threshold }: RallyPanelProps) {
  const [copied, setCopied] = useState(false);
  const missing = Math.max(0, threshold - listeners);
  const locked = missing === 0;

  const rallyText = locked
    ? `$KEEPALIVE is at full lock — ${listeners} listeners holding the signal right now. ${window.location.origin}`
    : `$KEEPALIVE: ${listeners} listening, ${missing} more needed to decode the transmission. open it and stay on the page. ${window.location.origin}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rallyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — the text is selectable below either way
    }
  };

  return (
    <section
      className={`border bg-console p-5 ${locked ? "border-amber/60" : "border-signal-dim"}`}
    >
      {locked ? (
        <>
          <p className="text-[10px] tracking-[0.3em] text-amber">
            FULL LOCK HELD
          </p>
          <p className="bloom-amber mt-3 text-3xl font-semibold tracking-widest text-amber sm:text-4xl">
            <CountRoll value={listeners} flash={false} /> LISTENING
          </p>
          <p className="mt-3 text-[11px] leading-relaxed tracking-widest text-signal-dim">
            THE TRANSMISSION DECODES AS LONG AS THE ROOM HOLDS. STAY ON THE
            PAGE.
          </p>
        </>
      ) : (
        <>
          <p className="text-[10px] tracking-[0.3em] text-signal-dim">
            SHORT OF FULL DECODE BY
          </p>
          <p className="bloom mt-3 flex items-baseline gap-3 text-5xl font-semibold tracking-widest text-signal sm:text-6xl">
            <CountRoll value={missing} flash={false} />
            <span className="text-[11px] tracking-[0.3em] text-signal-dim">
              LISTENERS
            </span>
          </p>
          <p className="mt-4 max-w-md text-[11px] leading-relaxed tracking-widest text-signal-dim">
            THE SIGNAL DOES NOT GET STRONGER ON ITS OWN. IT NEEDS{" "}
            {missing} MORE PEOPLE ON THIS PAGE AT THE SAME TIME AS YOU.
          </p>
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void copy()}
          className={`border px-4 py-2 text-[11px] tracking-[0.25em] ${
            locked
              ? "border-amber/60 text-amber hover:bg-amber hover:text-void"
              : "border-signal-dim text-signal-dim hover:border-signal hover:text-signal"
          }`}
        >
          {copied ? "COPIED" : "COPY CALL-OUT"}
        </button>
        <p className="text-[10px] tracking-[0.2em] text-signal-dim">
          PASTE IT WHERE YOUR PEOPLE ARE
        </p>
      </div>
    </section>
  );
}

// memoised: the station re-renders every second for its clocks
export const RallyPanel = memo(RallyPanelImpl);
