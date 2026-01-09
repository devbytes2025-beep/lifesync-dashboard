import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, BookOpen, Calendar, Trash2, Search, Eye } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';

type DiaryEntryRow = Database['public']['Tables']['diary_entries']['Row'];

const diaryEmojis = ['📝', '💭', '🌟', '💪', '🎯', '❤️', '🌈', '🔥', '✨', '🙏'];

export const DiaryPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntryRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    subject: '',
    content: '',
    emoji: '📝',
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['diary_entries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('diary_entries')
        .select('*')
        .order('entry_date', { ascending: false });
      if (error) throw error;
      return data as DiaryEntryRow[];
    },
    enabled: !!user,
  });

  const addEntry = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('diary_entries').insert({
        user_id: user!.id,
        subject: formData.subject,
        content: formData.content,
        emoji: formData.emoji,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary_entries'] });
      setIsAddOpen(false);
      setFormData({ subject: '', content: '', emoji: '📝' });
      toast.success('Entry added to your diary!');
    },
    onError: () => toast.error('Failed to add entry'),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('diary_entries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary_entries'] });
      toast.success('Entry deleted');
    },
    onError: () => toast.error('Failed to delete entry'),
  });

  const filteredEntries = entries.filter(entry =>
    entry.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedEntries = filteredEntries.reduce((acc, entry) => {
    const month = format(new Date(entry.entry_date), 'MMMM yyyy');
    if (!acc[month]) acc[month] = [];
    acc[month].push(entry);
    return acc;
  }, {} as Record<string, DiaryEntryRow[]>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Diary</h1>
          <p className="text-muted-foreground">Your personal journal</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> New Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20 max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Diary Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>How are you feeling?</Label>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {diaryEmojis.map(emoji => (
                    <button
                      key={emoji}
                      onClick={() => setFormData({ ...formData, emoji })}
                      className={`text-2xl p-2 rounded-lg transition-all ${
                        formData.emoji === emoji ? 'bg-primary/20 scale-110' : 'hover:bg-muted'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Subject</Label>
                <Input
                  value={formData.subject}
                  onChange={e => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="What's on your mind?"
                />
              </div>
              <div>
                <Label>Your thoughts...</Label>
                <Textarea
                  value={formData.content}
                  onChange={e => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write freely..."
                  className="min-h-[200px]"
                />
              </div>
              <Button 
                onClick={() => addEntry.mutate()} 
                disabled={!formData.subject || !formData.content} 
                className="w-full"
              >
                Save Entry
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{entries.length}</p>
            <p className="text-sm text-muted-foreground">Total Entries</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-accent/10">
            <Calendar className="h-6 w-6 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-bold">
              {entries.length > 0 ? format(new Date(entries[0].entry_date), 'MMM d') : '-'}
            </p>
            <p className="text-sm text-muted-foreground">Last Entry</p>
          </div>
        </GlassCard>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search your diary..."
          className="pl-10"
        />
      </div>

      {/* Entries */}
      {isLoading ? (
        <div className="text-center py-12">Loading entries...</div>
      ) : filteredEntries.length === 0 ? (
        <GlassCard className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No entries yet. Start writing!</p>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedEntries).map(([month, monthEntries]) => (
            <div key={month}>
              <h3 className="text-lg font-semibold mb-3 text-muted-foreground">{month}</h3>
              <div className="space-y-3">
                <AnimatePresence>
                  {monthEntries.map(entry => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                    >
                      <GlassCard 
                        className="cursor-pointer hover:scale-[1.01] transition-transform"
                        onClick={() => {
                          setSelectedEntry(entry);
                          setIsViewOpen(true);
                        }}
                      >
                        <div className="flex items-start gap-4">
                          <span className="text-3xl">{entry.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold truncate">{entry.subject}</h4>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(entry.entry_date), 'MMM d, yyyy')}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">{entry.content}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setSelectedEntry(entry); setIsViewOpen(true); }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive" onClick={(e) => { e.stopPropagation(); deleteEntry.mutate(entry.id); }}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </GlassCard>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Entry Modal */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="glass-card border-white/20 max-w-2xl">
          {selectedEntry && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{selectedEntry.emoji}</span>
                  <div>
                    <DialogTitle>{selectedEntry.subject}</DialogTitle>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(selectedEntry.entry_date), 'EEEE, MMMM d, yyyy')}
                    </p>
                  </div>
                </div>
              </DialogHeader>
              <div className="mt-4 prose dark:prose-invert max-w-none">
                <p className="whitespace-pre-wrap">{selectedEntry.content}</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DiaryPage;
