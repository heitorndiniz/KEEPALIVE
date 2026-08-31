export function Scanlines() {
  // geometry lives in .scanlines so the drift can be a composited transform
  return <div aria-hidden className="scanlines pointer-events-none z-50" />;
}
