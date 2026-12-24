import { type ComponentChildren, createContext } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { moneyText as mt } from './moneyDoorStrings.ts';
import page from './ownerPage.module.css';
import type { SiteLanguage } from './siteStrings.ts';

interface Notice {
  text: string;
  undo?: (() => void) | undefined;
}
type Say = (text: string, undo?: () => void) => void;

const SayContext = createContext<Say>(() => {});
/** One line that says what was just saved or deleted. */
export const useSay = () => useContext(SayContext);

const UNDO_MS = 10_000;

/** Holds the one status line of a page and lets everything below it write there. */
export function SavedNotice({
  lang,
  children,
}: {
  lang: SiteLanguage;
  children: ComponentChildren;
}) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const line = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notice) return;
    line.current?.focus();
    if (!notice.undo) return;
    const timer = setTimeout(() => setNotice(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const say: Say = (text, undo) => setNotice({ text, undo });
  return (
    <SayContext.Provider value={say}>
      <div ref={line} tabIndex={-1} class={page.saved} data-saved-line="" data-empty={!notice}>
        <span role="status">{notice?.text}</span>
        {notice?.undo && (
          <Button
            size="sm"
            onClick={() => {
              notice.undo?.();
              setNotice(null);
            }}
          >
            {mt.undo[lang]}
          </Button>
        )}
      </div>
      {children}
    </SayContext.Provider>
  );
}
