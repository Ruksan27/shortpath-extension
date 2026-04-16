import React from 'react';
import type { Route } from '@/types';

interface RouteListProps {
  routes: Route[];
  dijkstraRoute: Route | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function RouteList({ routes, dijkstraRoute, selectedId, onSelect }: RouteListProps) {
  
  const formatDuration = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const hr = Math.floor(min / 60);
    if (hr > 0) return `${hr} hr ${min % 60} min`;
    return `${min} min`;
  };

  const formatDistance = (meters: number) => {
    const km = meters / 1000;
    return `${km.toFixed(1)} km`;
  };

  const renderRouteCard = (route: Route, isDijkstra: boolean) => {
    const isSelected = selectedId === route.id;
    const accentClass = isDijkstra
      ? 'bg-amber-500'
      : isSelected
        ? 'bg-brand-500'
        : 'bg-slate-500';
    
    return (
      <div 
        key={route.id}
        onClick={() => onSelect(route.id)}
        className={`relative overflow-hidden cursor-pointer rounded-xl p-3 mb-3 border transition-all duration-200
          ${isSelected 
            ? 'bg-surface-700/80 border-brand-500 shadow-glow-sm' 
            : 'bg-surface-800/40 border-surface-600 hover:border-surface-400 hover:bg-surface-700/50'
          }
        `}
      >
        {/* Color Strip */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${accentClass}`} />
        
        <div className="pl-3 flex flex-col gap-1">
          <div className="flex justify-between items-start">
            <span className="font-semibold text-slate-100 flex items-center gap-2">
              {route.label}
              {isDijkstra && (
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">
                  Dijkstra Optimal
                </span>
              )}
            </span>
            <span className={`font-bold ${isSelected ? 'text-brand-300' : 'text-slate-300'}`}>
              {formatDuration(route.metrics.durationSeconds)}
            </span>
          </div>
          
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>{formatDistance(route.metrics.distanceMeters)}</span>
            {route.metrics.hasTolls && (
              <span className="flex items-center gap-1 text-red-300">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                </svg>
                Tolls
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex justify-between h-full">
      <div className="w-full">
        <h3 className="font-semibold text-slate-300 mb-3 text-sm px-1">Alternative Routes</h3>
        
        {/* Custom Dijkstra Path always at the top if it exists */}
        {dijkstraRoute && renderRouteCard(dijkstraRoute, true)}
        
        {routes.map(r => renderRouteCard(r, false))}
      </div>
      
      {/* 
        This is where an expanded details view could go.
        For now, we just list the routes.
      */}
    </div>
  );
}
