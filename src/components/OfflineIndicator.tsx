import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full bg-amber-500 text-[#111111] px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 border-b border-amber-600/30 z-50"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>You are offline. Cached pages stay readable; reconnect to pay or chat.</span>
    </div>
  );
};
