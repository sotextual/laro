'use client';
// Small pieces shared by several screens.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { GLASSES, Sprite } from '../art';
import type { View } from './question';

const FOCUSABLE = 'button:not(:disabled),input,select,textarea,a[href]';

/** Keeps Tab inside an open dialog by wrapping from the last control to the first, and back. */
export function trapTab(event: KeyboardEvent, dialog: HTMLElement | null, selector = FOCUSABLE) {
  if (event.key !== 'Tab') return;
  const controls = dialog?.querySelectorAll<HTMLElement>(selector);
  if (!controls?.length) return;
  const first = controls[0], last = controls[controls.length - 1], focused = document.activeElement;
  if (event.shiftKey && (focused === first || focused === dialog)) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && focused === last) { event.preventDefault(); first.focus(); }
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useLayoutEffect(() => { close.current = onClose; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current();
      trapTab(event, dialog.current);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); opener?.focus(); };
  }, []);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={dialog} tabIndex={-1}>
        <div className="modal-heading">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={21} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PageTitle({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="page-title">
      <div className="eyebrow"><span className="live-square" />{eyebrow}</div>
      <h1 className="pixel">{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}

type SwitchProps = { on: boolean; onClick: () => void; label: string; className?: string };
export function Switch({ on, onClick, label }: SwitchProps) {
  return <button className={`auto-toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={onClick}><span className="toggle-track"><span /></span></button>;
}

export function GlassesButton({ on, onClick, className }: Omit<SwitchProps, 'label'>) {
  return <button className={`${className} ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label="Hyung glasses mode" title="Hyung glasses mode" onClick={onClick}><Sprite {...GLASSES} /></button>;
}

const NAV_ICONS: Record<View, string> = {
  career: 'M4 0h6v1h2v2h1v2h1v4h-1v2h-1v2h-2v1H4v-1H2v-2H1V9H0V5h1V3h1V1h2Zm1 4v5h4V4Z',
  phrasebook: 'M0 2h6v1h2V2h6v10H8v1H6v-1H0Zm2 2v6h4V4Zm6 0v6h4V4Z',
  locker: 'M3 1h3v1h2V1h3v1h1v1h1v1h1v3h-3v6H3V7H0V4h1V3h1V2h1Z',
  studio: 'M5 0h4v7H5ZM3 5h2v3h4V5h2v4H8v3h2v2H4v-2h2V9H3Z',
  news: 'M0 2h14v10H0ZM2 4v3h4V4ZM7 4v1h5V4ZM7 6v1h5V6ZM2 9v1h10V9Z',
};
const LISTEN_ICON = 'M0 5h3V4h1V3h1V2h2v10H5v-1H4v-1H3V9H0ZM9 4h1v1h1v4h-1v1H9V8h1V6H9ZM11 2h1v1h1v8h-1v1h-1v-1h1V3h-1Z';

function PixelIcon({ path, size }: { path: string; size: number }) {
  return <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true"><path d={path} /></svg>;
}
export const NavIcon = ({ name }: { name: View }) => <PixelIcon path={NAV_ICONS[name]} size={28} />;
export const ListenIcon = () => <PixelIcon path={LISTEN_ICON} size={30} />;
