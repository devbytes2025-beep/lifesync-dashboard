import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Type } from 'lucide-react';

export const diaryFonts = [
  { value: 'default', label: 'Default', family: 'inherit' },
  { value: 'serif', label: 'Serif', family: 'Georgia, "Times New Roman", serif' },
  { value: 'sans', label: 'Sans Serif', family: '"Helvetica Neue", Arial, sans-serif' },
  { value: 'mono', label: 'Monospace', family: '"Courier New", Courier, monospace' },
  { value: 'cursive', label: 'Cursive', family: '"Segoe Script", "Comic Sans MS", cursive' },
  { value: 'literary', label: 'Literary', family: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
];

interface DiaryFontPickerProps {
  selected: string;
  onSelect: (font: string) => void;
}

export const DiaryFontPicker = ({ selected, onSelect }: DiaryFontPickerProps) => {
  const currentFont = diaryFonts.find(f => f.value === selected) || diaryFonts[0];

  return (
    <div className="flex items-center gap-2">
      <Type className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      <Select value={selected} onValueChange={onSelect}>
        <SelectTrigger className="h-8 text-xs w-[140px]">
          <SelectValue placeholder="Font" />
        </SelectTrigger>
        <SelectContent>
          {diaryFonts.map(font => (
            <SelectItem key={font.value} value={font.value}>
              <span style={{ fontFamily: font.family }}>{font.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export const getFontFamily = (fontValue: string): string => {
  const font = diaryFonts.find(f => f.value === fontValue);
  return font?.family || 'inherit';
};
