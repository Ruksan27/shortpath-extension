import { useState, useEffect } from 'react';
import type { LatLng } from '@/types';

interface SearchBarProps {
  onSearch: (origin: LatLng, dest: LatLng) => void;
  loading: boolean;
  presetOrigin?: { point: LatLng; label: string };
  presetDestination?: { point: LatLng; label: string };
}

interface Suggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: number;
}

export default function SearchBar({ onSearch, loading, presetOrigin, presetDestination }: SearchBarProps) {
  const [originInput, setOriginInput] = useState('');
  const [destInput, setDestInput] = useState('');
  const [originSuggestions, setOriginSuggestions] = useState<Suggestion[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<Suggestion[]>([]);
  const [selectedOrigin, setSelectedOrigin] = useState<LatLng | null>(null);
  const [selectedDest, setSelectedDest] = useState<LatLng | null>(null);

  useEffect(() => {
    if (!presetOrigin) return;
    setOriginInput(presetOrigin.label);
    setSelectedOrigin(presetOrigin.point);
    setOriginSuggestions([]);
  }, [presetOrigin]);

  useEffect(() => {
    if (!presetDestination) return;
    setDestInput(presetDestination.label);
    setSelectedDest(presetDestination.point);
    setDestSuggestions([]);
  }, [presetDestination]);

  const fetchSuggestions = async (query: string, setSugg: (s: Suggestion[]) => void) => {
    if (query.length < 3) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`);
      const data = await res.json();
      setSugg(data);
    } catch (err) {
      console.error('Nominatim search failed', err);
    }
  };

  // Debounced search logic for Origin
  useEffect(() => {
    const timer = setTimeout(() => {
        if (originInput && !selectedOrigin) fetchSuggestions(originInput, setOriginSuggestions);
    }, 500);
    return () => clearTimeout(timer);
  }, [originInput, selectedOrigin]);

  // Debounced search logic for Destination
  useEffect(() => {
    const timer = setTimeout(() => {
        if (destInput && !selectedDest) fetchSuggestions(destInput, setDestSuggestions);
    }, 500);
    return () => clearTimeout(timer);
  }, [destInput, selectedDest]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedOrigin && selectedDest) {
        onSearch(selectedOrigin, selectedDest);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 relative">
      {/* Origin Input */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
          <div className="w-3 h-3 rounded-full border-2 border-brand-400"></div>
        </div>
        <input 
          type="text" 
          value={originInput}
          onChange={(e) => { setOriginInput(e.target.value); setSelectedOrigin(null); }}
          placeholder="Origin address..."
          className="input-base pl-9 pr-4"
          required
        />
        {/* Suggestion Dropdown */}
        {!selectedOrigin && originSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-surface-800 border border-surface-600 rounded-xl shadow-2xl z-[2000] overflow-hidden backdrop-blur-xl">
                {originSuggestions.map(s => (
                    <div 
                      key={s.place_id} 
                      onClick={() => {
                        setOriginInput(s.display_name);
                        setSelectedOrigin({ lat: parseFloat(s.lat), lng: parseFloat(s.lon) });
                        setOriginSuggestions([]);
                      }}
                      className="p-3 text-xs hover:bg-brand-500/20 cursor-pointer border-b border-surface-700 last:border-0 transition-colors"
                    >
                        {s.display_name}
                    </div>
                ))}
            </div>
        )}
      </div>
      
      {/* Destination Input */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
        </div>
        <div className="absolute -top-4 left-4 w-0.5 h-6 bg-surface-600 border-l border-dashed border-surface-500 z-0"></div>
        <input 
          type="text" 
          value={destInput}
          onChange={(e) => { setDestInput(e.target.value); setSelectedDest(null); }}
          placeholder="Destination address..."
          className="input-base pl-9 pr-4"
          required
        />
        {/* Suggestion Dropdown */}
        {!selectedDest && destSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-surface-800 border border-surface-600 rounded-xl shadow-2xl z-[2000] overflow-hidden backdrop-blur-xl">
                {destSuggestions.map(s => (
                    <div 
                      key={s.place_id} 
                      onClick={() => {
                        setDestInput(s.display_name);
                        setSelectedDest({ lat: parseFloat(s.lat), lng: parseFloat(s.lon) });
                        setDestSuggestions([]);
                      }}
                      className="p-3 text-xs hover:bg-brand-500/20 cursor-pointer border-b border-surface-700 last:border-0 transition-colors"
                    >
                        {s.display_name}
                    </div>
                ))}
            </div>
        )}
      </div>

      <button 
        type="submit" 
        className="btn-primary mt-2 flex items-center justify-center gap-2"
        disabled={loading || !selectedOrigin || !selectedDest}
      >
        {loading ? (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            <span>Routing...</span>
          </div>
        ) : "Find Shortest Path"}
      </button>
    </form>
  );
}
