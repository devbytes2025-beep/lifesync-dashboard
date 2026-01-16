import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSignedUrl } from '@/hooks/useSignedUrl';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { User, Camera, Shield, Calendar, Mail } from 'lucide-react';

export const ProfilePage = () => {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    bio: '',
    gender: '',
    date_of_birth: '',
  });
  const [showSecretKey, setShowSecretKey] = useState(false);
  
  // Use auto-refreshing signed URL for avatar
  const { signedUrl: avatarUrl } = useSignedUrl(profile?.avatar_url);

  useEffect(() => {
    if (profile) {
      setFormData({
        username: profile.username || '',
        bio: profile.bio || '',
        gender: profile.gender || '',
        date_of_birth: profile.date_of_birth || '',
      });
    }
  }, [profile]);

  const updateProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('profiles')
        .update({
          username: formData.username,
          bio: formData.bio || null,
          gender: formData.gender || null,
          date_of_birth: formData.date_of_birth || null,
        })
        .eq('id', user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Profile updated!');
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('user-uploads')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Use signed URL for private bucket access
      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from('user-uploads')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year expiry for avatar

      if (signedUrlError) throw signedUrlError;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: signedUrlData.signedUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Avatar updated!');
    } catch (error) {
      toast.error('Failed to upload avatar');
    } finally {
      setUploading(false);
    }
  };

  const getInitials = (name: string) => {
    return name?.slice(0, 2).toUpperCase() || 'U';
  };

  const profileCompletion = () => {
    let completed = 0;
    const total = 5;
    if (profile?.username) completed++;
    if (profile?.avatar_url) completed++;
    if (profile?.bio) completed++;
    if (profile?.gender) completed++;
    if (profile?.date_of_birth) completed++;
    return Math.round((completed / total) * 100);
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Profile</h1>
        <p className="text-sm sm:text-base text-muted-foreground">Manage your account information</p>
      </div>

      {/* Profile Completion */}
      <GlassCard className="p-3 sm:p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-medium text-sm sm:text-base">Profile Completion</span>
          <span className="text-primary font-bold text-sm sm:text-base">{profileCompletion()}%</span>
        </div>
        <div className="h-1.5 sm:h-2 bg-muted rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${profileCompletion()}%` }}
            className="h-full bg-gradient-to-r from-primary to-accent"
          />
        </div>
      </GlassCard>

      {/* Avatar */}
      <GlassCard className="flex flex-col items-center gap-3 sm:gap-4 p-4 sm:p-6">
        <div className="relative">
          <Avatar className="w-20 h-20 sm:w-24 sm:h-24">
            <AvatarImage src={avatarUrl || undefined} />
            <AvatarFallback className="text-xl sm:text-2xl gradient-bg text-white">
              {getInitials(profile?.username || '')}
            </AvatarFallback>
          </Avatar>
          <label className="absolute bottom-0 right-0 p-1.5 sm:p-2 rounded-full bg-primary text-primary-foreground cursor-pointer hover:bg-primary/90 transition-colors">
            <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={uploadAvatar}
              disabled={uploading}
            />
          </label>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground text-center">
          {uploading ? 'Uploading...' : 'Click the camera to change avatar'}
        </p>
      </GlassCard>

      {/* Profile Form */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <User className="h-4 w-4 sm:h-5 sm:w-5" />
          Personal Information
        </h3>
        <div className="space-y-3 sm:space-y-4">
          <div>
            <Label className="text-xs sm:text-sm">Username</Label>
            <Input
              value={formData.username}
              onChange={e => setFormData({ ...formData, username: e.target.value })}
              placeholder="Your username"
              className="mt-1"
            />
          </div>

          <div>
            <Label className="text-xs sm:text-sm">Email</Label>
            <div className="flex items-center gap-2 mt-1">
              <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground text-sm truncate">{profile?.email}</span>
            </div>
          </div>

          <div>
            <Label className="text-xs sm:text-sm">Bio</Label>
            <Textarea
              value={formData.bio}
              onChange={e => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Tell us about yourself..."
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <Label className="text-xs sm:text-sm">Gender</Label>
              <Select value={formData.gender} onValueChange={v => setFormData({ ...formData, gender: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs sm:text-sm">Date of Birth</Label>
              <Input
                type="date"
                value={formData.date_of_birth}
                onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          <Button onClick={() => updateProfile.mutate()} className="w-full">
            Save Changes
          </Button>
        </div>
      </GlassCard>

      {/* Security */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
          Security
        </h3>
        <div className="space-y-3 sm:space-y-4">
          <div>
            <Label className="text-xs sm:text-sm">Secret Key</Label>
            <p className="text-xs text-muted-foreground mb-2">
              Keep this key safe. You'll need it to reset your data.
            </p>
            <div className="flex gap-2">
              <Input
                type={showSecretKey ? 'text' : 'password'}
                value={profile?.secret_key || ''}
                readOnly
                className="font-mono text-xs sm:text-sm"
              />
              <Button
                variant="outline"
                onClick={() => setShowSecretKey(!showSecretKey)}
                className="flex-shrink-0 text-xs sm:text-sm"
              >
                {showSecretKey ? 'Hide' : 'Show'}
              </Button>
            </div>
          </div>

          <div className="pt-3 sm:pt-4 border-t">
            <div className="flex items-center gap-2 text-muted-foreground text-xs sm:text-sm">
              <Calendar className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">
                Member since {profile?.created_at ? format(new Date(profile.created_at), 'MMMM d, yyyy') : '-'}
              </span>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

export default ProfilePage;