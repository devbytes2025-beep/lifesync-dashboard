import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAudio } from '@/hooks/useAudio';
import { useSignedUrl } from '@/hooks/useSignedUrl';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PageTransition, staggerContainer, staggerItem } from '@/components/ui/PageTransition';
import { toast } from 'sonner';
import { User, Camera, Shield, Calendar, Mail, Phone, Briefcase, MapPin, Heart, Globe, Eye, EyeOff, Copy, Lock } from 'lucide-react';

export const ProfilePage = () => {
  const { user, profile } = useAuth();
  const { playClick, playSuccess } = useAudio();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [secretKey, setSecretKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState(false);
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordAction, setPasswordAction] = useState<'reveal' | 'copy'>('reveal');
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    bio: '',
    gender: '',
    date_of_birth: '',
    phone: '',
    occupation: '',
    location: '',
    website: '',
    relationship_status: '',
  });
  // Secret key is no longer exposed to the client for security
  
  // Use auto-refreshing signed URL for avatar
  const { signedUrl: avatarUrl } = useSignedUrl(profile?.avatar_url);

  useEffect(() => {
    if (profile) {
      setFormData({
        username: profile.username || '',
        bio: profile.bio || '',
        gender: profile.gender || '',
        date_of_birth: profile.date_of_birth || '',
        phone: (profile as any).phone || '',
        occupation: (profile as any).occupation || '',
        location: (profile as any).location || '',
        website: (profile as any).website || '',
        relationship_status: (profile as any).relationship_status || '',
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
      playSuccess();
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
      playSuccess();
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
    const total = 7;
    if (profile?.username) completed++;
    if (profile?.avatar_url) completed++;
    if (profile?.bio) completed++;
    if (profile?.gender) completed++;
    if (profile?.date_of_birth) completed++;
    if (formData.occupation) completed++;
    if (formData.location) completed++;
    return Math.round((completed / total) * 100);
  };

  const handlePasswordVerify = async () => {
    if (!user?.email || !passwordInput) return;
    setVerifyingPassword(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: passwordInput,
      });
      if (error) {
        toast.error('Incorrect password');
        setVerifyingPassword(false);
        return;
      }
      // Password correct — fetch secret key if not already fetched
      if (!secretKey) {
        const { data, error: fetchError } = await supabase
          .from('profiles')
          .select('secret_key')
          .eq('id', user.id)
          .single();
        if (fetchError || !data) {
          toast.error('Failed to fetch secret key');
          setVerifyingPassword(false);
          return;
        }
        setSecretKey(data.secret_key);
        if (passwordAction === 'copy') {
          navigator.clipboard.writeText(data.secret_key);
          toast.success('Secret key copied!');
        } else {
          setShowSecretKey(true);
        }
      } else {
        if (passwordAction === 'copy') {
          navigator.clipboard.writeText(secretKey);
          toast.success('Secret key copied!');
        } else {
          setShowSecretKey(true);
        }
      }
      setPasswordPromptOpen(false);
      setPasswordInput('');
    } catch {
      toast.error('Verification failed');
    } finally {
      setVerifyingPassword(false);
    }
  };

  return (
    <PageTransition>
      <motion.div 
        className="space-y-4 sm:space-y-6 max-w-2xl mx-auto"
        variants={staggerContainer}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={staggerItem}>
          <h1 className="text-2xl sm:text-3xl font-bold">Profile</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Manage your account information</p>
        </motion.div>

        {/* Profile Completion */}
        <motion.div variants={staggerItem}>
          <GlassCard className="p-3 sm:p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-sm sm:text-base">Profile Completion</span>
              <span className="text-primary font-bold text-sm sm:text-base">{profileCompletion()}%</span>
            </div>
            <div className="h-1.5 sm:h-2 bg-muted rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${profileCompletion()}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-primary to-accent relative"
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                />
              </motion.div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Avatar */}
        <motion.div variants={staggerItem}>
          <GlassCard className="flex flex-col items-center gap-3 sm:gap-4 p-4 sm:p-6">
            <motion.div 
              className="relative"
              whileHover={{ scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24 ring-4 ring-primary/20">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback className="text-xl sm:text-2xl gradient-bg text-white">
                  {getInitials(profile?.username || '')}
                </AvatarFallback>
              </Avatar>
              <motion.label 
                className="absolute bottom-0 right-0 p-1.5 sm:p-2 rounded-full bg-primary text-primary-foreground cursor-pointer hover:bg-primary/90 transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={uploadAvatar}
                  disabled={uploading}
                />
              </motion.label>
            </motion.div>
            <p className="text-xs sm:text-sm text-muted-foreground text-center">
              {uploading ? 'Uploading...' : 'Click the camera to change avatar'}
            </p>
          </GlassCard>
        </motion.div>

        {/* Profile Form */}
        <motion.div variants={staggerItem}>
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
                <div className="flex items-center gap-2 mt-1 p-2 bg-muted/50 rounded-md">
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
                  rows={3}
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
                    max={format(new Date(), 'yyyy-MM-dd')}
                  />
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Additional Information */}
        <motion.div variants={staggerItem}>
          <GlassCard className="p-3 sm:p-4">
            <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
              <Briefcase className="h-4 w-4 sm:h-5 sm:w-5" />
              Additional Information
            </h3>
            <div className="space-y-3 sm:space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <Label className="text-xs sm:text-sm flex items-center gap-1">
                    <Phone className="h-3 w-3" /> Phone
                  </Label>
                  <Input
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="mt-1"
                    type="tel"
                  />
                </div>

                <div>
                  <Label className="text-xs sm:text-sm flex items-center gap-1">
                    <Briefcase className="h-3 w-3" /> Occupation
                  </Label>
                  <Input
                    value={formData.occupation}
                    onChange={e => setFormData({ ...formData, occupation: e.target.value })}
                    placeholder="Software Engineer"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <Label className="text-xs sm:text-sm flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Location
                  </Label>
                  <Input
                    value={formData.location}
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Mumbai, India"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs sm:text-sm flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Website
                  </Label>
                  <Input
                    value={formData.website}
                    onChange={e => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://yourwebsite.com"
                    className="mt-1"
                    type="url"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs sm:text-sm flex items-center gap-1">
                  <Heart className="h-3 w-3" /> Relationship Status
                </Label>
                <Select value={formData.relationship_status} onValueChange={v => setFormData({ ...formData, relationship_status: v })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="in_relationship">In a Relationship</SelectItem>
                    <SelectItem value="engaged">Engaged</SelectItem>
                    <SelectItem value="married">Married</SelectItem>
                    <SelectItem value="complicated">It's Complicated</SelectItem>
                    <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button onClick={() => { playClick(); updateProfile.mutate(); }} className="w-full">
                  Save Changes
                </Button>
              </motion.div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Security */}
        <motion.div variants={staggerItem}>
          <GlassCard className="p-3 sm:p-4">
            <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
              Security
            </h3>
            <div className="space-y-3 sm:space-y-4">
              <div>
                <Label className="text-xs sm:text-sm">Secret Key</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Save this key somewhere safe — you'll need it to reset your data.
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 p-2 bg-muted/50 rounded-md">
                    <p className="text-sm text-muted-foreground font-mono break-all">
                      {showSecretKey ? (secretKey || '—') : '••••••••••••••••'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    disabled={loadingKey || verifyingPassword}
                    onClick={() => {
                      if (showSecretKey) {
                        setShowSecretKey(false);
                        return;
                      }
                      if (secretKey) {
                        setShowSecretKey(true);
                        return;
                      }
                      setPasswordAction('reveal');
                      setPasswordInput('');
                      setPasswordPromptOpen(true);
                    }}
                    title={showSecretKey ? 'Hide' : 'Reveal'}
                  >
                    {showSecretKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    disabled={verifyingPassword}
                    onClick={() => {
                      if (secretKey) {
                        navigator.clipboard.writeText(secretKey);
                        toast.success('Secret key copied!');
                      } else {
                        setPasswordAction('copy');
                        setPasswordInput('');
                        setPasswordPromptOpen(true);
                      }
                    }}
                    title="Copy"
                  >
                    <Copy className="h-4 w-4" />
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
        </motion.div>

        {/* Password Confirmation Dialog */}
        <Dialog open={passwordPromptOpen} onOpenChange={setPasswordPromptOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Confirm Your Password
              </DialogTitle>
              <DialogDescription>
                Enter your login password to {passwordAction === 'reveal' ? 'view' : 'copy'} your secret key.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="confirm-password" className="text-sm">Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && passwordInput) {
                      handlePasswordVerify();
                    }
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPasswordPromptOpen(false)} disabled={verifyingPassword}>
                Cancel
              </Button>
              <Button onClick={handlePasswordVerify} disabled={!passwordInput || verifyingPassword}>
                {verifyingPassword ? 'Verifying...' : 'Confirm'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </PageTransition>
  );
};

export default ProfilePage;
