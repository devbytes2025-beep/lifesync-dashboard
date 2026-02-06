import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { SpellCheck, Check, AlertTriangle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GrammarCorrection {
  original: string;
  suggestion: string;
  reason: string;
}

interface GrammarCheckerProps {
  text: string;
  onApplyCorrection: (correctedText: string) => void;
}

export const GrammarChecker = ({ text, onApplyCorrection }: GrammarCheckerProps) => {
  const [isChecking, setIsChecking] = useState(false);
  const [corrections, setCorrections] = useState<GrammarCorrection[]>([]);
  const [correctedText, setCorrectedText] = useState('');
  const [hasChecked, setHasChecked] = useState(false);

  const checkGrammar = async () => {
    if (!text || text.trim().length < 5) {
      toast.error('Please write at least a few words before checking grammar');
      return;
    }

    setIsChecking(true);
    setHasChecked(false);

    try {
      const { data, error } = await supabase.functions.invoke('grammar-check', {
        body: { text },
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        return;
      }

      setCorrections(data.corrections || []);
      setCorrectedText(data.correctedText || text);
      setHasChecked(true);

      if (!data.corrections?.length) {
        toast.success('No grammar errors found! ✨');
      }
    } catch (err) {
      console.error('Grammar check failed:', err);
      toast.error('Grammar check failed. Please try again.');
    } finally {
      setIsChecking(false);
    }
  };

  const applyAll = () => {
    onApplyCorrection(correctedText);
    setCorrections([]);
    setHasChecked(false);
    toast.success('All corrections applied!');
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={checkGrammar}
        disabled={isChecking || !text?.trim()}
        className="gap-2 text-xs h-8"
      >
        {isChecking ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <SpellCheck className="h-3.5 w-3.5" />
        )}
        {isChecking ? 'Checking...' : 'Check Grammar'}
      </Button>

      {hasChecked && corrections.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5" />
              {corrections.length} suggestion{corrections.length > 1 ? 's' : ''} found
            </p>
            <Button
              type="button"
              size="sm"
              onClick={applyAll}
              className="h-7 text-xs gap-1"
            >
              <Check className="h-3 w-3" /> Apply All
            </Button>
          </div>
          <div className="space-y-1.5 max-h-[150px] overflow-y-auto">
            {corrections.map((c, i) => (
              <div
                key={i}
                className="text-xs p-2 rounded bg-background/80 space-y-0.5"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="line-through text-red-500">{c.original}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-green-600 dark:text-green-400 font-medium">{c.suggestion}</span>
                </div>
                <p className="text-muted-foreground text-[11px]">{c.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasChecked && corrections.length === 0 && (
        <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
          <Check className="h-3.5 w-3.5" />
          No grammar errors found!
        </div>
      )}
    </div>
  );
};
