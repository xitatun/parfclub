import { type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from 'react';

let activeOwner: symbol | null = null;
let currentChildren: ReactNode = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function publishScenarsRibbonChildren(owner: symbol, children: ReactNode) {
  activeOwner = owner;
  currentChildren = children;
  emitChange();
}

function clearScenarsRibbonChildren(owner: symbol) {
  if (activeOwner === owner) {
    activeOwner = null;
    currentChildren = null;
    emitChange();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ReactNode {
  return currentChildren;
}

export function useScenarsRibbonChildren(): ReactNode {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function ScenarsRibbonPortal({ children }: { children: ReactNode }) {
  const ownerRef = useRef<symbol | null>(null);
  if (ownerRef.current === null) {
    ownerRef.current = Symbol('scenars-ribbon-portal');
  }

  useLayoutEffect(() => {
    if (ownerRef.current) {
      publishScenarsRibbonChildren(ownerRef.current, children);
    }
  }, [children]);

  useLayoutEffect(() => {
    const owner = ownerRef.current;
    return () => {
      if (owner) {
        clearScenarsRibbonChildren(owner);
      }
    };
  }, []);

  return null;
}
