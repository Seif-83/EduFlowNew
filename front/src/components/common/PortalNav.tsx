import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LayoutGrid } from 'lucide-react';
import { ActivePill } from './AuroraKit';

/**
 * PortalLayout — one navigation pattern for all portals.
 *
 *  Desktop (>= lg): sticky liquid-glass sidebar on the start side (right in RTL).
 *                   No horizontal scrolling; long lists scroll vertically inside the panel.
 *  Mobile / tablet: floating glass dock at the bottom (4 sections + "More"),
 *                   "More" opens a sheet with every section. The active section is always
 *                   visible in the dock.
 *
 *  Labels may start with an emoji and end with "(3)" — the emoji is dropped (the icon replaces it)
 *  and the number becomes a badge.
 */

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  desc?: string;
  badge?: number;
  /** short label for the mobile dock (defaults to the first two words) */
  short?: string;
}

interface PortalLayoutProps {
  items: PortalNavItem[];
  active: string;
  onChange: (id: string) => void;
  /** unique per portal so pills of different portals never animate into each other */
  layoutId: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

const EMOJI_LEAD = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u;
const COUNT_TAIL = /\s*\((\d+)\)\s*$/;

function parseItem(item: PortalNavItem) {
  let label = item.label.replace(EMOJI_LEAD, '');
  let badge = item.badge;
  const m = COUNT_TAIL.exec(label);
  if (m) {
    label = label.replace(COUNT_TAIL, '');
    if (badge === undefined) badge = parseInt(m[1], 10);
  }
  const short = item.short ?? label.split(' ').slice(0, 2).join(' ');
  return { ...item, label, badge, short };
}

const Badge: React.FC<{ n?: number; active?: boolean }> = ({ n, active }) =>
  n && n > 0 ? (
    <span
      className={`shrink-0 min-w-[1.35rem] h-[1.35rem] px-1.5 rounded-full text-[10px] font-black flex items-center justify-center ${
        active ? 'bg-white text-indigo-700' : 'bg-rose-500 text-white shadow-sm shadow-rose-500/30'
      }`}
    >
      {n}
    </span>
  ) : null;

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  items,
  active,
  onChange,
  layoutId,
  title = 'أقسام البوابة',
  subtitle,
  children,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const reduce = useReducedMotion();
  const parsed = items.map(parseItem);

  // Mobile dock: first 4 + More; the active section is always shown.
  const DOCK_MAX = 4;
  const hasMore = parsed.length > DOCK_MAX + 1;
  let dock = parsed;
  if (hasMore) {
    const activeIdx = parsed.findIndex((i) => i.id === active);
    dock = activeIdx >= DOCK_MAX ? [...parsed.slice(0, DOCK_MAX - 1), parsed[activeIdx]] : parsed.slice(0, DOCK_MAX);
  }
  const moreHasBadge = hasMore && parsed.some((i) => !dock.includes(i) && (i.badge ?? 0) > 0);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  // Hide the dock while a text field is focused: on Android/iOS the keyboard would push it over the input.
  useEffect(() => {
    const isField = (t: EventTarget | null) =>
      t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !['checkbox', 'radio', 'button', 'submit'].includes((t as HTMLInputElement).type);
    const on = (e: FocusEvent) => isField(e.target) && setTyping(true);
    const off = () => setTyping(false);
    document.addEventListener('focusin', on);
    document.addEventListener('focusout', off);
    return () => {
      document.removeEventListener('focusin', on);
      document.removeEventListener('focusout', off);
    };
  }, []);

  const select = (id: string) => {
    onChange(id);
    setSheetOpen(false);
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-[17.5rem_minmax(0,1fr)] gap-6 items-start">
        {/* ============================ Desktop sidebar ============================ */}
        <aside className="hidden lg:block sticky top-28 self-start">
          <nav
            aria-label={title}
            className="liquid-panel rounded-[1.75rem] p-3 max-h-[calc(100vh-8.5rem)] overflow-y-auto scrollbar-none"
          >
            <div className="px-3 pt-2 pb-3 mb-2 border-b border-indigo-200/40">
              <div className="text-sm font-black text-slate-900">{title}</div>
              {subtitle && <div className="text-[11px] text-slate-500 mt-0.5">{subtitle}</div>}
            </div>

            <ul className="space-y-1">
              {parsed.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === active;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => select(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-right cursor-pointer transition-colors ${
                        isActive ? 'text-white' : 'text-slate-700 hover:bg-white/70 hover:text-indigo-700'
                      }`}
                    >
                      {isActive && <ActivePill layoutId={`${layoutId}-side`} className="rounded-2xl liquid-pill" />}
                      <span
                        className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-gradient-to-br from-indigo-50 to-white text-indigo-600 border border-white shadow-sm'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className="block text-[13px] font-bold leading-snug truncate">{item.label}</span>
                        {item.desc && (
                          <span className={`block text-[10.5px] mt-0.5 truncate ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                            {item.desc}
                          </span>
                        )}
                      </span>
                      <span className="relative">
                        <Badge n={item.badge} active={isActive} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* ================================ Content ================================ */}
        <motion.div
          key={active}
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 space-y-6"
        >
          {children}
        </motion.div>
      </div>

      {/* space so the dock never covers the last card */}
      <div className="h-24 lg:hidden" aria-hidden="true" />

      {/* ============================== Mobile dock =============================== */}
      <div className={`lg:hidden fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 pointer-events-none transition-all duration-300 ${typing ? 'translate-y-[160%] opacity-0' : 'translate-y-0 opacity-100'}`}>
        <nav aria-label={title} className="pointer-events-auto liquid-dock mx-auto max-w-md rounded-[1.75rem] p-1.5 flex items-stretch gap-0.5">
          {dock.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === active;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => select(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-[1.25rem] py-2 min-h-[3.5rem] cursor-pointer transition-colors ${
                  isActive ? 'text-white' : 'text-slate-600'
                }`}
              >
                {isActive && <ActivePill layoutId={`${layoutId}-dock`} className="rounded-[1.25rem] liquid-pill" />}
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {!isActive && (item.badge ?? 0) > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </span>
                <span className="relative text-[10px] font-bold leading-none max-w-full truncate px-0.5">{item.short}</span>
              </button>
            );
          })}

          {hasMore && (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={sheetOpen}
              className="relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-[1.25rem] py-2 min-h-[3.5rem] text-slate-600 cursor-pointer"
            >
              <span className="relative">
                <LayoutGrid className="w-5 h-5" />
                {moreHasBadge && <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />}
              </span>
              <span className="text-[10px] font-bold leading-none">المزيد</span>
            </button>
          )}
        </nav>
      </div>

      {/* ============================ "More" bottom sheet ========================== */}
      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
              className="lg:hidden fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm"
            />
            <motion.div
              key="sheet"
              role="dialog"
              aria-label={title}
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="lg:hidden fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 liquid-panel rounded-[2rem] p-4 max-h-[70dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between px-1 pb-3">
                <div className="text-sm font-black text-slate-900">{title}</div>
                <div className="w-10 h-1 rounded-full bg-slate-300/70" aria-hidden="true" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {parsed.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === active;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => select(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative rounded-2xl p-3 text-right flex flex-col gap-2 cursor-pointer transition-colors ${
                        isActive ? 'liquid-pill text-white' : 'bg-white/60 border border-white/80 text-slate-800 hover:bg-white/90'
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            isActive ? 'bg-white/20' : 'bg-gradient-to-br from-indigo-50 to-white text-indigo-600 border border-white shadow-sm'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <Badge n={item.badge} active={isActive} />
                      </span>
                      <span className="text-[13px] font-bold leading-snug">{item.label}</span>
                      {item.desc && <span className={`text-[10.5px] leading-snug ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>{item.desc}</span>}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};