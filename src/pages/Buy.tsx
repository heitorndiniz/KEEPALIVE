import { useState } from "react";
import { CONTRACT_ADDRESS, PUMP_URL, SOCIAL } from "../config";

const STEPS: Array<[string, string, string]> = [
  [
    "01",
    "GET A SOLANA WALLET",
    "Phantom or Solflare. Install it, create a wallet, back up the recovery phrase offline.",
  ],
  [
    "02",
    "FUND IT WITH SOL",
    "Buy SOL on any exchange and withdraw it to your wallet address.",
  ],
  [
    "03",
    "OPEN PUMP.FUN",
    "Paste the contract address below into the search bar. Verify it matches, character by character.",
  ],
  [
    "04",
    "SWAP SOL FOR $KEEPALIVE",
    "Set the amount and confirm the transaction. You are now listening.",
  ],
];

export function Buy() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTRACT_ADDRESS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — the address is selectable text either way
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="bloom text-lg font-semibold tracking-[0.35em]">
        HOW TO BUY
      </h1>

      <ol className="mt-10 flex flex-col gap-6">
        {STEPS.map(([n, title, body]) => (
          <li key={n} className="flex gap-4 border border-signal-dim bg-console p-4">
            <span className="bloom text-lg font-semibold text-signal">{n}</span>
            <div>
              <h2 className="text-[11px] tracking-[0.3em] text-signal">
                {title}
              </h2>
              <p className="mt-2 text-[11px] leading-relaxed tracking-wide text-signal-dim">
                {body}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10 border border-signal-dim bg-console p-4">
        <p className="text-[10px] tracking-[0.3em] text-signal-dim">
          CONTRACT ADDRESS
        </p>
        {CONTRACT_ADDRESS !== "" ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code className="break-all text-sm text-signal">
              {CONTRACT_ADDRESS}
            </code>
            <button
              type="button"
              onClick={() => void copy()}
              className="border border-signal-dim px-3 py-1.5 text-[10px] tracking-[0.25em] text-signal-dim hover:border-signal hover:text-signal"
            >
              {copied ? "COPIED" : "COPY"}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            <p className="text-sm tracking-widest text-amber bloom-amber">
              PUBLISHED AT LAUNCH — TRUST ONLY OFFICIAL CHANNELS.
            </p>
            {SOCIAL.x !== "" && (
              <p className="text-[11px] leading-relaxed tracking-widest text-signal-dim">
                THE ONLY OFFICIAL CHANNEL IS{" "}
                <a
                  href={SOCIAL.x}
                  target="_blank"
                  rel="noreferrer"
                  className="text-signal underline underline-offset-4 hover:text-amber"
                >
                  X.COM/KEEPALIVESOL
                </a>
                . THE ADDRESS WILL BE POSTED THERE AND NOWHERE ELSE.
              </p>
            )}
          </div>
        )}
        {PUMP_URL !== "" && (
          <a
            href={PUMP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block border border-signal-dim px-4 py-2 text-[11px] tracking-[0.25em] text-signal-dim hover:border-signal hover:text-signal"
          >
            OPEN PUMP.FUN
          </a>
        )}
      </div>
    </div>
  );
}
