import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Zap, Layers, Trophy, Sparkles } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { tierForLevel } from '@/lib/gamification';

export interface CelebrationPayload {
  title?: string | undefined;
  subtitle?: string | undefined;
  amount: number;
  base_xp?: number | undefined;
  streak_bonus?: number | undefined;
  combo_bonus?: number | undefined;
  streak_count?: number | undefined;
  combo_count?: number | undefined;
  leveled_up?: boolean | undefined;
  new_level?: number | undefined;
}

const CONFETTI_COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--accent))',
  '#FFD166',
  '#06D6A0',
  '#EF476F',
  '#118AB2',
];

const Confetti = ({ count = 70 }: { count?: number }) => {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: Math.random() * 0.6,
        duration: 1.8 + Math.random() * 1.4,
        size: 6 + Math.random() * 8,
        rotate: Math.random() * 720 - 360,
        drift: Math.random() * 160 - 80,
        round: Math.random() > 0.6,
      })),
    [count]
  );

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {pieces.map(p => (
        <motion.span
          key={p.id}
          className={p.round ? 'absolute rounded-full' : 'absolute rounded-xs'}
          style={{
            left: `${p.left}%`,
            top: '-6%',
            width: p.size,
            height: p.round ? p.size : p.size * 1.8,
            backgroundColor: p.color,
          }}
          initial={{ y: 0, x: 0, opacity: 1, rotate: 0 }}
          animate={{ y: '110vh', x: p.drift, rotate: p.rotate, opacity: [1, 1, 0.85, 0] }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
};

const CountUp = ({ to, duration = 900 }: { to: number; duration?: number }) => {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(to * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, duration]);

  return <>{value}</>;
};

interface Props {
  payload: CelebrationPayload | null;
  onClose: () => void;
  duration?: number | undefined;
}

export const CinematicCelebration = ({ payload, onClose, duration = 4200 }: Props) => {
  const { playCelebration } = useAudio();
  const open = !!payload;

  useEffect(() => {
    if (!open) return;
    playCelebration();
    const t = setTimeout(onClose, duration);
    return () => clearTimeout(t);
  }, [open, duration, onClose, playCelebration]);

  const tier = payload?.new_level ? tierForLevel(payload.new_level) : null;

  const chips = payload
    ? [
        { icon: Zap, label: `Base +${payload.base_xp ?? payload.amount}`, show: true },
        { icon: Flame, label: `Streak +${payload.streak_bonus}`, show: !!payload.streak_bonus },
        { icon: Layers, label: `Combo +${payload.combo_bonus}`, show: !!payload.combo_bonus },
      ].filter(c => c.show)
    : [];

  return (
    <AnimatePresence>
      {open && payload && (
        <motion.div
          className="fixed inset-0 z-[9998] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-live="polite"
        >
          {/* Cinematic backdrop */}
          <div className="absolute inset-0 bg-background/75 backdrop-blur-xl" />
          <motion.div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, hsl(var(--primary)/0.35), transparent 60%)',
            }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.6, 1.15, 1], opacity: [0, 1, 0.7] }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
          />

          {/* Light rays */}
          <motion.div
            className="absolute inset-0 opacity-40"
            style={{
              background:
                'conic-gradient(from 0deg at 50% 45%, transparent 0deg, hsl(var(--primary)/0.25) 12deg, transparent 24deg, transparent 60deg, hsl(var(--accent)/0.25) 72deg, transparent 84deg)',
            }}
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          />

          <Confetti />

          {/* Shockwave rings */}
          {[0, 0.25, 0.5].map(delay => (
            <motion.div
              key={delay}
              className="absolute rounded-full border-2 border-primary/40"
              style={{ width: 220, height: 220 }}
              initial={{ scale: 0.2, opacity: 0.8 }}
              animate={{ scale: 4.5, opacity: 0 }}
              transition={{ duration: 1.8, delay, ease: 'easeOut' }}
            />
          ))}

          <motion.div
            className="relative z-10 w-full max-w-sm glass-card rounded-3xl border border-primary/30 p-6 text-center shadow-2xl"
            initial={{ scale: 0.7, y: 40, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
            onClick={e => e.stopPropagation()}
          >
            <motion.div
              className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15"
              animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            >
              {payload.leveled_up ? (
                <Trophy className="h-8 w-8 text-primary" />
              ) : (
                <Sparkles className="h-8 w-8 text-primary" />
              )}
            </motion.div>

            <h3 className="text-xl font-bold">
              {payload.leveled_up ? 'Level Up!' : payload.title || 'Task Complete!'}
            </h3>
            {payload.leveled_up ? (
              <p className="mt-1 text-sm text-muted-foreground">
                You reached <span className="font-semibold text-primary">Level {payload.new_level}</span>
                {tier && <> · {tier.icon} {tier.name}</>}
              </p>
            ) : (
              payload.subtitle && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{payload.subtitle}</p>
              )
            )}

            <motion.div
              className="my-5 flex items-baseline justify-center gap-1"
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.15 }}
            >
              <span className="text-5xl font-extrabold text-primary drop-shadow">
                +<CountUp to={payload.amount} />
              </span>
              <span className="text-lg font-semibold text-muted-foreground">XP</span>
            </motion.div>

            {chips.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {chips.map((c, i) => (
                  <motion.span
                    key={c.label}
                    className="flex items-center gap-1 rounded-full bg-muted/60 px-3 py-1 text-xs font-medium"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                  >
                    <c.icon className="h-3.5 w-3.5 text-primary" />
                    {c.label}
                  </motion.span>
                ))}
              </div>
            )}

            {!!payload.streak_count && payload.streak_count > 1 && (
              <motion.div
                className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-orange-500"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <motion.span
                  animate={{ scale: [1, 1.25, 1], rotate: [0, 6, -6, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                >
                  <Flame className="h-5 w-5" />
                </motion.span>
                {payload.streak_count} day streak on fire
              </motion.div>
            )}

            <p className="mt-5 text-xs text-muted-foreground">Tap anywhere to continue</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
