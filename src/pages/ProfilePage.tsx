import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { User, Camera, Key, Shield, Calendar, Mail } from 'lucide-react';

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

      const { data: { publicUrl } } = supabase.storage
        .from('user-uploads')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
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
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Manage your account information</p>
      </div>

      {/* Profile Completion */}
      <GlassCard>
        <div className="flex items-center justify-between mb-2">
          <span className="font-medium">Profile Completion</span>
          <span className="text-primary font-bold">{profileCompletion()}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${profileCompletion()}%` }}
            className="h-full bg-gradient-to-r from-primary to-accent"
          />
        </div>
      </GlassCard>

      {/* Avatar */}
      <GlassCard className="flex flex-col items-center gap-4">
        <div className="relative">
          <Avatar className="w-24 h-24">
            <AvatarImage src={profile?.avatar_url || undefined} />
            <AvatarFallback className="text-2xl gradient-bg text-white">
              {getInitials(profile?.username || '')}
            </AvatarFallback>
          </Avatar>
          <label className="absolute bottom-0 right-0 p-2 rounded-full bg-primary text-primary-foreground cursor-pointer hover:bg-primary/90 transition-colors">
            <Camera className="h-4 w-4" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={uploadAvatar}
              disabled={uploading}
            />
          </label>
        </div>
        <p className="text-sm text-muted-foreground">
          {uploading ? 'Uploading...' : 'Click the camera to change avatar'}
        </p>
      </GlassCard>

      {/* Profile Form */}
      <GlassCard>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <User className="h-5 w-5" />
          Personal Information
        </h3>
        <div className="space-y-4">
          <div>
            <Label>Username</Label>
            <Input
              value={formData.username}
              onChange={e => setFormData({ ...formData, username: e.target.value })}
              placeholder="Your username"
            />
          </div>

          <div>
            <Label>Email</Label>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{profile?.email}</span>
            </div>
          </div>

          <div>
            <Label>Bio</Label>
            <Textarea
              value={formData.bio}
              onChange={e => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Tell us about yourself..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Gender</Label>
              <Select value={formData.gender} onValueChange={v => setFormData({ ...formData, gender: v })}>
                <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Date of Birth</Label>
              <Input
                type="date"
                value={formData.date_of_birth}
                onChange={e => setFormData({ ...formData, date_of_birth: e.target.value })}
              />
            </div>
          </div>

          <Button onClick={() => updateProfile.mutate()} className="w-full">
            Save Changes
          </Button>
        </div>
      </GlassCard>

      {/* Security */}
      <GlassCard>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Security
        </h3>
        <div className="space-y-4">
          <div>
            <Label>Secret Key</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Keep this key safe. You'll need it to reset your data.
            </p>
            <div className="flex gap-2">
              <Input
                type={showSecretKey ? 'text' : 'password'}
                value={profile?.secret_key || ''}
                readOnly
                className="font-mono"
              />
              <Button
                variant="outline"
                onClick={() => setShowSecretKey(!showSecretKey)}
              >
                {showSecretKey ? 'Hide' : 'Show'}
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Calendar className="h-4 w-4" />
              <span>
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
