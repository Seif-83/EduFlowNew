import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

/* -------------------------------------------------------------------------- */
/*  AuroraBackground — drifting blue / violet / cyan mesh                     */
/* -------------------------------------------------------------------------- */
export const AuroraBackground: React.FC<{ grid?: boolean }> = ({ grid = true }) => (
  <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
    <div
      className="aurora-blob w-[620px] h-[620px] -top-40 -right-24 bg-blue-600/35"
      style={{ animation: 'var(--animate-aurora-1)' }}
    />
    <div
      className="aurora-blob w-[560px] h-[560px] top-1/4 -left-40 bg-violet-600/30"
      style={{ animation: 'var(--animate-aurora-2)' }}
    />
    <div
      className="aurora-blob w-[480px] h-[480px] top-[55%] right-1/4 bg-cyan-500/20"
      style={{ animation: 'var(--animate-aurora-3)' }}
    />
    {grid && (
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(rgb(148 163 184 / 0.10) 1px, transparent 1px), linear-gradient(90deg, rgb(148 163 184 / 0.10) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 75% 55% at 50% 18%, black, transparent)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 55% at 50% 18%, black, transparent)',
        }}
      />
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  TiltCard — 3D tilt toward the cursor with a moving glare                  */
/* -------------------------------------------------------------------------- */
interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  /** max rotation in degrees */
  max?: number;
  onClick?: () => void;
  ariaLabel?: string;
}

export const TiltCard: React.FC<TiltCardProps> = ({ children, className = '', max = 9, onClick, ariaLabel }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 180, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 180, damping: 18, mass: 0.6 });

  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const gx = useTransform(sx, (v) => `${v * 100}%`);
  const gy = useTransform(sy, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(380px circle at ${gx} ${gy}, rgba(255,255,255,0.16), transparent 60%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === 'touch' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      style={reduce ? undefined : { rotateX, rotateY, transformPerspective: 900, transformStyle: 'preserve-3d' }}
      className={`group relative ${className}`}
    >
      {children}
      {!reduce && (
        <motion.div
          aria-hidden="true"
          style={{ background: glare }}
          className="absolute inset-0 rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        />
      )}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/*  SpotlightCard — soft light that follows the cursor                        */
/* -------------------------------------------------------------------------- */
export const SpotlightCard: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...rest }) => {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  AnimatedCounter — counts up when scrolled into view                       */
/*  Accepts "4", "100%", "24/7", "1500 EGP", "88.5%", "5 مكتمل".               */
/*  The leading number animates; the rest is shown as-is. When the value      */
/*  changes later (e.g. a new student), it counts from the old number.        */
/* -------------------------------------------------------------------------- */
export const AnimatedCounter: React.FC<{ value: string | number; className?: string }> = ({ value, className = '' }) => {
  const text = String(value);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const match = /^(-?\d+(?:\.\d+)?)(.*)$/s.exec(text);
  const target = match ? parseFloat(match[1]) : 0;
  const decimals = match && match[1].includes('.') ? match[1].split('.')[1].length : 0;
  const suffix = match ? match[2] : '';
  const [n, setN] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (!inView || !match) return;
    if (reduce) {
      setN(target);
      from.current = target;
      return;
    }
    const controls = animate(from.current, target, {
      duration: 1.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setN(v),
      onComplete: () => {
        from.current = target;
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, target, reduce]);

  if (!match) return <span className={className}>{text}</span>;
  // Arabic suffixes must keep the page's RTL flow; everything else is forced LTR.
  const hasArabic = /[\u0600-\u06FF]/.test(suffix);
  const shown = decimals ? n.toFixed(decimals) : String(Math.round(n));
  return (
    <span ref={ref} dir={hasArabic ? undefined : 'ltr'} className={`tabular-nums ${className}`}>
      {shown}
      {suffix}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/*  Reveal — scroll-reveal wrapper                                            */
/* -------------------------------------------------------------------------- */
export const Reveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}> = ({ children, className = '', delay = 0, y = 28 }) => (
  <motion.div
    initial={{ opacity: 0, y, filter: 'blur(6px)' }}
    whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    viewport={{ once: true, margin: '-70px' }}
    transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

/* -------------------------------------------------------------------------- */
/*  ActivePill — sliding highlight behind the active tab / nav item           */
/*  Put it as the first child of a `relative` button, only when active.       */
/*  Use a different `layoutId` per tab bar so bars don't animate each other.  */
/* -------------------------------------------------------------------------- */
export const ActivePill: React.FC<{ layoutId: string; className?: string }> = ({
  layoutId,
  className = 'rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-lg shadow-indigo-500/30',
}) => (
  <motion.span
    layoutId={layoutId}
    aria-hidden="true"
    className={`absolute inset-0 ${className}`}
    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
  />
);

/* -------------------------------------------------------------------------- */
/*  LiquidBackdrop — colourful fixed mesh behind the light dashboards.        */
/*  Glass needs something colourful behind it to refract. Put it as the       */
/*  first child of a `relative isolate` wrapper. GPU-friendly: only           */
/*  transform animates, and it's disabled for reduced-motion users.           */
/* -------------------------------------------------------------------------- */
export const LiquidBackdrop: React.FC = () => (
  <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
    <div className="aurora-blob w-[46rem] h-[46rem] -top-72 -right-56 bg-indigo-400/35" style={{ animation: 'var(--animate-aurora-1)' }} />
    <div className="aurora-blob w-[40rem] h-[40rem] top-1/3 -left-64 bg-cyan-300/35" style={{ animation: 'var(--animate-aurora-2)' }} />
    <div className="aurora-blob w-[36rem] h-[36rem] -bottom-64 right-1/4 bg-fuchsia-300/30" style={{ animation: 'var(--animate-aurora-3)' }} />
    <div className="aurora-blob w-[28rem] h-[28rem] top-2/3 -right-40 bg-blue-300/30" style={{ animation: 'var(--animate-aurora-2)' }} />
  </div>
);