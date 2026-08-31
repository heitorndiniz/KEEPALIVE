import { useAudio } from "../lib/AudioProvider";
import { Link, useRoute } from "../lib/router";

const LINKS: Array<[string, string]> = [
  ["/", "STATION"],
  ["/archive", "ARCHIVE"],
  ["/probe", "PROBE"],
  ["/buy", "BUY"],
];

const SND_LABEL = { on: "ON", standby: "STBY", off: "OFF" } as const;

export function NavBar() {
  const path = useRoute();
  const { state, toggle } = useAudio();

  return (
    <nav className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
      <Link to="/" className="bloom text-sm font-semibold tracking-[0.35em]">
        KEEPALIVE
      </Link>
      <div className="flex items-center gap-4 sm:gap-7">
        {LINKS.map(([to, label]) => (
          <Link
            key={to}
            to={to}
            aria-current={path === to ? "page" : undefined}
            className={`text-[11px] tracking-[0.25em] ${
              path === to
                ? "text-signal"
                : "text-signal-dim hover:text-signal"
            }`}
          >
            {label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => void toggle()}
          aria-pressed={state === "on"}
          aria-label={`Station audio: ${state === "standby" ? "standby, starts on first interaction" : state}`}
          className={`border px-2 py-1 text-[10px] tracking-[0.2em] ${
            state === "on"
              ? "border-signal text-signal"
              : "border-signal-dim text-signal-dim hover:border-signal hover:text-signal"
          }`}
        >
          SND {SND_LABEL[state]}
        </button>
      </div>
    </nav>
  );
}
