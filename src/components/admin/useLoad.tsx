"use client";
import { useCallback, useEffect, useState } from "react";

/** Loads data for an admin screen and runs actions with a shared busy/error/message state. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    setError("");
    try {
      setData(await load());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(async (work: () => Promise<void>, done?: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await work();
      if (done) setMessage(done);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }, []);

  return { data, setData, error, message, busy, reload, run };
}

export function Feedback({ error, message }: { error: string; message: string }) {
  return (
    <>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {message ? <p className="ok" role="status">{message}</p> : null}
    </>
  );
}
