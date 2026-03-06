import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  placeholder?: string;
}

export const SearchInput = ({ value, onChange, onSearch, placeholder = '検索...' }: SearchInputProps) => {
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onSearch();
    }
  };

  return (
    <div className="flex gap-2 w-full">
      <Input type="text" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} onKeyPress={handleKeyPress} className="flex-1" />
      <Button onClick={onSearch} size="icon">
        <Search className="h-4 w-4" />
      </Button>
    </div>
  );
};
