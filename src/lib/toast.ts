export type ToastTone = "success" | "error" | "info";

export function notifyToast(message: string, tone: ToastTone = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("northstar:toast", { detail: { message, tone } }));
}
