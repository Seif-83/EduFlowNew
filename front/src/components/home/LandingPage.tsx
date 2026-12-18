import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import {
  GraduationCap,
  Users,
  Award,
  CalendarCheck,
  ArrowLeft,
  Sparkles,
  BookOpen,
  CheckCircle2,
  Cpu,
  UserPlus,
  BellRing,
  BrainCircuit,
  Wallet,
  Bell,
  Bot,
  LogIn,
} from 'lucide-react';
import { EduFlowLogo } from '../common/EduFlowLogo';
import { AuroraBackground, AnimatedCounter, Reveal, SpotlightCard, TiltCard } from '../common/AuroraKit';

interface LandingPageProps {
  onNavigateToLogin: (initialTab?: 'student' | 'teacher' | 'parent' | 'register') => void;
}

/* ------------------------------- content -------------------------------- */

const roles = [
  {
    tab: 'student' as const,
    icon: GraduationCap,
    title: 'بوابة الطالب',
    desc: 'محاضرات تفاعلية، امتحانات ذاتية التصحيح، بطاقات استذكار 3D، ومساعد دراسي بالذكاء الاصطناعي.',
    cta: 'دخول الطالب',
    from: '#3b82f6',
    to: '#6366f1',
  },
  {
    tab: 'parent' as const,
    icon: Users,
    title: 'بوابة ولي الأمر',
    desc: 'ادخل رقم هاتف ابنك لمتابعة نسبة الحضور، تقارير الغياب، درجات الاختبارات، وحالة المصروفات مباشرة.',
    cta: 'متابعة الطالب فوراً',
    from: '#06b6d4',
    to: '#3b82f6',
    badge: 'دخول برقم الطالب',
  },
  {
    tab: 'teacher' as const,
    icon: BookOpen,
    title: 'المعلم والإدارة',
    desc: 'إدارة المجموعات والحصص، رصد غياب الطلاب، إعداد الامتحانات، وحساب العائد المالي للمحاضر.',
    cta: 'لوحة المعلم والمساعد',
    from: '#8b5cf6',
    to: '#d946ef',
  },
];

const features = [
  { icon: CheckCircle2, from: '#34d399', to: '#06b6d4', title: 'دخول سريع لولي الأمر', desc: 'بدون تعقيد كلمة مرور؛ فقط ادخل رقم هاتف الطالب واستعرض تقريره الكامل.' },
  { icon: Cpu, from: '#a78bfa', to: '#6366f1', title: 'أتمتة متكاملة عبر خوادم السحابة', desc: 'إرسال رسائل الغياب والشهادات لأولياء الأمور تلقائياً عبر خطوط الـ Webhook.' },
  { icon: Award, from: '#60a5fa', to: '#22d3ee', title: 'امتحانات تفاعلية', desc: 'تصحيح فوري، شرح الإجابات بالذكاء الاصطناعي، وشهادات إلكترونية للمتفوقين.' },
  { icon: CalendarCheck, from: '#fbbf24', to: '#fb7185', title: 'انضباط الحضور', desc: 'تنبيهات فورية لولي الأمر عند تكرار الغياب مع خطة متابعة للمساعد الأكاديمي.' },
];

const stats = [
  { value: '4', label: 'بوابات متكاملة في منصة واحدة' },
  { value: '7', label: 'مسارات Backend API سحابية تعمل لحظياً' },
  { value: '24/7', label: 'مساعد ذكاء اصطناعي للطالب' },
  { value: '100%', label: 'متابعة لحظية لولي الأمر' },
];

const steps = [
  { icon: UserPlus, title: 'سجّل حسابك', desc: 'طالب أو معلم أو ولي أمر في أقل من دقيقة.' },
  { icon: BrainCircuit, title: 'اتعلّم بذكاء', desc: 'حصص وفيديوهات واختبارات وملخصات مدعومة بالـ AI.' },
  { icon: BellRing, title: 'تابع كل جديد', desc: 'إشعارات فورية بالغياب والدرجات والمصروفات.' },
];

/* ---------------------------- hero 3D scene ----------------------------- */

/** One floating layer: parallax by cursor depth + idle bobbing. */
const Layer: React.FC<{
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  depth: number;
  bob?: number;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ sx, sy, depth, bob = 10, delay = 0, className = '', children }) => {
  const x = useTransform(sx, (v) => v * depth);
  const y = useTransform(sy, (v) => v * depth);
  const reduce = useReducedMotion();
  return (
    <motion.div style={{ x, y }} className={`absolute ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.92 }}
        animate={reduce ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: [0, -bob, 0], scale: 1 }}
        transition={{
          opacity: { duration: 0.7, delay },
          scale: { duration: 0.7, delay },
          y: reduce
            ? { duration: 0.7, delay }
            : { duration: 5 + delay * 3, repeat: Infinity, ease: 'easeInOut', delay: 0.7 + delay },
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};

const HeroScene: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 70, damping: 16 });
  const sy = useSpring(my, { stiffness: 70, damping: 16 });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === 'touch' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative w-full max-w-[540px] h-[430px] sm:h-[500px] mx-auto"
      aria-hidden="true"
    >
      {/* glowing orb behind the cards */}
      <div className="aurora-orb w-72 h-72 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

      {/* Main card — exam result */}
      <Layer sx={sx} sy={sy} depth={26} bob={8} className="top-[14%] right-[6%] sm:right-[10%]">
        <div className="glass-strong rounded-3xl p-5 w-[250px] sm:w-[280px] -rotate-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-black text-white">امتحان العلوم</div>
              <div className="text-[11px] text-slate-300/80 mt-0.5">الوحدة الثالثة · تصحيح فوري</div>
            </div>
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
              <Award className="w-4.5 h-4.5 text-blue-300" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-[84px] h-[84px] shrink-0">
              <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90">
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
                <circle cx="42" cy="42" r="34" fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="8" />
                <motion.circle
                  cx="42"
                  cy="42"
                  r="34"
                  fill="none"
                  stroke="url(#ringGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 0.92 }}
                  transition={{ duration: 1.6, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-xl font-black text-white tabular-nums" dir="ltr">
                92%
              </div>
            </div>
            <div className="text-[11px] leading-relaxed text-slate-200/90">
              <div className="font-bold text-emerald-300 mb-1">ممتاز — 23 من 25</div>
              <div>شهادة التفوق جاهزة للإرسال لولي الأمر.</div>
            </div>
          </div>
        </div>
      </Layer>

      {/* Parent notification */}
      <Layer sx={sx} sy={sy} depth={46} bob={12} delay={0.25} className="top-[2%] left-0 sm:left-[2%]">
        <div className="glass rounded-2xl p-3.5 w-[230px] rotate-3 flex items-start gap-3">
          <div className="relative w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4 text-emerald-300" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
          </div>
          <div className="text-[11px] leading-relaxed">
            <div className="font-bold text-white">تم تسجيل حضور أحمد</div>
            <div className="text-slate-300/80">وصل إلى الحصة الساعة 8:02 ص</div>
          </div>
        </div>
      </Layer>

      {/* AI tutor chat */}
      <Layer sx={sx} sy={sy} depth={60} bob={14} delay={0.5} className="bottom-[2%] left-[2%] sm:left-[6%]">
        <div className="glass-strong rounded-3xl p-4 w-[255px] sm:w-[285px] rotate-1">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-black text-white">المساعد الذكي</span>
            <span className="mr-auto flex items-center gap-1 text-[10px] text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              متصل
            </span>
          </div>
          <div className="space-y-2 text-[11px] leading-relaxed">
            <div className="rounded-2xl rounded-tr-sm bg-white/10 px-3 py-2 text-slate-100 w-[85%]">إزاي أحل المعادلة دي؟</div>
            <div className="rounded-2xl rounded-tl-sm bg-gradient-to-l from-blue-500/40 to-violet-500/40 border border-white/10 px-3 py-2 text-white mr-auto w-[92%]">
              خلينا نبسّطها خطوة بخطوة، ابدأ بنقل الحدود المعلومة لطرف واحد…
            </div>
          </div>
        </div>
      </Layer>

      {/* Small floating chip */}
      <Layer sx={sx} sy={sy} depth={74} bob={9} delay={0.75} className="bottom-[26%] right-0 sm:right-[2%]">
        <div className="glass rounded-full pl-4 pr-2 py-2 flex items-center gap-2 -rotate-3">
          <div className="w-7 h-7 rounded-full bg-amber-400/20 border border-amber-300/30 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <span className="text-[11px] font-bold text-white">سلسلة 7 أيام متواصلة</span>
        </div>
      </Layer>
    </div>
  );
};

/* -------------------------------- page ---------------------------------- */

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigateToLogin }) => {
  return (
    <div className="min-h-screen bg-night-950 text-slate-100 flex flex-col font-sans relative overflow-hidden" dir="rtl">
      <AuroraBackground />

      {/* Top navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-night-950/60 border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[4.25rem] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <EduFlowLogo size="md" theme="dark" showSubtitle={false} />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/[0.06] text-sky-200 border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
              LMS 2.0 الذكي
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => onNavigateToLogin('student')}
              className="btn-glass px-3.5 sm:px-5 py-2 text-xs sm:text-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>تسجيل الدخول</span>
            </button>
            <button
              onClick={() => onNavigateToLogin('register')}
              className="btn-aurora hidden sm:inline-flex px-5 py-2 text-sm"
            >
              <span>ابدأ الآن</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* ============================== HERO ============================== */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-20 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-6 items-center">
          <div className="text-right">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="glass inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold text-sky-100 mb-6"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>المنظومة التعليمية الذكية الأكثر تكاملاً لعام 2026</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08 }}
              className="text-[2.1rem] sm:text-5xl lg:text-[3.6rem] font-black text-white tracking-tight leading-[1.35] sm:leading-[1.3] mb-5"
            >
              تعليم ذكي، متابعة لحظية،
              <br />
              <span className="aurora-text">وتجربة تعليمية استثنائية</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16 }}
              className="text-slate-300 text-sm sm:text-lg max-w-xl mb-9 leading-relaxed"
            >
              منصة <strong className="text-white">EduFlow</strong> تربط الطالب والمعلم والمساعد الإداري وولي الأمر في بيئة
              واحدة مدعومة بالأتمتة الفورية والذكاء الاصطناعي.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3"
            >
              <button onClick={() => onNavigateToLogin('register')} className="btn-aurora px-7 py-3.5 text-sm sm:text-base">
                <UserPlus className="w-4.5 h-4.5" />
                <span>سجّل طالب جديد</span>
              </button>
              <button onClick={() => onNavigateToLogin('parent')} className="btn-glass px-6 py-3.5 text-sm sm:text-base">
                <Users className="w-4.5 h-4.5 text-cyan-300" />
                <span>متابعة ولي الأمر</span>
              </button>
            </motion.div>
          </div>

          <HeroScene />
        </section>

        {/* ============================== ROLES ============================== */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20" aria-labelledby="roles-title">
          <Reveal className="text-center mb-10">
            <h2 id="roles-title" className="text-2xl sm:text-3xl font-black text-white mb-2">
              ادخل من بوابتك
            </h2>
            <p className="text-slate-400 text-sm">كل دور له لوحة مخصصة بكل ما يحتاجه.</p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5" style={{ perspective: 1200 }}>
            {roles.map((role, i) => {
              const Icon = role.icon;
              return (
                <Reveal key={role.tab} delay={i * 0.1}>
                  <TiltCard
                    onClick={() => onNavigateToLogin(role.tab)}
                    ariaLabel={role.cta}
                    className="glass rounded-3xl p-6 h-full cursor-pointer text-right flex flex-col justify-between overflow-hidden transition-colors duration-300 hover:border-white/25"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute -top-16 -left-16 w-44 h-44 rounded-full opacity-25 group-hover:opacity-50 blur-3xl transition-opacity duration-500"
                      style={{ background: `linear-gradient(135deg, ${role.from}, ${role.to})` }}
                    />
                    {role.badge && (
                      <div className="absolute top-4 left-4 px-2.5 py-0.5 rounded-full bg-cyan-400/10 text-cyan-200 border border-cyan-300/20 text-[10px] font-bold">
                        {role.badge}
                      </div>
                    )}
                    <div className="relative" style={{ transform: 'translateZ(30px)' }}>
                      <div
                        className="w-[3.25rem] h-[3.25rem] rounded-2xl flex items-center justify-center mb-5"
                        style={{ background: `linear-gradient(135deg, ${role.from}, ${role.to})`, boxShadow: `0 10px 24px -8px ${role.from}` }}
                      >
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="text-xl font-black text-white mb-2">{role.title}</h3>
                      <p className="text-[13px] text-slate-300/80 leading-relaxed">{role.desc}</p>
                    </div>
                    <div className="relative mt-6 flex items-center gap-1.5 text-sm font-bold text-sky-200 group-hover:text-white group-hover:-translate-x-1 transition-all">
                      <span>{role.cta}</span>
                      <ArrowLeft className="w-4 h-4" />
                    </div>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ============================== STATS ============================== */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
          <Reveal>
            <div className="glass rounded-3xl grid grid-cols-2 md:grid-cols-4 divide-white/10 md:divide-x md:divide-x-reverse">
              {stats.map((s, i) => (
                <div
                  key={s.label}
                  className={`p-6 text-center ${i < 2 ? 'border-b border-white/10 md:border-b-0' : ''}`}
                >
                  <AnimatedCounter value={s.value} className="block text-4xl sm:text-5xl font-black aurora-text mb-2" />
                  <div className="text-[11px] sm:text-xs text-slate-300/80 font-semibold leading-relaxed">{s.label}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ============================ HOW IT WORKS ============================ */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-24" aria-labelledby="steps-title">
          <Reveal className="text-center mb-12">
            <h2 id="steps-title" className="text-2xl sm:text-3xl font-black text-white">
              تبدأ في ثلاث خطوات
            </h2>
          </Reveal>

          <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-6">
            {/* connecting line draws itself on scroll */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'right' }}
              className="hidden sm:block absolute top-[2.35rem] right-[16.6%] left-[16.6%] h-px bg-gradient-to-l from-blue-400/70 via-violet-400/70 to-cyan-400/70"
            />
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.title} delay={i * 0.12} className="relative text-center">
                  <div className="relative mx-auto w-[4.7rem] h-[4.7rem] rounded-full glass-strong flex items-center justify-center mb-5">
                    <Icon className="w-7 h-7 text-sky-200" />
                    <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 text-white text-xs font-black flex items-center justify-center ring-4 ring-night-950">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-white mb-1.5">{step.title}</h3>
                  <p className="text-[13px] text-slate-300/80 leading-relaxed max-w-[16rem] mx-auto">{step.desc}</p>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ============================== FEATURES ============================== */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-24" aria-labelledby="features-title">
          <Reveal className="text-center mb-10">
            <h2 id="features-title" className="text-2xl sm:text-3xl font-black text-white">
              لماذا تختار منظومة EduFlow؟
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <Reveal key={f.title} delay={i * 0.08}>
                  <SpotlightCard className="glass rounded-3xl p-5 h-full text-right transition-colors duration-300 hover:border-white/25">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                      style={{ background: `linear-gradient(135deg, ${f.from}33, ${f.to}33)`, border: `1px solid ${f.from}55` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: f.from }} />
                    </div>
                    <h3 className="text-sm font-black text-white mb-1.5">{f.title}</h3>
                    <p className="text-xs text-slate-300/75 leading-relaxed">{f.desc}</p>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ================================ CTA ================================ */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
          <Reveal>
            <div className="p-px rounded-[2rem] bg-gradient-to-br from-blue-400/60 via-violet-400/40 to-cyan-300/60">
              <div className="relative overflow-hidden rounded-[calc(2rem-1px)] bg-night-900/90 backdrop-blur-xl px-6 py-12 sm:py-14 text-center">
                <div aria-hidden="true" className="aurora-orb w-64 h-64 -top-32 right-1/4 opacity-30" />
                <h2 className="relative text-2xl sm:text-3xl font-black text-white mb-3">جاهز تبدأ رحلتك مع EduFlow؟</h2>
                <p className="relative text-slate-300 text-sm mb-8">انضم الآن واستمتع بتجربة تعليمية ذكية ومتابعة لحظية.</p>
                <div className="relative flex flex-wrap items-center justify-center gap-3">
                  <button onClick={() => onNavigateToLogin('register')} className="btn-aurora px-7 py-3.5 text-sm sm:text-base">
                    <UserPlus className="w-4.5 h-4.5" />
                    <span>تسجيل طالب جديد في المنصة</span>
                  </button>
                  <button onClick={() => onNavigateToLogin('student')} className="btn-glass px-6 py-3.5 text-sm sm:text-base">
                    <Wallet className="w-4.5 h-4.5 text-amber-300" />
                    <span>استعرض حسابك الحالي</span>
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.07] bg-night-950/70 backdrop-blur py-6 text-center text-xs text-slate-400 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 EduFlow LMS — جميع الحقوق محفوظة لمدارس اللغات والتعليم الذكي.</p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>مدعوم بـ Backend API Engine</span>
            <span aria-hidden="true">•</span>
            <span>بوابة الطالب والمعلم وولي الأمر</span>
          </div>
        </div>
      </footer>
    </div>
  );
};