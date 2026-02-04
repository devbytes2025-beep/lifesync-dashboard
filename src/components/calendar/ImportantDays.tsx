import { useMemo } from 'react';
import { format, getMonth } from 'date-fns';
import { Calendar, Heart, Gift, Star, Sparkles, Sun, Moon, PartyPopper, Flower2, Leaf, Cake, Flag, Music, Users, BookOpen, Baby, Globe, TreePine, Flame } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';

interface ImportantDay {
  name: string;
  date: { month: number; day: number };
  icon: React.ReactNode;
  color: string;
}

const IMPORTANT_DAYS: ImportantDay[] = [
  // January
  { name: "New Year's Day", date: { month: 0, day: 1 }, icon: <PartyPopper className="h-4 w-4" />, color: 'text-yellow-500' },
  { name: "Martin Luther King Jr. Day", date: { month: 0, day: 20 }, icon: <Star className="h-4 w-4" />, color: 'text-blue-500' },
  { name: "Republic Day (India)", date: { month: 0, day: 26 }, icon: <Flag className="h-4 w-4" />, color: 'text-orange-500' },
  
  // February
  { name: "Groundhog Day", date: { month: 1, day: 2 }, icon: <Sun className="h-4 w-4" />, color: 'text-amber-500' },
  { name: "Valentine's Day", date: { month: 1, day: 14 }, icon: <Heart className="h-4 w-4" />, color: 'text-pink-500' },
  { name: "President's Day", date: { month: 1, day: 17 }, icon: <Flag className="h-4 w-4" />, color: 'text-blue-500' },
  
  // March
  { name: "Women's Day", date: { month: 2, day: 8 }, icon: <Flower2 className="h-4 w-4" />, color: 'text-purple-500' },
  { name: "St. Patrick's Day", date: { month: 2, day: 17 }, icon: <Leaf className="h-4 w-4" />, color: 'text-green-500' },
  { name: "World Water Day", date: { month: 2, day: 22 }, icon: <Globe className="h-4 w-4" />, color: 'text-blue-400' },
  { name: "Holi Festival", date: { month: 2, day: 25 }, icon: <Sparkles className="h-4 w-4" />, color: 'text-pink-500' },
  
  // April
  { name: "April Fools' Day", date: { month: 3, day: 1 }, icon: <Sparkles className="h-4 w-4" />, color: 'text-orange-500' },
  { name: "World Health Day", date: { month: 3, day: 7 }, icon: <Heart className="h-4 w-4" />, color: 'text-red-500' },
  { name: "Earth Day", date: { month: 3, day: 22 }, icon: <Globe className="h-4 w-4" />, color: 'text-green-500' },
  { name: "World Book Day", date: { month: 3, day: 23 }, icon: <BookOpen className="h-4 w-4" />, color: 'text-amber-600' },
  
  // May
  { name: "Labour Day", date: { month: 4, day: 1 }, icon: <Users className="h-4 w-4" />, color: 'text-blue-500' },
  { name: "Cinco de Mayo", date: { month: 4, day: 5 }, icon: <PartyPopper className="h-4 w-4" />, color: 'text-green-500' },
  { name: "Mother's Day", date: { month: 4, day: 11 }, icon: <Heart className="h-4 w-4" />, color: 'text-pink-500' },
  { name: "World Music Day", date: { month: 4, day: 21 }, icon: <Music className="h-4 w-4" />, color: 'text-purple-500' },
  
  // June
  { name: "World Environment Day", date: { month: 5, day: 5 }, icon: <TreePine className="h-4 w-4" />, color: 'text-green-600' },
  { name: "Father's Day", date: { month: 5, day: 15 }, icon: <Star className="h-4 w-4" />, color: 'text-blue-500' },
  { name: "International Yoga Day", date: { month: 5, day: 21 }, icon: <Sun className="h-4 w-4" />, color: 'text-orange-400' },
  { name: "Summer Solstice", date: { month: 5, day: 21 }, icon: <Sun className="h-4 w-4" />, color: 'text-yellow-500' },
  
  // July
  { name: "Independence Day (USA)", date: { month: 6, day: 4 }, icon: <Flag className="h-4 w-4" />, color: 'text-red-500' },
  { name: "World Chocolate Day", date: { month: 6, day: 7 }, icon: <Cake className="h-4 w-4" />, color: 'text-amber-700' },
  { name: "World Emoji Day", date: { month: 6, day: 17 }, icon: <Sparkles className="h-4 w-4" />, color: 'text-yellow-500' },
  { name: "Nelson Mandela Day", date: { month: 6, day: 18 }, icon: <Star className="h-4 w-4" />, color: 'text-green-500' },
  
  // August
  { name: "Friendship Day", date: { month: 7, day: 4 }, icon: <Heart className="h-4 w-4" />, color: 'text-orange-500' },
  { name: "Independence Day (India)", date: { month: 7, day: 15 }, icon: <Flag className="h-4 w-4" />, color: 'text-orange-600' },
  { name: "World Photography Day", date: { month: 7, day: 19 }, icon: <Sun className="h-4 w-4" />, color: 'text-purple-500' },
  { name: "Women's Equality Day", date: { month: 7, day: 26 }, icon: <Flower2 className="h-4 w-4" />, color: 'text-purple-500' },
  
  // September
  { name: "Labour Day (US)", date: { month: 8, day: 2 }, icon: <Users className="h-4 w-4" />, color: 'text-blue-500' },
  { name: "World Literacy Day", date: { month: 8, day: 8 }, icon: <BookOpen className="h-4 w-4" />, color: 'text-blue-600' },
  { name: "Grandparents Day", date: { month: 8, day: 8 }, icon: <Heart className="h-4 w-4" />, color: 'text-pink-500' },
  { name: "International Day of Peace", date: { month: 8, day: 21 }, icon: <Globe className="h-4 w-4" />, color: 'text-blue-400' },
  
  // October
  { name: "World Smile Day", date: { month: 9, day: 4 }, icon: <Sparkles className="h-4 w-4" />, color: 'text-yellow-500' },
  { name: "World Mental Health Day", date: { month: 9, day: 10 }, icon: <Heart className="h-4 w-4" />, color: 'text-green-500' },
  { name: "World Food Day", date: { month: 9, day: 16 }, icon: <Cake className="h-4 w-4" />, color: 'text-orange-500' },
  { name: "Diwali Festival", date: { month: 9, day: 27 }, icon: <Flame className="h-4 w-4" />, color: 'text-orange-500' },
  { name: "Halloween", date: { month: 9, day: 31 }, icon: <Moon className="h-4 w-4" />, color: 'text-orange-500' },
  
  // November
  { name: "Day of the Dead", date: { month: 10, day: 1 }, icon: <Flower2 className="h-4 w-4" />, color: 'text-purple-500' },
  { name: "World Kindness Day", date: { month: 10, day: 13 }, icon: <Heart className="h-4 w-4" />, color: 'text-pink-500' },
  { name: "Children's Day (India)", date: { month: 10, day: 14 }, icon: <Baby className="h-4 w-4" />, color: 'text-blue-500' },
  { name: "Thanksgiving", date: { month: 10, day: 28 }, icon: <Gift className="h-4 w-4" />, color: 'text-amber-500' },
  
  // December
  { name: "World AIDS Day", date: { month: 11, day: 1 }, icon: <Heart className="h-4 w-4" />, color: 'text-red-500' },
  { name: "Human Rights Day", date: { month: 11, day: 10 }, icon: <Users className="h-4 w-4" />, color: 'text-blue-500' },
  { name: "Winter Solstice", date: { month: 11, day: 21 }, icon: <Moon className="h-4 w-4" />, color: 'text-blue-400' },
  { name: "Christmas Eve", date: { month: 11, day: 24 }, icon: <Star className="h-4 w-4" />, color: 'text-red-500' },
  { name: "Christmas Day", date: { month: 11, day: 25 }, icon: <Gift className="h-4 w-4" />, color: 'text-red-500' },
  { name: "New Year's Eve", date: { month: 11, day: 31 }, icon: <PartyPopper className="h-4 w-4" />, color: 'text-yellow-500' },
];

interface ImportantDaysProps {
  currentMonth: Date;
}

export const ImportantDays = ({ currentMonth }: ImportantDaysProps) => {
  const monthIndex = getMonth(currentMonth);
  
  const daysThisMonth = useMemo(() => {
    return IMPORTANT_DAYS.filter(day => day.date.month === monthIndex);
  }, [monthIndex]);

  if (daysThisMonth.length === 0) {
    return null;
  }

  return (
    <GlassCard className="p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-3">
        <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
        <h3 className="font-semibold text-sm sm:text-base">Special Days This Month</h3>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {daysThisMonth.map((day, idx) => (
          <div 
            key={idx}
            className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
          >
            <div className={`p-2 rounded-lg bg-background ${day.color}`}>
              {day.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{day.name}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(currentMonth.getFullYear(), day.date.month, day.date.day), 'MMMM d')}
              </p>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
};
