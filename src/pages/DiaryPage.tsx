import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { SignedImage } from '@/components/ui/SignedImage';
import { toast } from 'sonner';
import { Plus, BookOpen, Calendar, Trash2, Search, Eye, Edit, Image, X, Filter } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
import { DateRangeFilter } from '@/components/filters/DateRangeFilter';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';
import { DiaryEmojiPicker } from '@/components/diary/DiaryEmojiPicker';
import { DiaryFontPicker, getFontFamily } from '@/components/diary/DiaryFontPicker';
import { GrammarChecker } from '@/components/diary/GrammarChecker';

type DiaryEntryRow = Database['public']['Tables']['diary_entries']['Row'];
type DiaryImageRow = Database['public']['Tables']['diary_images']['Row'];

export const DiaryPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntryRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStartDate, setFilterStartDate] = useState<Date | undefined>(undefined);
  const [filterEndDate, setFilterEndDate] = useState<Date | undefined>(undefined);
  const [showFilters, setShowFilters] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    content: '',
    emoji: '😊',
  });
  const [editFormData, setEditFormData] = useState({
    subject: '',
    content: '',
    emoji: '😊',
  });
  const [selectedFont, setSelectedFont] = useState('default');
  const [editFont, setEditFont] = useState('default');
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [editImages, setEditImages] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  const [deleteImageId, setDeleteImageId] = useState<string | null>(null);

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

  const { data: entryImages = [] } = useQuery({
    queryKey: ['diary_images', selectedEntry?.id],
    queryFn: async () => {
      if (!selectedEntry) return [];
      const { data, error } = await supabase
        .from('diary_images')
        .select('*')
        .eq('entry_id', selectedEntry.id);
      if (error) throw error;
      return data as DiaryImageRow[];
    },
    enabled: !!selectedEntry,
  });

  const uploadImage = async (file: File, entryId: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${user!.id}/${entryId}/${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('user-uploads')
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data, error: signedUrlError } = await supabase.storage
      .from('user-uploads')
      .createSignedUrl(fileName, 60 * 60 * 24 * 365);
    
    if (signedUrlError) throw signedUrlError;
    return data.signedUrl;
  };

  const addEntry = useMutation({
    mutationFn: async () => {
      setIsUploading(true);
      
      const { data: entry, error } = await supabase
        .from('diary_entries')
        .insert({
          user_id: user!.id,
          subject: formData.subject,
          content: formData.content,
          emoji: formData.emoji,
        })
        .select()
        .single();
        
      if (error) throw error;

      if (selectedImages.length > 0) {
        for (const file of selectedImages) {
          const imageUrl = await uploadImage(file, entry.id);
          await supabase.from('diary_images').insert({
            entry_id: entry.id,
            image_url: imageUrl,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary_entries'] });
      setIsAddOpen(false);
      setFormData({ subject: '', content: '', emoji: '😊' });
      setSelectedImages([]);
      setSelectedFont('default');
      toast.success('Entry added to your diary!');
    },
    onError: () => toast.error('Failed to add entry'),
    onSettled: () => setIsUploading(false),
  });

  const updateEntry = useMutation({
    mutationFn: async () => {
      if (!selectedEntry) return;
      setIsUploading(true);
      
      const { error } = await supabase
        .from('diary_entries')
        .update({
          subject: editFormData.subject,
          content: editFormData.content,
          emoji: editFormData.emoji,
        })
        .eq('id', selectedEntry.id);
        
      if (error) throw error;

      if (editImages.length > 0) {
        for (const file of editImages) {
          const imageUrl = await uploadImage(file, selectedEntry.id);
          await supabase.from('diary_images').insert({
            entry_id: selectedEntry.id,
            image_url: imageUrl,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary_entries'] });
      queryClient.invalidateQueries({ queryKey: ['diary_images'] });
      setIsEditOpen(false);
      setEditImages([]);
      toast.success('Entry updated!');
    },
    onError: () => toast.error('Failed to update entry'),
    onSettled: () => setIsUploading(false),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('diary_entries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary_entries'] });
      setIsViewOpen(false);
      toast.success('Entry deleted');
    },
    onError: () => toast.error('Failed to delete entry'),
  });

  const deleteImage = useMutation({
    mutationFn: async (imageId: string) => {
      const { error } = await supabase.from('diary_images').delete().eq('id', imageId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diary_images'] });
      toast.success('Image removed');
    },
    onError: () => toast.error('Failed to remove image'),
  });

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const files = Array.from(e.target.files || []);
    if (isEdit) {
      setEditImages(prev => [...prev, ...files]);
    } else {
      setSelectedImages(prev => [...prev, ...files]);
    }
  };

  const removeSelectedImage = (index: number, isEdit = false) => {
    if (isEdit) {
      setEditImages(prev => prev.filter((_, i) => i !== index));
    } else {
      setSelectedImages(prev => prev.filter((_, i) => i !== index));
    }
  };

  const openEditDialog = (entry: DiaryEntryRow) => {
    setSelectedEntry(entry);
    setEditFormData({
      subject: entry.subject,
      content: entry.content,
      emoji: entry.emoji || '😊',
    });
    setEditImages([]);
    setEditFont('default');
    setIsViewOpen(false);
    setIsEditOpen(true);
  };

  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStartDate || filterEndDate) {
      const entryDate = new Date(entry.entry_date);
      if (filterStartDate && filterEndDate) {
        return matchesSearch && isWithinInterval(entryDate, {
          start: startOfDay(filterStartDate),
          end: endOfDay(filterEndDate)
        });
      } else if (filterStartDate) {
        return matchesSearch && entryDate >= startOfDay(filterStartDate);
      } else if (filterEndDate) {
        return matchesSearch && entryDate <= endOfDay(filterEndDate);
      }
    }
    
    return matchesSearch;
  });

  const groupedEntries = filteredEntries.reduce((acc, entry) => {
    const month = format(new Date(entry.entry_date), 'MMMM yyyy');
    if (!acc[month]) acc[month] = [];
    acc[month].push(entry);
    return acc;
  }, {} as Record<string, DiaryEntryRow[]>);

  const textareaBaseClass = "mt-1 leading-relaxed tracking-wide";

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Diary</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Your personal journal</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" /> New Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Diary Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label className="text-sm">How are you feeling?</Label>
                <div className="mt-2">
                  <DiaryEmojiPicker
                    selected={formData.emoji}
                    onSelect={(emoji) => setFormData({ ...formData, emoji })}
                  />
                </div>
              </div>
              <div>
                <Label className="text-sm">Subject</Label>
                <Input
                  value={formData.subject}
                  onChange={e => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="What's on your mind?"
                  className="mt-1"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-sm">Your thoughts...</Label>
                  <DiaryFontPicker selected={selectedFont} onSelect={setSelectedFont} />
                </div>
                <Textarea
                  value={formData.content}
                  onChange={e => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write freely... Express your thoughts with proper formatting and spacing."
                  className={`min-h-[150px] sm:min-h-[200px] ${textareaBaseClass}`}
                  style={{
                    fontFamily: getFontFamily(selectedFont),
                    textIndent: '1.5em',
                    lineHeight: '1.8',
                    textAlign: 'justify' as const,
                  }}
                />
                <GrammarChecker
                  text={formData.content}
                  onApplyCorrection={(corrected) => setFormData({ ...formData, content: corrected })}
                />
              </div>
              
              {/* Image Upload */}
              <div>
                <Label className="text-sm">Add Images</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleImageSelect(e, false)}
                  className="hidden"
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full mt-2 gap-2 text-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Image className="h-4 w-4" /> Choose Images
                </Button>
                {selectedImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {selectedImages.map((file, idx) => (
                      <div key={idx} className="relative group">
                        <img 
                          src={URL.createObjectURL(file)} 
                          alt="preview" 
                          className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => removeSelectedImage(idx, false)}
                          className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <Button 
                onClick={() => addEntry.mutate()} 
                disabled={!formData.subject || !formData.content || isUploading} 
                className="w-full"
              >
                {isUploading ? 'Saving...' : 'Save Entry'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <GlassCard className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-primary/10 flex-shrink-0">
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold">{entries.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">Total Entries</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-accent/10 flex-shrink-0">
            <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-accent" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold truncate">
              {entries.length > 0 ? format(new Date(entries[0].entry_date), 'MMM d') : '-'}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">Last Entry</p>
          </div>
        </GlassCard>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search your diary..."
              className="pl-10"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={showFilters ? 'bg-primary/10' : ''}
          >
            <Filter className="h-4 w-4 mr-2" />
            Date Filter
          </Button>
        </div>
        
        {showFilters && (
          <DateRangeFilter
            startDate={filterStartDate}
            endDate={filterEndDate}
            onStartDateChange={setFilterStartDate}
            onEndDateChange={setFilterEndDate}
            onClear={() => {
              setFilterStartDate(undefined);
              setFilterEndDate(undefined);
            }}
          />
        )}
      </div>

      {/* Entries */}
      {isLoading ? (
        <div className="text-center py-8 sm:py-12 text-sm">Loading entries...</div>
      ) : filteredEntries.length === 0 ? (
        <GlassCard className="text-center py-8 sm:py-12">
          <BookOpen className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-sm">No entries yet. Start writing!</p>
        </GlassCard>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {Object.entries(groupedEntries).map(([month, monthEntries]) => (
            <div key={month}>
              <h3 className="text-sm sm:text-lg font-semibold mb-2 sm:mb-3 text-muted-foreground">{month}</h3>
              <div className="space-y-2 sm:space-y-3">
                <AnimatePresence>
                  {monthEntries.map(entry => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                    >
                      <GlassCard 
                        className="cursor-pointer hover:scale-[1.01] transition-transform p-3 sm:p-4"
                        onClick={() => {
                          setSelectedEntry(entry);
                          setIsViewOpen(true);
                        }}
                      >
                        <div className="flex items-start gap-3 sm:gap-4">
                          <span className="text-2xl sm:text-3xl flex-shrink-0">{entry.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-sm sm:text-base truncate">{entry.subject}</h4>
                              <span className="text-xs text-muted-foreground flex-shrink-0">
                                {format(new Date(entry.entry_date), 'MMM d')}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2" style={{ textAlign: 'justify' }}>{entry.content}</p>
                          </div>
                          <div className="flex gap-1 sm:gap-2 flex-shrink-0">
                            <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8" onClick={(e) => { e.stopPropagation(); setSelectedEntry(entry); setIsViewOpen(true); }}>
                              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8" onClick={(e) => { e.stopPropagation(); openEditDialog(entry); }}>
                              <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive h-7 w-7 sm:h-8 sm:w-8" onClick={(e) => { e.stopPropagation(); setDeleteEntryId(entry.id); }}>
                              <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
        <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
          {selectedEntry && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <span className="text-3xl sm:text-4xl">{selectedEntry.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="text-sm sm:text-base truncate">{selectedEntry.subject}</DialogTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {format(new Date(selectedEntry.entry_date), 'EEEE, MMMM d, yyyy')}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(selectedEntry)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => setDeleteEntryId(selectedEntry.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </DialogHeader>
              <div className="mt-4 prose dark:prose-invert max-w-none">
                <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed tracking-wide" style={{ textIndent: '1.5em', textAlign: 'justify' }}>
                  {selectedEntry.content}
                </p>
              </div>
              
              {/* Images */}
              {entryImages.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {entryImages.map(img => (
                    <div key={img.id} className="relative group">
                      <SignedImage 
                        storedUrl={img.image_url} 
                        alt="Diary" 
                        className="w-full h-32 sm:h-40 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => setDeleteImageId(img.id)}
                        className="absolute top-2 right-2 p-1 bg-destructive/80 text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Entry Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label className="text-sm">How are you feeling?</Label>
              <div className="mt-2">
                <DiaryEmojiPicker
                  selected={editFormData.emoji}
                  onSelect={(emoji) => setEditFormData({ ...editFormData, emoji })}
                />
              </div>
            </div>
            <div>
              <Label className="text-sm">Subject</Label>
              <Input
                value={editFormData.subject}
                onChange={e => setEditFormData({ ...editFormData, subject: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-sm">Your thoughts...</Label>
                <DiaryFontPicker selected={editFont} onSelect={setEditFont} />
              </div>
              <Textarea
                value={editFormData.content}
                onChange={e => setEditFormData({ ...editFormData, content: e.target.value })}
                className={`min-h-[150px] sm:min-h-[200px] ${textareaBaseClass}`}
                style={{
                  fontFamily: getFontFamily(editFont),
                  textIndent: '1.5em',
                  lineHeight: '1.8',
                  textAlign: 'justify' as const,
                }}
              />
              <GrammarChecker
                text={editFormData.content}
                onApplyCorrection={(corrected) => setEditFormData({ ...editFormData, content: corrected })}
              />
            </div>
            
            {/* Add more images */}
            <div>
              <Label className="text-sm">Add More Images</Label>
              <input
                ref={editFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleImageSelect(e, true)}
                className="hidden"
              />
              <Button 
                type="button" 
                variant="outline" 
                className="w-full mt-2 gap-2 text-sm"
                onClick={() => editFileInputRef.current?.click()}
              >
                <Image className="h-4 w-4" /> Add Images
              </Button>
              {editImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {editImages.map((file, idx) => (
                    <div key={idx} className="relative group">
                      <img 
                        src={URL.createObjectURL(file)} 
                        alt="preview" 
                        className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => removeSelectedImage(idx, true)}
                        className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <Button 
              onClick={() => updateEntry.mutate()} 
              disabled={!editFormData.subject || !editFormData.content || isUploading} 
              className="w-full"
            >
              {isUploading ? 'Saving...' : 'Update Entry'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
       
      {/* Delete Entry Confirmation Dialog */}
      <DeleteConfirmDialog
        open={!!deleteEntryId}
        onOpenChange={(open) => !open && setDeleteEntryId(null)}
        onConfirm={() => {
          if (deleteEntryId) {
            deleteEntry.mutate(deleteEntryId);
            setDeleteEntryId(null);
          }
        }}
        title="Delete Entry"
        description="Are you sure you want to delete this diary entry? This action cannot be undone."
      />
       
      {/* Delete Image Confirmation Dialog */}
      <DeleteConfirmDialog
        open={!!deleteImageId}
        onOpenChange={(open) => !open && setDeleteImageId(null)}
        onConfirm={() => {
          if (deleteImageId) {
            deleteImage.mutate(deleteImageId);
            setDeleteImageId(null);
          }
        }}
        title="Delete Image"
        description="Are you sure you want to remove this image? This action cannot be undone."
      />
    </div>
  );
};

export default DiaryPage;
