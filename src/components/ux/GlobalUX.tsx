import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Heavy UI is lazy: it is only downloaded the first time it is needed.
const CommandPalette = lazy(() => import('./CommandPalette'));
const ShortcutsHelp = lazy(() => import('./ShortcutsHelp'));

export const OPEN_PALETTE_EVENT = 'ct:open-palette';

const isTypingTarget = (el: EventTarget | null) => {
  const t = el as HTMLElement | null;
  if (!t || !t.tagName) return false;
  const tag = t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (t.isContentEditable) return true;
  return !!t.closest?.('.monaco-editor, .cm-editor, .CodeMirror, [contenteditable="true"], [role="textbox"]');
};

/** Global keyboard layer: Cmd/Ctrl+K palette, ? help, g-then-key navigation. */
const GlobalUX: React.FC = () => {
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const gPending = useRef<number | null>(null);

  const openPalette = useCallback(() => { setHelpOpen(false); setPaletteOpen(true); }, []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const openHelp = useCallback(() => { setPaletteOpen(false); setHelpOpen(true); }, []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        setHelpOpen(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target)) return;

      if (gPending.current) {
        window.clearTimeout(gPending.current);
        gPending.current = null;
        const dest = { p: '/problems', d: '/top', c: '/contest' }[e.key.toLowerCase() as 'p' | 'd' | 'c'];
        if (dest) { e.preventDefault(); navigate(dest); }
        return;
      }
      if (e.key === 'g' || e.key === 'G') {
        gPending.current = window.setTimeout(() => { gPending.current = null; }, 1200);
      } else if (e.key === '?') {
        e.preventDefault();
        setPaletteOpen(false);
        setHelpOpen((o) => !o);
      }
    };
    const onOpen = () => openPalette();
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
      if (gPending.current) window.clearTimeout(gPending.current);
    };
  }, [navigate, openPalette]);

  return (
    <Suspense fallback={null}>
      {paletteOpen && <CommandPalette onClose={closePalette} onShowShortcuts={openHelp} />}
      {helpOpen && <ShortcutsHelp onClose={closeHelp} />}
    </Suspense>
  );
};

export default GlobalUX;
