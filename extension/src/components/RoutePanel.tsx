import React from 'react';

// RoutePanel is somewhat redundant with SidePanel's sliding up panel and RouteList.
// Kept for structure, we can export a simple wrapper.

export default function RoutePanel({ children }: { children: React.ReactNode }) {
    return (
        <div className="route-panel">
            {children}
        </div>
    )
}
