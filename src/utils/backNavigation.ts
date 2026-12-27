import { useEffect, useRef } from 'react';

type BackHandler = () => void;

interface BackEntry {
  id: string;
  handler: BackHandler;
}

const backStack: BackEntry[] = [];

export function ensureBackGuard(): void {
  try {
    if (typeof window === 'undefined') return;
    const state = window.history.state as { etnGuard?: boolean } | null;
    if (!state?.etnGuard) {
      window.history.pushState({ etnGuard: true }, '');
    }
  } catch {
    // ignore restricted history environments
  }
}

export function registerBackHandler(id: string, handler: BackHandler): () => void {
  const existingIdx = backStack.findIndex((entry) => entry.id === id);
  if (existingIdx !== -1) {
    backStack.splice(existingIdx, 1);
  }
  backStack.push({ id, handler });
  ensureBackGuard();

  return () => {
    const idx = backStack.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      backStack.splice(idx, 1);
    }
  };
}

export function popTopBackHandler(): boolean {
  const top = backStack.pop();
  if (!top) return false;
  top.handler();
  return true;
}

export function useBackHandler(
  active: boolean,
  id: string,
  onBack: BackHandler,
): void {
  const handlerRef = useRef<BackHandler>(onBack);
  handlerRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    return registerBackHandler(id, () => handlerRef.current());
  }, [active, id]);
}
