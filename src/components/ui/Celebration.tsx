import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useAudio } from '@/hooks/useAudio';

interface SparkleProps {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  delay: number;
}

interface FireworkProps {
  id: number;
  x: number;
  y: number;
  color: string;
}

const Sparkle = ({ x, y, color, size, delay }: SparkleProps) => (
  <motion.div
    className="absolute pointer-events-none"
    initial={{ x, y, scale: 0, opacity: 1 }}
    animate={{
      scale: [0, 1.5, 0],
      opacity: [1, 1, 0],
      rotate: [0, 180],
    }}
    transition={{
      duration: 0.8,
      delay,
      ease: "easeOut",
    }}
    style={{ left: x, top: y }}
  >
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
    </svg>
  </motion.div>
);

const FireworkParticle = ({ angle, color, delay }: { angle: number; color: string; delay: number }) => {
  const distance = 80 + Math.random() * 60;
  const x = Math.cos(angle) * distance;
  const y = Math.sin(angle) * distance;
  
  return (
    <motion.div
      className="absolute w-2 h-2 rounded-full pointer-events-none"
      initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
      animate={{
        x: [0, x * 0.5, x],
        y: [0, y * 0.5, y + 30],
        scale: [1, 1.2, 0],
        opacity: [1, 1, 0],
      }}
      transition={{
        duration: 0.8,
        delay,
        ease: "easeOut",
      }}
      style={{ backgroundColor: color }}
    />
  );
};

const Firework = ({ x, y, color }: FireworkProps) => {
  const particleCount = 12;
  const angles = Array.from({ length: particleCount }, (_, i) => (i / particleCount) * Math.PI * 2);
  
  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{ left: x, top: y }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.1 }}
    >
      {angles.map((angle, i) => (
        <FireworkParticle key={i} angle={angle} color={color} delay={i * 0.02} />
      ))}
    </motion.div>
  );
};

interface CelebrationProps {
  show: boolean;
  onComplete?: () => void;
  type?: 'sparkle' | 'firework' | 'both';
  duration?: number;
}

export const Celebration = ({ show, onComplete, type = 'both', duration = 2000 }: CelebrationProps) => {
  const [sparkles, setSparkles] = useState<SparkleProps[]>([]);
  const [fireworks, setFireworks] = useState<FireworkProps[]>([]);
  const { playCelebration } = useAudio();

  useEffect(() => {
    if (show) {
      playCelebration();
      
      // Generate sparkles
      if (type === 'sparkle' || type === 'both') {
        const newSparkles: SparkleProps[] = [];
        for (let i = 0; i < 20; i++) {
          newSparkles.push({
            id: i,
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight * 0.6,
            color: ['#FFD700', '#FF69B4', '#00BFFF', '#FF4500', '#32CD32'][Math.floor(Math.random() * 5)] ?? '#FFD700',
            size: 12 + Math.random() * 16,
            delay: Math.random() * 0.5,
          });
        }
        setSparkles(newSparkles);
      }
      
      // Generate fireworks
      if (type === 'firework' || type === 'both') {
        const newFireworks: FireworkProps[] = [];
        for (let i = 0; i < 5; i++) {
          newFireworks.push({
            id: i,
            x: window.innerWidth * (0.2 + Math.random() * 0.6),
            y: window.innerHeight * (0.2 + Math.random() * 0.3),
            color: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#F687B3'][i] ?? '#FFD700',
          });
        }
        setFireworks(newFireworks);
      }
      
      const timeout = setTimeout(() => {
        setSparkles([]);
        setFireworks([]);
        onComplete?.();
      }, duration);
      
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [show, type, duration, onComplete, playCelebration]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 pointer-events-none z-[9999]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {sparkles.map(sparkle => (
            <Sparkle key={sparkle.id} {...sparkle} />
          ))}
          {fireworks.map(firework => (
            <Firework key={firework.id} {...firework} />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Mini celebration for smaller achievements
export const MiniCelebration = ({ show, x, y, onComplete }: { show: boolean; x?: number; y?: number; onComplete?: () => void }) => {
  const [sparkles, setSparkles] = useState<SparkleProps[]>([]);
  const { playSuccess } = useAudio();

  useEffect(() => {
    if (show) {
      playSuccess();
      
      const centerX = x ?? window.innerWidth / 2;
      const centerY = y ?? window.innerHeight / 2;
      
      const newSparkles: SparkleProps[] = [];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const distance = 30 + Math.random() * 30;
        newSparkles.push({
          id: i,
          x: centerX + Math.cos(angle) * distance,
          y: centerY + Math.sin(angle) * distance,
          color: ['#FFD700', '#FF69B4', '#00BFFF', '#32CD32'][i % 4] ?? '#FFD700',
          size: 10 + Math.random() * 8,
          delay: i * 0.05,
        });
      }
      setSparkles(newSparkles);
      
      const timeout = setTimeout(() => {
        setSparkles([]);
        onComplete?.();
      }, 1000);
      
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [show, x, y, onComplete, playSuccess]);

  return (
    <AnimatePresence>
      {sparkles.length > 0 && (
        <motion.div
          className="fixed inset-0 pointer-events-none z-[9999]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {sparkles.map(sparkle => (
            <Sparkle key={sparkle.id} {...sparkle} />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
