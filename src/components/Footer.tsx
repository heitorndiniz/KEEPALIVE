import { CONTRACT_ADDRESS, SOCIAL } from "../config";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-signal-dim/50 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 text-[11px] leading-relaxed tracking-widest text-signal-dim">
        {(SOCIAL.x !== "" || SOCIAL.telegram !== "") && (
          <div className="flex gap-8">
            {SOCIAL.x !== "" && (
              <a
                className="hover:text-signal"
                href={SOCIAL.x}
                target="_blank"
                rel="noreferrer"
              >
                X
              </a>
            )}
            {SOCIAL.telegram !== "" && (
              <a
                className="hover:text-signal"
                href={SOCIAL.telegram}
                target="_blank"
                rel="noreferrer"
              >
                TELEGRAM
              </a>
            )}
          </div>
        )}
        <p>
          CONTRACT:{" "}
          {CONTRACT_ADDRESS !== "" ? CONTRACT_ADDRESS : "PUBLISHED AT LAUNCH"}
        </p>
        <p>
          $KEEPALIVE IS A MEME TOKEN WITH NO UTILITY, NO ROADMAP AND NO INTRINSIC
          VALUE. NOTHING HERE IS FINANCIAL ADVICE. EXPECT NOTHING.
        </p>
        <p>$KEEPALIVE · SOLANA</p>
      </div>
    </footer>
  );
}
