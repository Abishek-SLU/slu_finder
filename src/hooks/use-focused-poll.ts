import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

// Serial polling: no overlapping reads, no background updates, no late blur results.
export function useFocusedPoll<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refreshRef = useRef<() => void>(() => { });
  const generation = useRef(0);
  const inFlight = useRef<Promise<T> | null>(null);
  useFocusEffect(useCallback(() => {
    let alive = true;
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const visible = () => AppState.currentState !== "background" && AppState.currentState !== "inactive" &&
      (Platform.OS !== "web" || document.visibilityState === "visible");
    async function poll() {
      if (!alive || pending || !visible()) return;
      clearTimeout(timer);
      pending = true;
      const revision = generation.current;
      try {
        // A newly focused screen waits for an old read to settle before starting another.
        if (inFlight.current) {
          try { await inFlight.current; } catch { /* The owning poll handles errors. */ }
          if (!alive || !visible()) return;
        }
        const request = load();
        inFlight.current = request;
        let result: T;
        try { result = await request; }
        finally { if (inFlight.current === request) inFlight.current = null; }
        if (alive && visible() && revision === generation.current) { setData(result); setError(""); }
      } catch (e) {
        if (alive && visible() && revision === generation.current) {
          // Hide cached private content when access is revoked or cannot be verified.
          setData(null); setError(e instanceof Error ? e.message : "Unable to refresh messages.");
        }
      } finally {
        pending = false;
        if (alive) {
          if (revision === generation.current && visible()) setLoading(false);
          if (visible()) timer = setTimeout(() => void poll(), revision === generation.current ? 5000 : 0);
        }
      }
    }
    function visibilityChanged() {
      generation.current++;
      clearTimeout(timer);
      if (visible()) void poll();
    }
    refreshRef.current = () => { generation.current++; void poll(); };
    setLoading(true); setData(null); setError("");
    const subscription = AppState.addEventListener("change", visibilityChanged);
    if (Platform.OS === "web") document.addEventListener("visibilitychange", visibilityChanged);
    void poll();
    return () => {
      alive = false; generation.current++; clearTimeout(timer); subscription.remove();
      refreshRef.current = () => { };
      if (Platform.OS === "web") document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, [load]));
  const refresh = useCallback(() => refreshRef.current(), []);
  return { data, loading, error, refresh };
}
