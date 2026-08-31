interface ReadoutProps {
  label: string;
  value: string;
  alert?: boolean;
  live?: boolean;
}

export function Readout({ label, value, alert = false, live = false }: ReadoutProps) {
  return (
    <div className="flex flex-col gap-1" aria-live={live ? "polite" : undefined}>
      <span className="text-[10px] tracking-[0.3em] text-signal-dim">
        {label}
      </span>
      <span
        className={`text-sm tracking-widest ${alert ? "text-amber bloom-amber" : "text-signal"}`}
      >
        {value}
      </span>
    </div>
  );
}
