import { create } from "zustand";

interface ToastItem {
  id: number;
  message: string;
  tone?: "default" | "error";
}

interface UiState {
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: number) => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  pushToast: (message, tone = "default") => {
    const id = Date.now();
    set((state) => ({
      toasts: [...state.toasts, { id, message, tone }]
    }));
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((item) => item.id !== id)
      }));
    }, 2600);
  },
  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id)
    }));
  }
}));

