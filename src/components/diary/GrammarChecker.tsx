import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { SpellCheck, Check, AlertTriangle, Loader2, CheckCheck } from 'lucide-react';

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
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [hasChecked, setHasChecked] = useState(false);

  const checkGrammar = async () => {
    if (!text || text.trim().length < 5) {
      toast.error('Please write at least a few words before checking grammar');
      return;
    }

    setIsChecking(true);
    setHasChecked(false);
    setSelectedIndices(new Set());

    try {
      const { data, error } = await supabase.functions.invoke('grammar-check', {
        body: { text },
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        return;
      }

      const corrs: GrammarCorrection[] = data.corrections || [];
      setCorrections(corrs);
      setHasChecked(true);

      if (!corrs.length) {
        toast.success('No grammar errors found! ✨');
      } else {
        // Select all by default
        setSelectedIndices(new Set(corrs.map((_, i) => i)));
      }
    } catch (err) {
      console.error('Grammar check failed:', err);
      toast.error('Grammar check failed. Please try again.');
    } finally {
      setIsChecking(false);
    }
  };

  const toggleSelection = (index: number) => {
    setSelectedIndices(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIndices.size === corrections.length) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(corrections.map((_, i) => i)));
    }
  };

  const applySelected = () => {
    if (selectedIndices.size === 0) {
      toast.error('Please select at least one correction to apply');
      return;
    }

    let result = text;
    // Apply in reverse order of appearance to preserve positions
    const sorted = Array.from(selectedIndices)
      .map(i => corrections[i])
      .sort((a, b) => {
        const posA = result.lastIndexOf(a.original);
        const posB = result.lastIndexOf(b.original);
        return posB - posA; // reverse order
      });

    for (const c of sorted) {
      const idx = result.lastIndexOf(c.original);
      if (idx !== -1) {
        result = result.substring(0, idx) + c.suggestion + result.substring(idx + c.original.length);
      }
    }

    onApplyCorrection(result);
    setCorrections([]);
    setHasChecked(false);
    setSelectedIndices(new Set());
    toast.success(
      selectedIndices.size === corrections.length
        ? 'All corrections applied!'
        : `${selectedIndices.size} correction${selectedIndices.size > 1 ? 's' : ''} applied!`
    );
  };

  const allSelected = corrections.length > 0 && selectedIndices.size === corrections.length;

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
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleAll}
                className="h-7 text-xs gap-1 px-2"
              >
                <CheckCheck className="h-3 w-3" />
                {allSelected ? 'Deselect All' : 'Select All'}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={applySelected}
                disabled={selectedIndices.size === 0}
                className="h-7 text-xs gap-1"
              >
                <Check className="h-3 w-3" />
                Apply {selectedIndices.size === corrections.length ? 'All' : `(${selectedIndices.size})`}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
            {corrections.map((c, i) => (
              <label
                key={i}
                className={`flex items-start gap-2 text-xs p-2 rounded cursor-pointer transition-colors ${
                  selectedIndices.has(i)
                    ? 'bg-primary/5 border border-primary/20'
                    : 'bg-background/80 border border-transparent'
                }`}
              >
                <Checkbox
                  checked={selectedIndices.has(i)}
                  onCheckedChange={() => toggleSelection(i)}
                  className="mt-0.5 h-3.5 w-3.5"
                />
                <div className="space-y-0.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="line-through text-red-500">{c.original}</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="text-green-600 dark:text-green-400 font-medium">{c.suggestion}</span>
                  </div>
                  <p className="text-muted-foreground text-[11px]">{c.reason}</p>
                </div>
              </label>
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
