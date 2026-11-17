import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface OverlayState {
  type: 'drawer' | 'modal';
  title: string;
  wide?: boolean;
  render: () => React.ReactNode;
}

interface OverlayContextValue {
  overlay: OverlayState | null;
  openDrawer: (title: string, render: () => React.ReactNode, opts?: { wide?: boolean }) => void;
  openModal: (title: string, render: () => React.ReactNode, opts?: { wide?: boolean }) => void;
  closeOverlays: () => void;
}

const OverlayContext = createContext<OverlayContextValue | null>(null);

export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [overlay, setOverlay] = useState<OverlayState | null>(null);

  const openDrawer = useCallback(
    (title: string, render: () => React.ReactNode, opts?: { wide?: boolean }) => {
      setOverlay({ type: 'drawer', title, wide: opts?.wide, render });
    },
    []
  );

  const openModal = useCallback(
    (title: string, render: () => React.ReactNode, opts?: { wide?: boolean }) => {
      setOverlay({ type: 'modal', title, wide: opts?.wide, render });
    },
    []
  );

  const closeOverlays = useCallback(() => {
    setOverlay(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlay) setOverlay(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlay]);

  return (
    <OverlayContext.Provider value={{ overlay, openDrawer, openModal, closeOverlays }}>
      {children}
    </OverlayContext.Provider>
  );
}

export function useOverlay() {
  const ctx = useContext(OverlayContext);
  if (!ctx) throw new Error('useOverlay must be used within OverlayProvider');
  return ctx;
}

