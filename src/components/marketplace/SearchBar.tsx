import React, { useState } from 'react';
import { Search, MapPin } from 'lucide-react';
import { Button } from '../common/Button';

interface SearchBarProps {
  initialQuery?: string;
  locations: string[];
  selectedLocation: string;
  onLocationChange: (loc: string) => void;
  onSubmit: (query: string, location: string) => void;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  initialQuery = '',
  locations,
  selectedLocation,
  onLocationChange,
  onSubmit,
  placeholder = 'Search shops, products, or categories...',
}) => {
  const [query, setQuery] = useState(initialQuery);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(query.trim(), selectedLocation);
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="bg-obsidian-900/95 border border-gold-400/25 rounded-sm p-2 flex flex-col md:flex-row items-stretch md:items-center gap-2 shadow-2xl"
    >
      <div className="flex-1 flex items-center gap-3 px-3 py-2">
        <Search className="w-4 h-4 text-gold-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label="Search marketplace"
          className="w-full bg-transparent text-sm text-ivory-50 placeholder-ivory-300/45 outline-none"
        />
      </div>

      <div className="hidden md:block w-px h-8 bg-ivory-100/10" />

      <div className="flex items-center gap-2.5 px-3 py-2 border-t md:border-t-0 border-ivory-100/10 md:min-w-[210px]">
        <MapPin className="w-4 h-4 text-gold-400 shrink-0" />
        <select
          value={selectedLocation}
          onChange={(e) => onLocationChange(e.target.value)}
          aria-label="Select neighborhood or city"
          className="w-full bg-transparent text-xs sm:text-sm text-ivory-100 outline-none cursor-pointer"
        >
          {locations.map((loc) => (
            <option key={loc} value={loc} className="bg-obsidian-950 text-ivory-100">
              {loc}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" variant="primary" size="md" className="shrink-0">
        Explore
      </Button>
    </form>
  );
};
