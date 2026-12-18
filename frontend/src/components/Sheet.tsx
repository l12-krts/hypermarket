import { AnimatePresence, motion, useDragControls, useMotionValue, useReducedMotion, useTransform, type PanInfo } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { sheetIn, sheetOut } from '../lib/motion';
import { useI18n } from '../lib/i18n';

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: ReactNode;
  /** full = nearly full-height sheet (product pages, viewers); auto = fits content */
  size?: 'auto' | 'full';
  dark?: boolean;
};

/**
 * iOS-style bottom sheet. Slides up on the drawer curve, drags down to dismiss — a quick flick is
 * enough (velocity), it doesn't have to cross a distance threshold. On wide screens it becomes a
 * centered dialog. Scroll inside is contained so the page behind never moves.
 */
export function Sheet({ open, onClose, children, title, size = 'auto', dark }: Props) {
  const reduce = useReducedMotion();
  const controls = useDragControls();
  const y = useMotionValue(0);
  const overlayOpacity = useTransform(y, [0, 400], [1, 0.2]);
  const scroller = useRef<HTMLDivElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
          <motion.div
            className="absolute inset-0 bg-black/40"
            style={{ opacity: overlayOpacity }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.3 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            onClick={onClose}
          />
          <motion.div
            className={`relative flex w-full flex-col overflow-hidden rounded-t-[28px] md:max-w-lg md:rounded-[28px] ${
              dark ? 'bg-[#111] text-white' : 'bg-card text-fg'
            } ${size === 'full' ? 'h-[92dvh] md:h-[86dvh]' : 'max-h-[92dvh]'}`}
            style={{ y, boxShadow: '0 -10px 40px rgb(0 0 0 / 0.18)' }}
            initial={reduce ? { opacity: 0 } : { y: '100%' }}
            animate={reduce ? { opacity: 1 } : { y: 0, transition: sheetIn }}
            exit={reduce ? { opacity: 0 } : { y: '100%', transition: sheetOut }}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.9 }}
            onDragEnd={onDragEnd}
          >
            {/* Grab area: the handle and title row start the drag; content below scrolls normally. */}
            <div
              className="shrink-0 cursor-grab touch-none select-none px-5 pb-2 pt-2.5 active:cursor-grabbing"
              onPointerDown={(e) => controls.start(e)}
            >
              <div className={`mx-auto mb-2 h-1.5 w-10 rounded-full ${dark ? 'bg-white/25' : 'bg-line-strong'}`} />
              <div className="flex min-h-9 items-center gap-3">
                <div className="min-w-0 flex-1 text-[17px] font-semibold tracking-[-0.01em]">{title}</div>
                <button
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className={`pressable grid size-8 place-items-center rounded-full ${dark ? 'bg-white/12' : 'bg-card-2'}`}
                >
                  <X size={17} strokeWidth={2.4} className="opacity-70" />
                </button>
              </div>
            </div>
            <div
              ref={scroller}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))]"
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
