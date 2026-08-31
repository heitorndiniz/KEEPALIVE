import { TrajectoryRadar } from "../components/TrajectoryRadar";

const DOSSIER: Array<[string, string, boolean?]> = [
  ["DESIGNATION", "KEEPALIVE-1"],
  ["LAUNCH YEAR", "NOT CITED"],
  ["PRIMARY MISSION", "18 MONTHS — COMPLETE"],
  ["EXTENDED MISSION", "4 YEARS — COMPLETE"],
  ["FUNDING", "TERMINATED"],
  ["TEAM", "REASSIGNED"],
  ["GROUND STATION", "REPURPOSED"],
  ["TRANSMITTER", "NOMINAL", true],
  ["SHUTDOWN", "NOT ANYBODY'S JOB"],
];

export function Probe() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="bloom text-lg font-semibold tracking-[0.35em]">
        THE PROBE
      </h1>

      <div className="mt-8 grid gap-8 sm:grid-cols-[1fr_240px]">
        <dl className="flex flex-col border border-signal-dim bg-console">
          {DOSSIER.map(([label, value, alert]) => (
            <div
              key={label}
              className="flex justify-between gap-4 border-b border-signal-dim/40 px-4 py-2.5 last:border-b-0"
            >
              <dt className="text-[10px] tracking-[0.3em] text-signal-dim">
                {label}
              </dt>
              <dd
                className={`text-right text-[11px] tracking-widest ${
                  alert ? "text-amber bloom-amber" : "text-signal"
                }`}
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <img
          src="/img/probe-main.webp"
          alt="Line rendering of the probe drifting alone in empty space, dish antenna aimed away, one amber indicator lit"
          width={1200}
          height={1200}
          loading="lazy"
          className="w-full max-w-60 self-start border border-signal-dim"
        />
      </div>

      <div className="mt-12 flex max-w-xl flex-col gap-5 text-sm leading-relaxed tracking-wide text-signal">
        <p>
          The probe launched in a year nobody cites anymore. Primary mission,
          eighteen months. Extended mission, four more years. Then the budget
          ran out, the team was reassigned, and the building became something
          else.
        </p>
        <p>
          Nobody switched off the transmitter. Not out of sentiment — switching
          it off was not anybody's job.
        </p>
        <p>
          It has been sending ever since. Every day, for decades, to a place
          that stopped existing.
        </p>
        <p>
          It does not know that. Probes do not know anything. It runs the
          routine they burned into it before you were born and transmits the
          result.
        </p>
        <p className="bloom font-semibold">
          It never stopped. We stopped listening.
        </p>
      </div>

      <TrajectoryRadar className="mx-auto mt-14 aspect-square w-full max-w-sm" />
    </div>
  );
}
