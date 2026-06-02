import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthStore } from '@/store/authStore';

export const useAdminCheck = () => {
  const { user, setIsAdmin } = useAuthStore();

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        setIsAdmin(false);
        return;
      }
      try {
        const { data, error } = await supabase.rpc('has_role', {
          _user_id: user.id,
          _role: 'admin',
        });
        if (error) throw error;
        setIsAdmin(!!data);
      } catch {
        setIsAdmin(false);
      }
    };

    checkAdmin();
  }, [user, setIsAdmin]);
};
