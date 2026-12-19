"use client";

import { useCallback, useEffect, useRef } from "react";

interface SplashScreenProps {
  onDone: () => void;
  durationMs?: number;
}

export default function SplashScreen({
  onDone,
  durationMs = 1500,
}: SplashScreenProps) {
  const doneRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onDoneRef.current();
  }, []);

  useEffect(() => {
    timerRef.current = setTimeout(finish, durationMs);
    const onKey = () => finish();
    window.addEventListener("keydown", onKey);
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      window.removeEventListener("keydown", onKey);
    };
  }, [durationMs, finish]);

  return (
    <div
      role="dialog"
      aria-label="Kifayah"
      aria-modal="true"
      onClick={finish}
      className="splash fade-in fixed inset-0 z-50 flex min-h-screen w-full cursor-pointer flex-col items-center justify-center bg-parchment px-6 text-center text-ink"
    >
      <h1 className="font-serif text-5xl font-semibold tracking-tight text-sage">
        Kifayah
      </h1>
      <p className="mt-3 text-base text-ink">Ready before it happens</p>
      <p className="absolute inset-x-0 bottom-6 px-6 text-xs text-olive">
        Mazhab Syafi&apos;i (Malaysia) · Rujuk pegawai agama untuk kes khas.
      </p>
      <span className="sr-only">Tap to continue</span>
    </div>
  );
}
