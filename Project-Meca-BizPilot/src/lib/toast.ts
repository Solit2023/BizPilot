export type ToastKind = "success" | "error" | "info";

export interface ToastDetail {
  id: string;
  message: string;
  kind: ToastKind;
}

export interface ConfirmDetail {
  title: string;
  message: string;
  confirmLabel: string;
  resolve: (value: boolean) => void;
}

export function notify(message: string, kind: ToastKind = "info") {
  if (typeof window === "undefined") return;
  const detail: ToastDetail = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    message,
    kind,
  };
  window.dispatchEvent(new CustomEvent<ToastDetail>("bp-toast", { detail }));
}

export function notifyError(message: string) {
  notify(message, "error");
}

export function notifySuccess(message: string) {
  notify(message, "success");
}

export function confirmAction(
  message: string,
  options?: { title?: string; confirmLabel?: string }
): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  return new Promise((resolve) => {
    const detail: ConfirmDetail = {
      title: options?.title ?? "Are you sure?",
      message,
      confirmLabel: options?.confirmLabel ?? "Yes, continue",
      resolve,
    };
    window.dispatchEvent(new CustomEvent<ConfirmDetail>("bp-confirm", { detail }));
  });
}
