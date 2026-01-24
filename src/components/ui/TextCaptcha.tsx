import { useState, useEffect } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TextCaptchaProps {
  onVerify: (isValid: boolean) => void;
  className?: string;
}

const generateCaptcha = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const TextCaptcha = ({ onVerify, className }: TextCaptchaProps) => {
  const [captchaText, setCaptchaText] = useState('');
  const [userInput, setUserInput] = useState('');
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    refreshCaptcha();
  }, []);

  const refreshCaptcha = () => {
    setCaptchaText(generateCaptcha());
    setUserInput('');
    setIsVerified(false);
    onVerify(false);
  };

  const handleInputChange = (value: string) => {
    setUserInput(value);
    const isValid = value.toLowerCase() === captchaText.toLowerCase();
    setIsVerified(isValid);
    onVerify(isValid);
  };

  return (
    <div className={cn('space-y-3', className)}>
      <Label className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
        Security Verification
      </Label>
      
      <div className="flex items-center gap-3">
        {/* Captcha Display */}
        <div className="flex-1 relative">
          <div 
            className="h-12 rounded-md bg-gradient-to-r from-muted/80 to-muted flex items-center justify-center select-none overflow-hidden border border-border"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--muted)) 0%, hsl(var(--muted)/0.6) 100%)',
            }}
          >
            <span 
              className="text-xl font-mono font-bold tracking-[0.3em] text-foreground/80"
              style={{
                textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
                transform: 'skewX(-5deg)',
                letterSpacing: '0.2em',
              }}
            >
              {captchaText.split('').map((char, index) => (
                <span
                  key={index}
                  style={{
                    display: 'inline-block',
                    transform: `rotate(${Math.random() * 20 - 10}deg) translateY(${Math.random() * 4 - 2}px)`,
                    color: `hsl(var(--foreground) / ${0.7 + Math.random() * 0.3})`,
                  }}
                >
                  {char}
                </span>
              ))}
            </span>
            {/* Noise lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-30">
              <line x1="0" y1="50%" x2="100%" y2="45%" stroke="currentColor" strokeWidth="1" />
              <line x1="10%" y1="30%" x2="90%" y2="70%" stroke="currentColor" strokeWidth="1" />
            </svg>
          </div>
        </div>
        
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={refreshCaptcha}
          className="shrink-0 h-12 w-12"
          aria-label="Refresh captcha"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <div className="relative">
        <Input
          type="text"
          placeholder="Enter the code above"
          value={userInput}
          onChange={(e) => handleInputChange(e.target.value)}
          className={cn(
            'pr-10 transition-colors',
            isVerified && 'border-primary focus-visible:ring-primary'
          )}
          maxLength={6}
        />
        {isVerified && (
          <ShieldCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
        )}
      </div>
      
      {userInput && !isVerified && (
        <p className="text-xs text-destructive">
          Captcha doesn't match. Please try again.
        </p>
      )}
    </div>
  );
};
