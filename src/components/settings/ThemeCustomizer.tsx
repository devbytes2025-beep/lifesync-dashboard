import { useState, useEffect } from 'react';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Palette, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const ACCENT_THEMES = [
  { name: 'Purple', hue: 262, sat: 83, light: 58, lightDark: 65 },
  { name: 'Blue', hue: 217, sat: 91, light: 60, lightDark: 65 },
  { name: 'Emerald', hue: 160, sat: 84, light: 39, lightDark: 45 },
  { name: 'Rose', hue: 346, sat: 77, light: 50, lightDark: 55 },
  { name: 'Amber', hue: 38, sat: 92, light: 50, lightDark: 55 },
  { name: 'Teal', hue: 174, sat: 72, light: 40, lightDark: 50 },
  { name: 'Indigo', hue: 239, sat: 84, light: 67, lightDark: 72 },
  { name: 'Coral', hue: 16, sat: 85, light: 55, lightDark: 60 },
] as const;

const STORAGE_KEY = 'lifesync-accent-theme';

export const getStoredTheme = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : ACCENT_THEMES[0];
  } catch {
    return ACCENT_THEMES[0];
  }
};

export const applyAccentTheme = (theme: typeof ACCENT_THEMES[number]) => {
  const root = document.documentElement;
  const hsl = `${theme.hue} ${theme.sat}% ${theme.light}%`;
  const hslDark = `${theme.hue} ${theme.sat}% ${theme.lightDark}%`;

  // Light mode
  root.style.setProperty('--primary', hsl);
  root.style.setProperty('--ring', hsl);
  root.style.setProperty('--sidebar-primary', hsl);
  root.style.setProperty('--sidebar-ring', hsl);
  root.style.setProperty('--gradient-start', hsl);
  root.style.setProperty('--secondary-foreground', hsl);

  // We can't conditionally set dark values via JS easily,
  // so we use a data attribute approach
  localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
};

export const ThemeCustomizer = () => {
  const [selected, setSelected] = useState(getStoredTheme());

  useEffect(() => {
    applyAccentTheme(selected);
  }, []);

  const handleSelect = (theme: typeof ACCENT_THEMES[number]) => {
    setSelected(theme);
    applyAccentTheme(theme);
  };

  return (
    <GlassCard className="p-3 sm:p-4">
      <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
        <Palette className="h-4 w-4 sm:h-5 sm:w-5" />
        Accent Color
      </h3>
      <p className="text-xs text-muted-foreground mb-3">Choose your preferred accent color</p>
      <div className="grid grid-cols-4 gap-2">
        {ACCENT_THEMES.map((theme) => (
          <motion.button
            key={theme.name}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleSelect(theme)}
            className={cn(
              "relative flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-colors",
              selected.name === theme.name
                ? "border-foreground"
                : "border-transparent hover:border-muted-foreground/30"
            )}
          >
            <div
              className="w-8 h-8 rounded-full shadow-md"
              style={{ backgroundColor: `hsl(${theme.hue}, ${theme.sat}%, ${theme.light}%)` }}
            />
            {selected.name === theme.name && (
              <motion.div
                layoutId="theme-check"
                className="absolute top-1 right-1 w-4 h-4 rounded-full bg-foreground flex items-center justify-center"
              >
                <Check className="h-2.5 w-2.5 text-background" />
              </motion.div>
            )}
            <span className="text-[10px] text-muted-foreground">{theme.name}</span>
          </motion.button>
        ))}
      </div>
    </GlassCard>
  );
};
