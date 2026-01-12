import * as React from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { useAudio } from '@/hooks/useAudio';

interface SoundButtonProps extends ButtonProps {
  soundType?: 'click' | 'success';
}

export const SoundButton = React.forwardRef<HTMLButtonElement, SoundButtonProps>(
  ({ onClick, soundType = 'click', children, ...props }, ref) => {
    const { playClick, playSuccess } = useAudio();

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (soundType === 'click') {
        playClick();
      } else if (soundType === 'success') {
        playSuccess();
      }
      onClick?.(e);
    };

    return (
      <Button ref={ref} onClick={handleClick} {...props}>
        {children}
      </Button>
    );
  }
);

SoundButton.displayName = 'SoundButton';
