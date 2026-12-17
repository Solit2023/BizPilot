"use client";

import { useEffect, useRef, useState } from "react";
import { ScanBarcode, X } from "lucide-react";

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorInstance {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

/**
 * Camera barcode scanner (Sales + Inventory).
 *
 * Uses the BarcodeDetector API where the browser provides it (Chrome on
 * Android/desktop). Camera access is requested only when the user taps
 * the button (Permissions-Policy in next.config.ts allows camera=(self)).
 * Where detection or camera is unavailable we say so and the manual
 * type/search field remains the fallback — scanning is an accelerator,
 * never a requirement.
 */
export default function BarcodeScanner({
  onDetected,
  label = "Scan barcode",
  className = "",
}: {
  onDetected: (code: string) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  function stopScanner() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function close() {
    stopScanner();
    setOpen(false);
    setError("");
  }

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function start() {
      const Detector = (
        window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
      ).BarcodeDetector;
      if (!Detector) {
        setError(
          "Barcode scanning is not supported in this browser. Type the barcode (or SKU) into the search box instead — that works exactly the same.",
        );
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is not available on this device. Type the barcode (or SKU) into the search box instead.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => undefined);

        const detector = new Detector({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"],
        });

        timerRef.current = window.setInterval(() => {
          void (async () => {
            try {
              const codes = await detector.detect(video);
              const value = codes[0]?.rawValue?.trim();
              if (value) {
                stopScanner();
                setOpen(false);
                onDetected(value);
              }
            } catch {
              // Transient decode errors (motion blur etc.) — keep scanning.
            }
          })();
        }, 250);
      } catch {
        if (!cancelled) {
          setError(
            "Camera permission was denied or the camera is busy. You can allow camera access in your browser settings, or type the barcode (or SKU) into the search box instead.",
          );
        }
      }
    }

    void start();
    return () => {
      cancelled = true;
      stopScanner();
    };
    // onDetected is a stable-enough callback from callers (setState wrappers).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-white/15 dark:bg-white/10 dark:text-slate-200 ${className}`}
        aria-label={label}
      >
        <ScanBarcode size={18} aria-hidden /> {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Barcode scanner"
          onClick={close}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-navy-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">Scan a barcode</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close scanner"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            {error ? (
              <div>
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200" role="alert">
                  {error}
                </p>
                <button type="button" onClick={close} className="bp-btn-primary mt-4 w-full">
                  Type it instead
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="mt-3 aspect-[4/3] w-full rounded-xl bg-black object-cover"
                  aria-label="Camera preview — point at a barcode"
                />
                <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400" role="status">
                  Point the camera at a barcode… we will fill it in when it reads.
                </p>
                <button type="button" onClick={close} className="bp-btn-secondary mt-4 w-full">
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
