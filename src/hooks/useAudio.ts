import { useCallback, useEffect, useRef } from 'react';
import { useAppStore } from '@/store/appStore';

type SoundType = 'click' | 'success' | 'celebration' | 'error' | 'notification';

// Audio context and sounds using Web Audio API
class AudioManager {
  private audioContext: AudioContext | null = null;
  private sounds: Map<SoundType, AudioBuffer> = new Map();
  private initialized = false;

  async init() {
    if (this.initialized) return;
    
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.initialized = true;
      
      // Create sounds programmatically
      await this.createSounds();
    } catch (error) {
      console.warn('Audio initialization failed:', error);
    }
  }

  private async createSounds() {
    if (!this.audioContext) return;

    // Click sound - short, soft click
    this.sounds.set('click', this.createClickSound());
    
    // Success sound - pleasant ascending notes
    this.sounds.set('success', this.createSuccessSound());
    
    // Celebration sound - exciting flourish
    this.sounds.set('celebration', this.createCelebrationSound());
    
    // Error sound - soft descending tone
    this.sounds.set('error', this.createErrorSound());
    
    // Notification sound - gentle chime
    this.sounds.set('notification', this.createNotificationSound());
  }

  private createClickSound(): AudioBuffer {
    const ctx = this.audioContext!;
    const duration = 0.05;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      data[i] = Math.sin(2 * Math.PI * 800 * t) * Math.exp(-t * 50) * 0.3;
    }
    
    return buffer;
  }

  private createSuccessSound(): AudioBuffer {
    const ctx = this.audioContext!;
    const duration = 0.3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 523 + (t * 200); // Ascending frequency
      data[i] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 5) * 0.4;
    }
    
    return buffer;
  }

  private createCelebrationSound(): AudioBuffer {
    const ctx = this.audioContext!;
    const duration = 0.6;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    const notes = [523, 659, 784, 1047]; // C, E, G, C (major chord ascending)
    
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      let value = 0;
      
      notes.forEach((freq, noteIndex) => {
        const noteStart = noteIndex * 0.1;
        if (t >= noteStart) {
          const noteT = t - noteStart;
          value += Math.sin(2 * Math.PI * freq * noteT) * Math.exp(-noteT * 4) * 0.2;
        }
      });
      
      data[i] = value;
    }
    
    return buffer;
  }

  private createErrorSound(): AudioBuffer {
    const ctx = this.audioContext!;
    const duration = 0.2;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 300 - (t * 100); // Descending frequency
      data[i] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 10) * 0.3;
    }
    
    return buffer;
  }

  private createNotificationSound(): AudioBuffer {
    const ctx = this.audioContext!;
    const duration = 0.4;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq1 = 880;
      const freq2 = 1100;
      data[i] = (Math.sin(2 * Math.PI * freq1 * t) + Math.sin(2 * Math.PI * freq2 * t) * 0.5) * 
                Math.exp(-t * 6) * 0.25;
    }
    
    return buffer;
  }

  play(sound: SoundType, volume: number = 1) {
    if (!this.audioContext || !this.initialized) {
      this.init().then(() => this.play(sound, volume));
      return;
    }
    
    const buffer = this.sounds.get(sound);
    if (!buffer) return;
    
    try {
      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();
      
      source.buffer = buffer;
      gainNode.gain.value = volume;
      
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      source.start(0);
    } catch (error) {
      console.warn('Error playing sound:', error);
    }
  }
}

const audioManager = new AudioManager();

export const useAudio = () => {
  const { soundEnabled } = useAppStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      // Initialize on first user interaction
      const initOnInteraction = () => {
        audioManager.init();
        initialized.current = true;
        document.removeEventListener('click', initOnInteraction);
      };
      document.addEventListener('click', initOnInteraction);
      return () => document.removeEventListener('click', initOnInteraction);
    }
  }, []);

  const playSound = useCallback((sound: SoundType, volume: number = 1) => {
    if (soundEnabled) {
      audioManager.play(sound, volume);
    }
  }, [soundEnabled]);

  const playClick = useCallback(() => playSound('click', 0.5), [playSound]);
  const playSuccess = useCallback(() => playSound('success'), [playSound]);
  const playCelebration = useCallback(() => playSound('celebration'), [playSound]);
  const playError = useCallback(() => playSound('error'), [playSound]);
  const playNotification = useCallback(() => playSound('notification'), [playSound]);

  return {
    playSound,
    playClick,
    playSuccess,
    playCelebration,
    playError,
    playNotification,
  };
};
