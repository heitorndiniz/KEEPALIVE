import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isAudioLive, startAudio, stopAudio } from "./audio";

export type AudioState = "on" | "standby" | "off";

interface AudioControl {
  /** What the listener wants. */
  enabled: boolean;
  /** What is actually happening — "standby" means armed but not yet unlocked. */
  state: AudioState;
  toggle: () => Promise<void>;
}

const AudioContextValue = createContext<AudioControl>({
  enabled: false,
  state: "off",
  toggle: async () => {},
});

// Gestures browsers accept as permission to make noise. Scrolling is not one
// of them in Chrome, so it is deliberately absent.
const UNLOCK_EVENTS = ["pointerdown", "keydown", "touchend"] as const;

/**
 * One master switch for every sound the station makes.
 *
 * The station wants to be audible on arrival, so audio is enabled by default.
 * Browsers will not allow that without a user gesture, so the provider arms
 * itself instead: it tries to start immediately (which succeeds for returning
 * visitors the browser already trusts), and otherwise waits for the first
 * click, tap or keypress anywhere on the page and starts then. Until that
 * happens the control honestly reads STANDBY rather than ON.
 *
 * Turning it off is remembered for the page load and never re-arms. The
 * station keeps no storage, so the preference does not outlive the visit.
 */
export function AudioProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(true);
  const [live, setLive] = useState(false);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    if (!enabled || live) return;
    let disposed = false;

    const attempt = async () => {
      if (disposed || !enabledRef.current) return;
      try {
        await startAudio();
      } catch {
        return; // no output device, or blocked — stay in standby
      }
      if (disposed) return;
      if (isAudioLive()) {
        setLive(true);
        detach();
      }
    };

    const onGesture = () => void attempt();
    const detach = () => {
      for (const ev of UNLOCK_EVENTS) {
        window.removeEventListener(ev, onGesture);
      }
    };

    for (const ev of UNLOCK_EVENTS) {
      // not `once`: a gesture can arrive while the context is still resuming
      window.addEventListener(ev, onGesture);
    }
    // returning visitors are often allowed to start with no gesture at all
    void attempt();

    return () => {
      disposed = true;
      detach();
    };
  }, [enabled, live]);

  const toggle = useCallback(async () => {
    // armed but still silent: this very click is the gesture that unlocks it
    if (enabled && !live) {
      try {
        await startAudio();
        setLive(isAudioLive());
      } catch {
        setLive(false);
      }
      return;
    }
    if (enabled) {
      await stopAudio();
      setLive(false);
      setEnabled(false);
      return;
    }
    setEnabled(true);
    try {
      await startAudio();
      setLive(isAudioLive());
    } catch {
      setLive(false);
    }
  }, [enabled, live]);

  const state: AudioState = !enabled ? "off" : live ? "on" : "standby";

  return (
    <AudioContextValue.Provider value={{ enabled: enabled && live, state, toggle }}>
      {children}
    </AudioContextValue.Provider>
  );
}

export function useAudio(): AudioControl {
  return useContext(AudioContextValue);
}
