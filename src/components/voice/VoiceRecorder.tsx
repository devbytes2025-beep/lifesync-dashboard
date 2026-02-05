import { motion } from 'framer-motion';
import { Mic, Square, Pause, Play, Trash2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { cn } from '@/lib/utils';
 import { useState } from 'react';
 import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';

interface VoiceRecorderProps {
  onComplete?: (url: string) => void;
  onCancel?: () => void;
  compact?: boolean;
}

export const VoiceRecorder = ({ onComplete, onCancel, compact = false }: VoiceRecorderProps) => {
  const {
    isRecording,
    isPaused,
    formattedTime,
    audioUrl,
    isUploading,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearRecording,
    uploadRecording,
  } = useVoiceRecorder({
    onRecordingComplete: onComplete,
  });

   const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
 
  const handleUpload = async () => {
    const url = await uploadRecording();
    if (url && onComplete) {
      onComplete(url);
    }
  };

  if (audioUrl) {
    // Playback mode
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn(
          "flex items-center gap-3 p-3 rounded-xl bg-muted/50 border",
          compact && "p-2"
        )}
      >
        <audio src={audioUrl} controls className="flex-1 h-10" />
        
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
             onClick={() => setShowDeleteConfirm(true)}
            className="h-8 w-8 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
           
           <DeleteConfirmDialog
             open={showDeleteConfirm}
             onOpenChange={setShowDeleteConfirm}
             onConfirm={() => {
               clearRecording();
               setShowDeleteConfirm(false);
             }}
             title="Discard Recording"
             description="Are you sure you want to discard this recording? This action cannot be undone."
             confirmText="Discard"
           />
          
          <Button
            variant="default"
            size="sm"
            onClick={handleUpload}
            disabled={isUploading}
            className="gap-1"
          >
            {isUploading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <Upload className="h-4 w-4" />
              </motion.div>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Save
              </>
            )}
          </Button>
        </div>
      </motion.div>
    );
  }

  if (isRecording) {
    // Recording mode
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn(
          "flex items-center gap-3 p-3 rounded-xl bg-destructive/10 border border-destructive/30",
          compact && "p-2"
        )}
      >
        {/* Recording indicator */}
        <motion.div
          className="flex items-center gap-2"
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <motion.div 
            className="w-3 h-3 rounded-full bg-destructive"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          <span className="text-sm font-mono text-destructive">{formattedTime}</span>
        </motion.div>

        <div className="flex-1" />

        <div className="flex items-center gap-1">
          {isPaused ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={resumeRecording}
              className="h-8 w-8"
            >
              <Play className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={pauseRecording}
              className="h-8 w-8"
            >
              <Pause className="h-4 w-4" />
            </Button>
          )}
          
          <Button
            variant="destructive"
            size="icon"
            onClick={stopRecording}
            className="h-8 w-8"
          >
            <Square className="h-4 w-4" />
          </Button>
        </div>
      </motion.div>
    );
  }

  // Idle mode
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "flex items-center gap-3 p-3 rounded-xl bg-muted/50 border",
        compact && "p-2 gap-2"
      )}
    >
      <Button
        variant="outline"
        size="sm"
        onClick={startRecording}
        className="gap-2"
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Mic className="h-4 w-4 text-primary" />
        </motion.div>
        Record Voice Note
      </Button>
      
      {onCancel && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onCancel}
          className="h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </motion.div>
  );
};
