import { type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from 'react';

export const RIBBON_TAB_SLOT_ID = 'workspace-ribbon-tab-slot';
export const RIBBON_SLOT_READY_EVENT = 'atelier:ribbon-slot-ready';

let activeOwner: symbol | null = null;
let currentChildren: ReactNode = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function publishRibbonPortalChildren(owner: symbol, children: ReactNode) {
  activeOwner = owner;
  currentChildren = children;
  emitChange();
}

function clearRibbonPortalChildren(owner: symbol) {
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

export function useRibbonPortalChildren(): ReactNode {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

interface RibbonToolbarPortalProps {
  children: ReactNode;
}

export function RibbonToolbarPortal({ children }: RibbonToolbarPortalProps) {
  const ownerRef = useRef<symbol | null>(null);
  if (ownerRef.current === null) {
    ownerRef.current = Symbol('ribbon-portal');
  }

  useLayoutEffect(() => {
    if (ownerRef.current) {
      publishRibbonPortalChildren(ownerRef.current, children);
    }
  }, [children]);

  useLayoutEffect(() => {
    const owner = ownerRef.current;
    return () => {
      if (owner) {
        clearRibbonPortalChildren(owner);
      }
    };
  }, []);

  return null;
}
