import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { SignedImage } from '@/components/ui/SignedImage';
import { toast } from 'sonner';
import { Plus, Image, Heart, Trash2 } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
 import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';

type ProofImageRow = Database['public']['Tables']['proof_images']['Row'];

export const ProofWallPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewImage, setViewImage] = useState<ProofImageRow | null>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
   const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: images = [], isLoading } = useQuery({
    queryKey: ['proof_images'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('proof_images')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ProofImageRow[];
    },
    enabled: !!user,
  });

  const uploadImage = async () => {
    if (!selectedFile || !user) return;
    
    setUploading(true);
    try {
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('user-uploads')
        .upload(fileName, selectedFile);
      
      if (uploadError) throw uploadError;

      // Use signed URL for private bucket access
      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from('user-uploads')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year expiry

      if (signedUrlError) throw signedUrlError;

      const { error: insertError } = await supabase.from('proof_images').insert({
        user_id: user.id,
        image_url: signedUrlData.signedUrl,
        caption: caption || null,
      });

      if (insertError) throw insertError;

      queryClient.invalidateQueries({ queryKey: ['proof_images'] });
      setIsAddOpen(false);
      setCaption('');
      setSelectedFile(null);
      toast.success('Image uploaded to your proof wall!');
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const likeImage = useMutation({
    mutationFn: async (id: string) => {
      const image = images.find(i => i.id === id);
      if (!image) return;
      
      const { error } = await supabase
        .from('proof_images')
        .update({ likes: (image.likes || 0) + 1 })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proof_images'] });
    },
  });

  const deleteImage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('proof_images').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proof_images'] });
      setViewImage(null);
      toast.success('Image deleted');
    },
    onError: () => toast.error('Failed to delete image'),
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Proof Wall</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Your achievements gallery</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" /> Upload
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto">
            <DialogHeader>
              <DialogTitle>Add to Proof Wall</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label className="text-sm">Image</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                  className="cursor-pointer mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Caption (optional)</Label>
                <Input
                  value={caption}
                  onChange={e => setCaption(e.target.value)}
                  placeholder="Describe your achievement..."
                  className="mt-1"
                />
              </div>
              <Button onClick={uploadImage} disabled={!selectedFile || uploading} className="w-full">
                {uploading ? 'Uploading...' : 'Upload Image'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <GlassCard className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4">
        <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-primary/10 flex-shrink-0">
          <Image className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
        </div>
        <div>
          <p className="text-xl sm:text-2xl font-bold">{images.length}</p>
          <p className="text-xs sm:text-sm text-muted-foreground">Total Proofs</p>
        </div>
      </GlassCard>

      {/* Image Grid */}
      {isLoading ? (
        <div className="text-center py-8 sm:py-12 text-sm">Loading images...</div>
      ) : images.length === 0 ? (
        <GlassCard className="text-center py-8 sm:py-12">
          <Image className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-sm">No proofs yet. Upload your achievements!</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
          <AnimatePresence>
            {images.map(image => (
              <motion.div
                key={image.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ scale: 1.02 }}
                className="cursor-pointer"
                onClick={() => setViewImage(image)}
              >
                <div className="relative aspect-square rounded-lg sm:rounded-xl overflow-hidden group">
                  <SignedImage
                    storedUrl={image.image_url}
                    alt={image.caption || 'Proof'}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-2 sm:bottom-3 left-2 sm:left-3 right-2 sm:right-3">
                      {image.caption && (
                        <p className="text-white text-xs sm:text-sm truncate">{image.caption}</p>
                      )}
                      <p className="text-white/70 text-xs">
                        {format(new Date(image.created_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); likeImage.mutate(image.id); }}
                    className="absolute top-2 right-2 p-1.5 sm:p-2 rounded-full bg-black/30 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Heart className={`h-3 w-3 sm:h-4 sm:w-4 ${(image.likes || 0) > 0 ? 'fill-red-500 text-red-500' : ''}`} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* View Image Modal */}
      <Dialog open={!!viewImage} onOpenChange={() => setViewImage(null)}>
        <DialogContent className="glass-card border-white/20 max-w-3xl mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
          {viewImage && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {format(new Date(viewImage.created_at), 'MMMM d, yyyy')}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => likeImage.mutate(viewImage.id)}
                  >
                    <Heart className={`h-4 w-4 sm:h-5 sm:w-5 ${(viewImage.likes || 0) > 0 ? 'fill-red-500 text-red-500' : ''}`} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive h-8 w-8"
                     onClick={() => setDeleteId(viewImage.id)}
                  >
                    <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </div>
              <SignedImage
                storedUrl={viewImage.image_url}
                alt={viewImage.caption || 'Proof'}
                className="w-full rounded-lg sm:rounded-xl"
              />
              {viewImage.caption && (
                <p className="text-sm sm:text-lg">{viewImage.caption}</p>
              )}
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Heart className="h-4 w-4" />
                <span>{viewImage.likes || 0} likes</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
       
       {/* Delete Confirmation Dialog */}
       <DeleteConfirmDialog
         open={!!deleteId}
         onOpenChange={(open) => !open && setDeleteId(null)}
         onConfirm={() => {
           if (deleteId) {
             deleteImage.mutate(deleteId);
             setDeleteId(null);
             setViewImage(null);
           }
         }}
         title="Delete Image"
         description="Are you sure you want to delete this image from your proof wall? This action cannot be undone."
       />
    </div>
  );
};

export default ProofWallPage;