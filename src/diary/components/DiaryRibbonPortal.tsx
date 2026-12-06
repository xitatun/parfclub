import { type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from 'react';

// Несколько компонентов дневника могут одновременно публиковать свои команды
// в общую ленту (Level 3), поэтому владельцы хранятся в Map.

const owners = new Map<symbol, ReactNode>();
const listeners = new Set<() => void>();
let cachedList: ReactNode[] = [];

function rebuildCache() {
  cachedList = Array.from(owners.values());
}

function emitChange() {
  rebuildCache();
  listeners.forEach((listener) => listener());
}

function publish(owner: symbol, children: ReactNode) {
  if (owners.get(owner) === children) return;
  owners.set(owner, children);
  emitChange();
}

function clear(owner: symbol) {
  if (owners.delete(owner)) emitChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ReactNode[] {
  return cachedList;
}

export function useDiaryRibbonChildren(): ReactNode[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function DiaryRibbonPortal({ children }: { children: ReactNode }) {
  const ownerRef = useRef<symbol | null>(null);
  if (ownerRef.current === null) {
    ownerRef.current = Symbol('diary-ribbon-portal');
  }

  useLayoutEffect(() => {
    if (ownerRef.current) publish(ownerRef.current, children);
  }, [children]);

  useLayoutEffect(() => {
    const owner = ownerRef.current;
    return () => {
      if (owner) clear(owner);
    };
  }, []);

  return null;
}
