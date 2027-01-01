import { motion } from 'framer-motion';
import { Link } from '@/lib/router-compat';
import { CheckCircle, Target, TrendingUp, Shield, Sparkles } from 'lucide-react';
import { AnimatedButton } from '@/components/ui/AnimatedButton';
import { GlassCard } from '@/components/ui/GlassCard';

const features = [
  { icon: CheckCircle, title: 'Task Management', description: 'Track habits, goals, and daily tasks with streaks' },
  { icon: Target, title: 'Challenges', description: 'Set 3-30 day challenges to build discipline' },
  { icon: TrendingUp, title: 'Analytics', description: 'Visualize your progress with beautiful charts' },
  { icon: Shield, title: 'Secure & Private', description: 'End-to-end encryption for your personal data' },
];

export const LandingPage = () => {
  return (
    <div className="min-h-screen gradient-bg-animated overflow-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="container mx-auto flex items-center justify-between">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <span className="text-3xl">✨</span>
            <span className="text-2xl font-bold text-white">Lifesync</span>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <Link to="/auth">
              <AnimatedButton className="bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/30">
                Get Started
              </AnimatedButton>
            </Link>
          </motion.div>
        </div>
      </nav>

      <main>
      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="container mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8">
              <Sparkles className="h-4 w-4 text-yellow-300" />
              <span className="text-white/90 text-sm">Your life, perfectly organized</span>
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight"
          >
            Master Your Life<br />
            <span className="text-white/80">One Day at a Time</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-xl text-white/80 mb-10 max-w-2xl mx-auto"
          >
            Track tasks, expenses, moods, and challenges. Build streaks, journal your journey, 
            and unlock your full potential with Lifesync.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link to="/auth">
              <AnimatedButton size="lg" className="bg-white text-primary hover:bg-white/90 shadow-xl">
                Start Your Journey
              </AnimatedButton>
            </Link>
            <Link to="/auth?mode=login">
              <AnimatedButton size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                Sign In
              </AnimatedButton>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
              >
                <GlassCard className="bg-white/10 border-white/20 text-white h-full">
                  <feature.icon className="h-10 w-10 mb-4 text-white/90" />
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-white/90 text-sm">{feature.description}</p>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-white/10">
        <div className="container mx-auto text-center text-white/80 text-sm">
          © 2025 Lifesync. Built with ❤️ for dreamers and achievers.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
