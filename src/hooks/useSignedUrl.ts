import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

const URL_REFRESH_BUFFER = 60 * 60 * 1000; // Refresh 1 hour before expiry
const DEFAULT_EXPIRY_SECONDS = 60 * 60 * 24 * 365; // 1 year

interface SignedUrlCache {
  url: string;
  expiresAt: number;
}

const urlCache = new Map<string, SignedUrlCache>();

export function useSignedUrl(storedUrl: string | null | undefined, bucket: string = 'user-uploads') {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const extractPathFromUrl = useCallback((url: string): string | null => {
    if (!url) return null;
    
    // If it's already a path (not a full URL), return it
    if (!url.startsWith('http')) {
      return url;
    }

    // Extract path from signed URL or public URL
    try {
      const urlObj = new URL(url);
      const pathMatch = urlObj.pathname.match(/\/storage\/v1\/object\/(?:sign|public)\/[^/]+\/(.+)/);
      if (pathMatch?.[1]) {
        return decodeURIComponent(pathMatch[1].split('?')[0] ?? '');
      }
      
      // Try to extract from query params for signed URLs
      const tokenIndex = url.indexOf('?token=');
      if (tokenIndex > 0) {
        const pathPart = urlObj.pathname.split('/').slice(-1)[0];
        if (pathPart) return decodeURIComponent(pathPart);
      }
    } catch {
      // If URL parsing fails, try simple extraction
      const parts = url.split('/');
      const lastPart = parts[parts.length - 1];
      if (lastPart) {
        return decodeURIComponent(lastPart.split('?')[0] ?? '');
      }
    }
    
    return null;
  }, []);

  const refreshSignedUrl = useCallback(async (path: string): Promise<string | null> => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error: signedUrlError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, DEFAULT_EXPIRY_SECONDS);

      if (signedUrlError) {
        throw signedUrlError;
      }

      const expiresAt = Date.now() + (DEFAULT_EXPIRY_SECONDS * 1000);
      urlCache.set(path, { url: data.signedUrl, expiresAt });
      
      return data.signedUrl;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get signed URL'));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bucket]);

  const getValidSignedUrl = useCallback(async (path: string): Promise<string | null> => {
    const cached = urlCache.get(path);
    
    // Check if cached URL is still valid (with buffer time)
    if (cached && cached.expiresAt - URL_REFRESH_BUFFER > Date.now()) {
      return cached.url;
    }

    // Need to refresh
    return refreshSignedUrl(path);
  }, [refreshSignedUrl]);

  useEffect(() => {
    if (!storedUrl) {
      setSignedUrl(null);
      return;
    }

    const path = extractPathFromUrl(storedUrl);
    if (!path) {
      // If we can't extract a path, use the URL as-is (might be external)
      setSignedUrl(storedUrl);
      return;
    }

    let mounted = true;

    const fetchUrl = async () => {
      const url = await getValidSignedUrl(path);
      if (mounted && url) {
        setSignedUrl(url);
      }
    };

    fetchUrl();

    // Set up auto-refresh interval
    const intervalId = setInterval(() => {
      if (mounted) {
        fetchUrl();
      }
    }, URL_REFRESH_BUFFER);

    return () => {
      mounted = false;
      clearInterval(intervalId);
    };
  }, [storedUrl, extractPathFromUrl, getValidSignedUrl]);

  return { signedUrl, isLoading, error, refresh: () => {
    const path = extractPathFromUrl(storedUrl || '');
    if (path) refreshSignedUrl(path);
  }};
}

// Hook for multiple URLs
export function useSignedUrls(storedUrls: (string | null | undefined)[], bucket: string = 'user-uploads') {
  const [signedUrls, setSignedUrls] = useState<(string | null)[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!storedUrls.length) {
      setSignedUrls([]);
      return;
    }

    let mounted = true;
    setIsLoading(true);

    const fetchUrls = async () => {
      const results = await Promise.all(
        storedUrls.map(async (url) => {
          if (!url) return null;
          
          // Extract path from URL
          let path: string | null = null;
          if (!url.startsWith('http')) {
            path = url;
          } else {
            try {
              const urlObj = new URL(url);
              const pathMatch = urlObj.pathname.match(/\/storage\/v1\/object\/(?:sign|public)\/[^/]+\/(.+)/);
              if (pathMatch?.[1]) {
                path = decodeURIComponent(pathMatch[1].split('?')[0] ?? '');
              }
            } catch {
              return url;
            }
          }

          if (!path) return url;

          try {
            const { data, error } = await supabase.storage
              .from(bucket)
              .createSignedUrl(path, DEFAULT_EXPIRY_SECONDS);

            if (error) throw error;
            return data.signedUrl;
          } catch {
            return url;
          }
        })
      );

      if (mounted) {
        setSignedUrls(results);
        setIsLoading(false);
      }
    };

    fetchUrls();

    // Set up auto-refresh
    const intervalId = setInterval(fetchUrls, URL_REFRESH_BUFFER);

    return () => {
      mounted = false;
      clearInterval(intervalId);
    };
  }, [storedUrls.join(','), bucket]);

  return { signedUrls, isLoading };
}
