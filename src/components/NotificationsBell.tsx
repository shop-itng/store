import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { DbNotificationItem } from '../types';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
  MessageSquare,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';

type NotifFilter = 'all' | 'new_message' | 'new_order' | 'item_sold';

function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
}

export const NotificationsBell: React.FC = () => {
  const {
    currentUser,
    dbNotifications,
    unreadNotificationsCount,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    openProduct,
    openProfile,
    openChat,
    setHighlightedOrderId,
    setSellerDashboardTab,
    setActiveView,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<NotifFilter>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'all') return dbNotifications;
    return dbNotifications.filter(n => {
      if (n.type === activeFilter) return true;
      const text = `${n.title} ${n.message} ${n.link || ''}`.toLowerCase();
      if (activeFilter === 'new_message') {
        return n.type === 'new_message' || text.includes('/chat') || text.includes('message') || text.includes('offer');
      }
      if (activeFilter === 'new_order') {
        return n.type === 'new_order' || text.includes('/orders') || (text.includes('order') && !text.includes('sold'));
      }
      if (activeFilter === 'item_sold') {
        return n.type === 'item_sold' || text.includes('sold') || text.includes('/dashboard');
      }
      return false;
    });
  }, [dbNotifications, activeFilter]);

  if (!currentUser) return null;

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      void refreshNotifications();
    }
  };

  const handleNotificationClick = (notif: DbNotificationItem) => {
    if (!notif.isRead) {
      void markNotificationRead(notif.id);
    }
    setIsOpen(false);

    const rawLink = (notif.link || '').trim();
    if (rawLink) {
      try {
        const parsed = new URL(rawLink, 'https://shopit.local');
        const convParam = parsed.searchParams.get('conversation');
        const orderParam = parsed.searchParams.get('order') || parsed.searchParams.get('track');
        const tabParam = parsed.searchParams.get('tab');
        const productParam = parsed.searchParams.get('product');
        const profileParam = parsed.searchParams.get('profile');

        if (productParam) {
          openProduct(productParam);
          return;
        }
        if (profileParam) {
          openProfile(profileParam);
          return;
        }
        if (parsed.pathname === '/chat' || convParam) {
          void openChat(convParam || undefined);
          return;
        }
        if (parsed.pathname === '/dashboard') {
          if (tabParam === 'orders' || tabParam === 'wallet' || tabParam === 'inventory') {
            setSellerDashboardTab(tabParam);
          } else {
            setSellerDashboardTab('orders');
          }
          if (orderParam) {
            setHighlightedOrderId(orderParam);
          }
          setActiveView(currentUser.role === 'seller' || currentUser.sellerProfile ? 'seller_dashboard' : 'orders');
          return;
        }
        if (parsed.pathname === '/orders' || orderParam) {
          if (orderParam) {
            setHighlightedOrderId(orderParam);
          }
          setActiveView('orders');
          return;
        }
        if (parsed.pathname === '/profile') {
          openProfile(currentUser.profileSlug || currentUser.id);
          return;
        }
      } catch {
        // Fallback to keyword matching below
      }
    }

    const combined = `${notif.title} ${notif.message}`.toLowerCase();
    if (notif.type === 'new_message' || combined.includes('message') || combined.includes('chat') || combined.includes('offer')) {
      void openChat(undefined);
    } else if (
      notif.type === 'item_sold' ||
      ((combined.includes('sold') || combined.includes('verification') || combined.includes('payout') || combined.includes('listing')) &&
        (currentUser.role === 'seller' || Boolean(currentUser.sellerProfile)))
    ) {
      setSellerDashboardTab('orders');
      setActiveView('seller_dashboard');
    } else if (
      notif.type === 'new_order' ||
      combined.includes('order') ||
      combined.includes('escrow') ||
      combined.includes('refund') ||
      combined.includes('delivered') ||
      combined.includes('confirmed')
    ) {
      setActiveView('orders');
    }
  };

  const renderIcon = (type: string) => {
    if (type === 'new_message') {
      return (
        <div className="w-8 h-8 rounded-full bg-[#FFF4EC] dark:bg-[#FF6B00]/20 text-[#FF6B00] flex items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'new_order') {
      return (
        <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
          <ShoppingBag className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'item_sold') {
      return (
        <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-[#9FE870] flex items-center justify-center shrink-0">
          <TrendingUp className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'success') {
      return (
        <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-[#9FE870] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'warning' || type === 'error') {
      return (
        <div className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] text-[#FF6B00] flex items-center justify-center shrink-0">
        <Info className="w-4 h-4" />
      </div>
    );
  };

  const filterTabs: { id: NotifFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'new_message', label: 'Messages' },
    { id: 'new_order', label: 'Orders' },
    { id: 'item_sold', label: 'Sales' },
  ];

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} unread)` : ''}`}
        aria-expanded={isOpen}
        title="Notifications"
        className="relative w-10 h-10 rounded-full bg-[#F5F5F7] dark:bg-[#1E2028] hover:bg-[#FFF4EC] dark:hover:bg-[#27272A] text-[#111111] dark:text-white flex items-center justify-center transition-colors shrink-0"
      >
        <Bell className="w-4 h-4 text-[#111111] dark:text-white" />
        {unreadNotificationsCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[68px] sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] max-w-[380px] sm:w-[380px] bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-2xl shadow-2xl z-50 overflow-hidden animate-modal-enter">
          <div className="px-4 py-3 border-b border-neutral-100 dark:border-[#27272A] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-extrabold text-[#111111] dark:text-white">
                  Notifications
                </span>
                {unreadNotificationsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFF4EC] dark:bg-[#FF6B00]/15 text-[#FF6B00] text-[10px] font-bold tabular-nums">
                    {unreadNotificationsCount} new
                  </span>
                )}
              </div>

              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="text-[11px] font-bold text-[#FF6B00] hover:underline flex items-center gap-1 shrink-0"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#1E2028]">
              {filterTabs.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`py-1 px-2 rounded-lg text-[10px] font-bold transition-colors ${
                    activeFilter === tab.id
                      ? 'bg-white dark:bg-[#15161C] text-[#111111] dark:text-white shadow-2xs'
                      : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[60vh] overflow-y-auto divide-y divide-neutral-100 dark:divide-[#27272A]">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map(notif => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleNotificationClick(notif)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#FAFAFA] dark:hover:bg-[#1E2028] ${
                    !notif.isRead ? 'bg-[#FFFBF7] dark:bg-[#1A1816]' : ''
                  }`}
                >
                  {renderIcon(notif.type)}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#111111] dark:text-white truncate">
                        {notif.title}
                      </span>
                      <span className="text-[10px] text-[#A1A1AA] shrink-0 tabular-nums">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
                      {notif.message}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-[#FF6B00] shrink-0 mt-1.5"
                    />
                  )}
                </button>
              ))
            ) : (
              <div className="px-6 py-10 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] flex items-center justify-center mx-auto text-[#71717A] dark:text-[#A1A1AA]">
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-[#111111] dark:text-white">
                  All caught up
                </p>
                <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                  {activeFilter === 'all'
                    ? 'New messages, order updates, and item sold alerts will appear here.'
                    : 'No notifications in this category yet.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

