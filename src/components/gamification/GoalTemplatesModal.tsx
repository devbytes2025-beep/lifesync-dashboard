import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useGoalTemplates } from '@/hooks/useGoalTemplates';
import { Lightbulb, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface GoalTemplatesModalProps {
  onSelectTemplate: (template: {
    name: string;
    reason: string;
    category: string;
    task_type: string;
  }) => void;
  trigger?: React.ReactNode;
}

export const GoalTemplatesModal = ({ onSelectTemplate, trigger }: GoalTemplatesModalProps) => {
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { templates, templatesByCategory, categories, getCategoryIcon, getCategoryColor } = useGoalTemplates();

  const handleSelectTemplate = (template: typeof templates[0]) => {
    onSelectTemplate({
      name: template.name,
      reason: template.description || `Building the habit of ${template.name.toLowerCase()}`,
      category: template.category === 'fitness' || template.category === 'wellness' ? 'health' : 
               template.category === 'learning' ? 'career' :
               template.category === 'finance' ? 'wealth' : 'personal',
      task_type: template.task_type,
    });
    setOpen(false);
    setSelectedCategory(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <Lightbulb className="h-4 w-4" />
            Use Template
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Goal Templates
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-auto">
          {!selectedCategory ? (
            // Category Selection
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-1">
              {categories.map((category, index) => (
                <motion.button
                  key={category}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "p-4 rounded-xl border-2 border-transparent transition-all hover:scale-105",
                    "bg-muted/50 hover:border-primary/50"
                  )}
                >
                  <div className={cn("w-12 h-12 rounded-full flex items-center justify-center mb-2 mx-auto", getCategoryColor(category))}>
                    <span className="text-2xl">{getCategoryIcon(category)}</span>
                  </div>
                  <p className="font-medium capitalize">{category}</p>
                  <p className="text-xs text-muted-foreground">
                    {templatesByCategory[category]?.length || 0} templates
                  </p>
                </motion.button>
              ))}
            </div>
          ) : (
            // Template Selection
            <div className="space-y-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCategory(null)}
                className="mb-2"
              >
                ← Back to categories
              </Button>
              
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedCategory}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-2"
                >
                  {templatesByCategory[selectedCategory]?.map((template, index) => (
                    <motion.button
                      key={template.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => handleSelectTemplate(template)}
                      className="w-full p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors text-left flex items-center gap-4 group"
                    >
                      <span className="text-2xl">{template.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{template.name}</p>
                        <p className="text-sm text-muted-foreground truncate">
                          {template.description}
                        </p>
                        {template.suggested_duration && (
                          <Badge variant="secondary" className="mt-1 text-xs">
                            {template.suggested_duration.replace('_', ' ')}
                          </Badge>
                        )}
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </motion.button>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
