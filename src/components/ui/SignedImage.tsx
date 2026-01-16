import { useSignedUrl } from '@/hooks/useSignedUrl';
import { cn } from '@/lib/utils';
import { Skeleton } from './skeleton';

interface SignedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  storedUrl: string | null | undefined;
  bucket?: string;
  fallback?: React.ReactNode;
}

export function SignedImage({ 
  storedUrl, 
  bucket = 'user-uploads', 
  fallback,
  className,
  alt,
  ...props 
}: SignedImageProps) {
  const { signedUrl, isLoading, error } = useSignedUrl(storedUrl, bucket);

  if (isLoading && !signedUrl) {
    return fallback || <Skeleton className={cn("w-full h-full", className)} />;
  }

  if (error || !signedUrl) {
    return fallback || null;
  }

  return (
    <img
      src={signedUrl}
      alt={alt}
      className={className}
      {...props}
    />
  );
}
