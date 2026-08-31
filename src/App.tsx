import { BootSequence } from "./components/BootSequence";
import { Footer } from "./components/Footer";
import { NavBar } from "./components/NavBar";
import { Scanlines } from "./components/Scanlines";
import { AudioProvider } from "./lib/AudioProvider";
import { Link, RouterProvider, useRoute } from "./lib/router";
import { Archive } from "./pages/Archive";
import { Buy } from "./pages/Buy";
import { Demo } from "./pages/Demo";
import { Probe } from "./pages/Probe";
import { Station } from "./pages/Station";

function NoCarrier() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-6 px-4 py-16 sm:px-6">
      <p className="text-sm tracking-widest text-signal-dim">
        NO CARRIER ON THIS FREQUENCY.
      </p>
      <Link
        to="/"
        className="border border-signal-dim px-4 py-2 text-[11px] tracking-[0.25em] text-signal-dim hover:border-signal hover:text-signal"
      >
        RETURN TO STATION
      </Link>
    </div>
  );
}

function Routes() {
  const path = useRoute();
  switch (path) {
    case "/":
      return <Station />;
    case "/archive":
      return <Archive />;
    case "/probe":
      return <Probe />;
    case "/buy":
      return <Buy />;
    case "/demo":
      return <Demo />;
    default:
      return <NoCarrier />;
  }
}

export default function App() {
  return (
    <AudioProvider>
      <RouterProvider>
        <div aria-hidden className="starfield" />
        <div className="relative z-10 flex min-h-dvh flex-col">
          <NavBar />
          <main className="flex flex-1 flex-col">
            <Routes />
          </main>
          <Footer />
        </div>
        <Scanlines />
        <BootSequence />
      </RouterProvider>
    </AudioProvider>
  );
}
