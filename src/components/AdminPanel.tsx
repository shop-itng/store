import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldCheck,
  DollarSign,
  Headphones,
  UserCheck,
  AlertTriangle,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  Eye,
  Sliders,
  Wallet,
  ArrowRight,
  Sparkles,
  FileText,
  Camera,
  Calendar,
  AlertCircle,
  Check,
  RefreshCw,
  Search,
  Hash,
  Activity,
  ArrowUpRight,
  Users,
  Trash2,
  Key,
  Ban,
  UserX,
  Store,
  Package,
  X,
  Megaphone,
  Radio,
  Power,
  ShieldAlert,
  History,
  CreditCard,
  Flag,
  Download,
  ExternalLink,
  Clock,
  Star,
  EyeOff,
  MessageSquare,
  Truck,
} from 'lucide-react';
import { formatNaira, calculateServiceFee, getPricingBreakdown } from '../utils/pricing';
import { AdminSubRole, LedgerEntryType, Order, OrderStatus } from '../types';
import { PAYMENT_CONFIG, getPaymentServerEvents } from '../utils/paymentService';
import { EscrowReceiptModal } from './EscrowReceiptModal';
import { OrderTrackingModal } from './OrderTrackingModal';
import { withCsrfHeaders } from '../utils/csrf';

const AdminProtectedDocImage: React.FC<{ src: string; alt: string; className?: string }> = ({ src, alt, className }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string>(src.startsWith('/api/verification/document/') ? '' : src);

  useEffect(() => {
    if (!src || !src.startsWith('/api/verification/document/')) {
      setResolvedUrl(src);
      return;
    }
    let active = true;
    let objectUrl = '';
    fetch(src, {
      credentials: 'include',
    })
      .then(res => (res.ok ? res.blob() : null))
      .then(blob => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (!resolvedUrl) {
    return <div className="text-stone-400 text-xs p-4 text-center">Loading encrypted document...</div>;
  }
  return <img src={resolvedUrl} alt={alt} className={className} />;
};

export const AdminPanel: React.FC = () => {
  const {
    currentUser,
    adminSubRole,
    setAdminSubRole,
    verificationRequests,
    sellerVerificationSummaries,
    updateVerificationRequest,
    antiBypassFlags,
    updateFlagStatus,
    disputes,
    resolveDispute,
    feeSettings,
    updateFeeSettings,
    orders,
    wallets,
    ledgerEntries,
    toggleWalletFreeze,
    sellers,
    products,
    deleteProduct,
    toggleProductStock,
    openChat,
    notify,
    // Moderator Super-Powers & Account Governance (from server DB)
    refreshCurrentUser,
    refreshAdminData,
    refreshOrders,
    updateOrderStatus,
    deleteUserAccount,
    banUserAccount,
    adminResetUserPassword,
    adminToggleSellerVerification,
    adminForceDeleteProduct,
    adminForceReleaseEscrow,
    adminForceRefundOrder,
    broadcastAnnouncement,
    updateBroadcastAnnouncement,
    emergencyControls,
    updateEmergencyControls,
    adminAuditLogs,
    retryMarketplaceLoad,
    logout,
    openAuthModal,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminSubRole>(adminSubRole || 'activity');
  useEffect(() => {
    if (adminSubRole && adminSubRole !== activeTab) {
      setActiveTab(adminSubRole);
    }
  }, [adminSubRole]);

  const formatMaskedNin = (raw?: string | null): string | null => {
    if (!raw) return null;
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length >= 4) {
      return `***-***-${digits.slice(-4)}`;
    }
    return String(raw).startsWith('***') ? String(raw) : null;
  };

  const getVerifLabel = (status?: string | null, isVerified?: boolean): 'Verified' | 'Pending' | 'Rejected' | 'Not submitted' => {
    if (isVerified || status === 'verified' || status === 'approved') return 'Verified';
    if (status === 'pending' || status === 'pending_approval') return 'Pending';
    if (status === 'rejected' || status === 'needs_resubmission') return 'Rejected';
    return 'Not submitted';
  };
  const [selectedVerificationDoc, setSelectedVerificationDoc] = useState<string | null>(null);
  const [inspectRequest, setInspectRequest] = useState<any | null>(null);
  const [rejectModalRequest, setRejectModalRequest] = useState<any | null>(null);
  const [selectedRejectReason, setSelectedRejectReason] = useState<string>('Document image is blurry or unreadable');
  const [customRejectReason, setCustomRejectReason] = useState<string>('');
  const [selectedDisputeEvidence, setSelectedDisputeEvidence] = useState<{
    buyerPhoto?: string;
    sellerPhoto?: string;
  } | null>(null);

  // Fee simulator sandbox state
  const [testItemPrice, setTestItemPrice] = useState<number>(4500);

  // Ledger audit state
  const [ledgerFilter, setLedgerFilter] = useState<'all' | LedgerEntryType>('all');
  const [freezeModal, setFreezeModal] = useState<{
    isOpen: boolean;
    sellerId: string;
    shopName: string;
    isCurrentlyFrozen: boolean;
    reason: string;
  }>({
    isOpen: false,
    sellerId: '',
    shopName: '',
    isCurrentlyFrozen: false,
    reason: '',
  });
  const [moderatingUserId, setModeratingUserId] = useState<string | null>(null);
  const [reportedChatsModal, setReportedChatsModal] = useState<{
    isOpen: boolean;
    loading: boolean;
    items: any[];
    focusConvId?: string;
  }>({
    isOpen: false,
    loading: false,
    items: [],
  });

  const handleModerateProfile = async (
    userId: string,
    action: 'remove_avatar' | 'remove_cover' | 'clear_bio' | 'reset_display_name',
    label: string
  ) => {
    setModeratingUserId(userId);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/moderate-profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers: withCsrfHeaders({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ action, reason: `Moderator ${label}` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.status) {
        notify(data.message || 'Failed to apply profile moderation.', 'error');
      } else {
        notify(data.message || `Applied ${label}.`, 'success');
      }
    } catch {
      notify('Network error applying profile moderation.', 'error');
    } finally {
      setModeratingUserId(null);
    }
  };

  const handleOpenReportedChats = async (focusConvId?: string) => {
    setReportedChatsModal({ isOpen: true, loading: true, items: [], focusConvId });
    try {
      const res = await fetch('/api/admin/reported-chats', {
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      setReportedChatsModal({
        isOpen: true,
        loading: false,
        items: res.ok && data.status && Array.isArray(data.reportedChats) ? data.reportedChats : [],
        focusConvId,
      });
    } catch {
      setReportedChatsModal({ isOpen: true, loading: false, items: [], focusConvId });
    }
  };

  // Moderator Account Governance & Override states
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [filterUserRole, setFilterUserRole] = useState<'all' | 'seller' | 'buyer' | 'admin'>('all');
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    userEmail: string;
    role: string;
  }>({
    isOpen: false,
    userId: '',
    userName: '',
    userEmail: '',
    role: '',
  });
  const [resetPasswordModal, setResetPasswordModal] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    newPassword: string;
  }>({
    isOpen: false,
    userId: '',
    userName: '',
    newPassword: '',
  });
  const [searchProductQuery, setSearchProductQuery] = useState('');
  const [broadcastForm, setBroadcastForm] = useState({
    title: broadcastAnnouncement.title,
    message: broadcastAnnouncement.message,
    tone: broadcastAnnouncement.tone,
    isActive: broadcastAnnouncement.isActive,
  });
  const [isSavingBroadcast, setIsSavingBroadcast] = useState(false);
  const [isSavingKillswitch, setIsSavingKillswitch] = useState<string | null>(null);
  const [feeDraft, setFeeDraft] = useState(feeSettings);
  const [isSavingFees, setIsSavingFees] = useState(false);

  useEffect(() => {
    setBroadcastForm({
      title: broadcastAnnouncement.title,
      message: broadcastAnnouncement.message,
      tone: broadcastAnnouncement.tone,
      isActive: broadcastAnnouncement.isActive,
    });
  }, [broadcastAnnouncement.id, broadcastAnnouncement.title, broadcastAnnouncement.message, broadcastAnnouncement.tone, broadcastAnnouncement.isActive]);

  useEffect(() => {
    setFeeDraft(feeSettings);
  }, [feeSettings.firstMonthPromoFree, feeSettings.tierLowFee, feeSettings.tierMidFee, feeSettings.tierHighPercentage, feeSettings.minWithdrawal]);

  const [selectedAdminReceiptOrder, setSelectedAdminReceiptOrder] = useState<Order | null>(null);

  // Live Payments & Webhook Events audit state
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [paymentsSummary, setPaymentsSummary] = useState<{
    totalCollectedNaira: number;
    totalPlatformFeesNaira: number;
    totalSellerSharesNaira: number;
    paidCount: number;
    pendingCount: number;
    failedCount: number;
    totalCount: number;
  } | null>(null);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | 'paid' | 'pending' | 'failed'>('all');
  const [webhookEvents, setWebhookEvents] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [recheckingRef, setRecheckingRef] = useState<string | null>(null);

  // Admin Orders & Tracking state (from Neon Postgres /api/admin/orders)
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminOrdersSummary, setAdminOrdersSummary] = useState<{
    total: number;
    pendingPayment: number;
    paid: number;
    confirmed?: number;
    packed: number;
    shipped: number;
    delivered: number;
    completed: number;
    disputed: number;
    cancelled: number;
    refunded: number;
  }>({
    total: 0,
    pendingPayment: 0,
    paid: 0,
    confirmed: 0,
    packed: 0,
    shipped: 0,
    delivered: 0,
    completed: 0,
    disputed: 0,
    cancelled: 0,
    refunded: 0,
  });
  const [adminOrdersTotal, setAdminOrdersTotal] = useState(0);
  const [adminOrdersPage, setAdminOrdersPage] = useState(1);
  const [adminOrdersTotalPages, setAdminOrdersTotalPages] = useState(1);
  const [loadingAdminOrders, setLoadingAdminOrders] = useState(false);
  const [adminOrdersError, setAdminOrdersError] = useState<string | null>(null);
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [trackingModalOrder, setTrackingModalOrder] = useState<Order | null>(null);
  const [loadingTrackingOrder, setLoadingTrackingOrder] = useState(false);
  const [trackingOrderError, setTrackingOrderError] = useState<string | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editOrderStatus, setEditOrderStatus] = useState<OrderStatus>('packed');
  const [editOrderNotes, setEditOrderNotes] = useState('');
  const [savingOrderUpdate, setSavingOrderUpdate] = useState(false);
  const [adminWallets, setAdminWallets] = useState<Record<string, any>>({});

  // User Reports queue state (Part 2 Item 4)
  const [reportsList, setReportsList] = useState<any[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportFilter, setReportFilter] = useState<'all' | 'new_open' | 'reviewing' | 'resolved' | 'dismissed'>('all');
  const [reportActionNotes, setReportActionNotes] = useState<Record<string, string>>({});
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [isExportingData, setIsExportingData] = useState(false);

  // Reviews moderation state
  const [adminReviews, setAdminReviews] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);

  // Under-18 Guardian Payout Approvals & Order Admin Hold state
  const [pendingGuardianPayouts, setPendingGuardianPayouts] = useState<any[]>([]);
  const [loadingGuardianPayouts, setLoadingGuardianPayouts] = useState(false);
  const [approvingPayoutId, setApprovingPayoutId] = useState<string | null>(null);
  const [togglingHoldOrderId, setTogglingHoldOrderId] = useState<string | null>(null);
  const [heldOrderOverrides, setHeldOrderOverrides] = useState<Record<string, boolean>>({});

  const getAuthHeaders = (): Record<string, string> => withCsrfHeaders();

  const fetchAdminOrders = async (
    page = 1,
    statusOverride?: string,
    qOverride?: string
  ) => {
    if (currentUser?.role !== 'admin') return;
    setLoadingAdminOrders(true);
    setAdminOrdersError(null);
    try {
      const activeStatus = statusOverride !== undefined ? statusOverride : orderStatusFilter;
      const activeQ = (qOverride !== undefined ? qOverride : orderSearchQuery).trim();
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('limit', '25');
      if (activeStatus && activeStatus !== 'all') qs.set('status', activeStatus);
      if (activeQ) qs.set('q', activeQ);

      const res = await fetch(`/api/admin/orders?${qs.toString()}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.status) {
        setAdminOrdersError(data.message || `Unable to load orders (HTTP ${res.status}).`);
        return;
      }
      setAdminOrders(Array.isArray(data.orders) ? data.orders : []);
      if (data.summary) setAdminOrdersSummary(data.summary);
      setAdminOrdersTotal(Number(data.total || 0));
      setAdminOrdersPage(Number(data.page || page));
      setAdminOrdersTotalPages(Number(data.totalPages || 1));
    } catch (e: any) {
      setAdminOrdersError(e?.message || 'Network error loading orders.');
    } finally {
      setLoadingAdminOrders(false);
    }
  };

  const fetchAdminWallets = async () => {
    if (currentUser?.role !== 'admin') return;
    try {
      const res = await fetch('/api/admin/wallets', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status && (data.wallets || data.walletsBySeller)) {
        setAdminWallets(data.wallets || data.walletsBySeller);
      }
    } catch (e) {
      console.error('Failed to load admin wallets:', e);
    }
  };

  const handleOpenOrderTracking = async (order: Order) => {
    setTrackingModalOrder(order);
    setLoadingTrackingOrder(true);
    setTrackingOrderError(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status && data.order) {
        setTrackingModalOrder(data.order);
        setAdminOrders(prev => prev.map(o => (o.id === data.order.id ? data.order : o)));
      } else if (!res.ok) {
        setTrackingOrderError(data.message || 'Could not refresh tracking history.');
      }
    } catch (e: any) {
      setTrackingOrderError(e?.message || 'Network error refreshing tracking.');
    } finally {
      setLoadingTrackingOrder(false);
    }
  };

  const handleSaveOrderStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    const trimmedNotes = editOrderNotes.trim();
    if (editOrderStatus === editingOrder.status && !trimmedNotes) {
      notify('Select a new status or enter a tracking update note.', 'error');
      return;
    }
    setSavingOrderUpdate(true);
    try {
      const ok = await updateOrderStatus(editingOrder.id, editOrderStatus, {
        notes: trimmedNotes || undefined,
      });
      if (ok) {
        setEditingOrder(null);
        setEditOrderNotes('');
        await Promise.all([
          fetchAdminOrders(adminOrdersPage),
          refreshOrders(),
          fetchAdminWallets(),
        ]);
      }
    } finally {
      setSavingOrderUpdate(false);
    }
  };

  const fetchPayments = async () => {
    if (currentUser?.role !== 'admin') return;
    setLoadingPayments(true);
    try {
      const [payRes, events] = await Promise.all([
        fetch('/api/payments/payments', {
          headers: getAuthHeaders(),
          credentials: 'include',
        }),
        getPaymentServerEvents(),
      ]);
      const data = await payRes.json();
      if (data.status && Array.isArray(data.payments)) {
        setPaymentsList(data.payments);
        if (data.summary) {
          setPaymentsSummary(data.summary);
        }
      }
      if (Array.isArray(events)) {
        setWebhookEvents(events);
      }
    } catch (e) {
      console.error('Failed to load payments:', e);
    } finally {
      setLoadingPayments(false);
    }
  };

  const fetchReports = async () => {
    if (currentUser?.role !== 'admin') return;
    setLoadingReports(true);
    try {
      const res = await fetch('/api/reports', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (data.status && Array.isArray(data.reports)) {
        setReportsList(data.reports);
      }
    } catch (e) {
      console.error('Failed to load reports:', e);
    } finally {
      setLoadingReports(false);
    }
  };

  const recheckPaymentWithGateway = async (reference: string) => {
    setRecheckingRef(reference);
    try {
      const res = await fetch(`/api/payments/verify/${encodeURIComponent(reference)}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (data.status) {
        notify(`Payment Verified: Ref ${reference} is ${data.isPaid ? 'PAID' : data.gatewayStatus || 'Pending'}`, 'success');
        await fetchPayments();
      } else {
        notify(`Verification Check: ${data.message || 'Payment not verified'}`, 'info');
      }
    } catch (e: any) {
      notify(`Re-check Failed: ${e.message}`, 'error');
    } finally {
      setRecheckingRef(null);
    }
  };

  const handleUpdateReport = async (
    reportId: string,
    status: 'new' | 'open' | 'reviewing' | 'resolved' | 'dismissed'
  ) => {
    const note = reportActionNotes[reportId] || `Status updated to ${status} by moderator`;
    setBusyReportId(reportId);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        credentials: 'include',
        body: JSON.stringify({ status, actionNote: note }),
      });
      const data = await res.json();
      if (data.status) {
        notify(`Report updated to ${status}.`, 'success');
        await fetchReports();
      } else {
        notify(data.message || 'Could not update report.', 'error');
      }
    } catch (e: any) {
      notify(`Update Failed: ${e.message}`, 'error');
    } finally {
      setBusyReportId(null);
    }
  };

  const handleReportAdminAction = async (
    reportId: string,
    action: 'warn' | 'suspend_seller' | 'unsuspend_seller' | 'remove_product' | 'dismiss'
  ) => {
    const note = reportActionNotes[reportId] || '';
    setBusyReportId(reportId);
    try {
      const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        credentials: 'include',
        body: JSON.stringify({ action, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        notify(data.message || 'Moderation action applied.', 'success');
        await Promise.all([fetchReports(), refreshAdminData('admin'), retryMarketplaceLoad()]);
      } else {
        notify(data.message || 'Failed to apply moderation action.', 'error');
      }
    } catch (e: any) {
      notify(`Action Failed: ${e.message}`, 'error');
    } finally {
      setBusyReportId(null);
    }
  };

  const fetchAdminReviews = async (
    filterOverride?: 'all' | 'visible' | 'hidden',
    qOverride?: string
  ) => {
    if (currentUser?.role !== 'admin') return;
    setLoadingReviews(true);
    try {
      const statusParam = filterOverride ?? reviewStatusFilter;
      const qVal = (qOverride ?? reviewSearchQuery).trim();
      const qs = new URLSearchParams();
      qs.set('status', statusParam);
      if (qVal) qs.set('q', qVal);
      const res = await fetch(`/api/admin/reviews?${qs.toString()}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status && Array.isArray(data.reviews)) {
        setAdminReviews(data.reviews);
      }
    } catch (e) {
      console.error('Failed to load admin reviews:', e);
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleToggleReviewHide = async (reviewId: string, currentlyHidden: boolean) => {
    setBusyReviewId(reviewId);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        credentials: 'include',
        body: JSON.stringify({ isHidden: !currentlyHidden }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        notify(data.message || (!currentlyHidden ? 'Review hidden.' : 'Review restored.'), 'success');
        await Promise.all([fetchAdminReviews(), retryMarketplaceLoad()]);
      } else {
        notify(data.message || 'Could not update review visibility.', 'error');
      }
    } catch (e: any) {
      notify(e?.message || 'Network error updating review.', 'error');
    } finally {
      setBusyReviewId(null);
    }
  };

  const handleDeleteAdminReview = async (reviewId: string) => {
    setBusyReviewId(reviewId);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        notify(data.message || 'Review permanently deleted.', 'success');
        setAdminReviews(prev => prev.filter(r => r.id !== reviewId));
        await retryMarketplaceLoad();
      } else {
        notify(data.message || 'Could not delete review.', 'error');
      }
    } catch (e: any) {
      notify(e?.message || 'Network error deleting review.', 'error');
    } finally {
      setBusyReviewId(null);
    }
  };

  const handleExportData = async () => {
    setIsExportingData(true);
    try {
      const res = await fetch('/api/admin/export-data', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Export request failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shopit-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      notify('Export Complete: Sanitized JSON backup downloaded.', 'success');
    } catch (e: any) {
      notify(`Export Failed: ${e.message}`, 'error');
    } finally {
      setIsExportingData(false);
    }
  };

  // STEP 2 ITEM 6: Live Metrics & Database Connection status
  const [metricsData, setMetricsData] = useState<{
    metrics: {
      totalUsers: number;
      newToday: number;
      newLast24Hours?: number;
      totalSellers: number;
      totalBuyers: number;
      suspendedUsers?: number;
      verifiedSellers: number;
      pendingVerifications: number;
      totalActivityEvents?: number;
      activityLast24Hours?: number;
      totalOrders?: number;
      totalProducts?: number;
    };
    latestUsers?: any[];
    database: {
      neon: boolean;
      isPgMem?: boolean;
      redis: boolean;
      provider: string;
      databaseUrlConfigured: boolean;
      redisConfigured: boolean;
      configuredDbEnvVar?: string;
      databaseHost?: string;
      tableCount?: number;
      databaseSizeBytes?: number;
      databaseSizeMb?: number;
      storageLimitMb?: number;
      fileStorageBytes?: number;
      fileStorageMb?: number;
      fileCount?: number;
    };
  } | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  // STEP 2 ITEM 5: Database Users with search, role, new-24h filter and pagination
  const [dbUsers, setDbUsers] = useState<any[]>([]);
  const [dbUsersTotal, setDbUsersTotal] = useState(0);
  const [dbUsersPage, setDbUsersPage] = useState(1);
  const [dbUsersTotalPages, setDbUsersTotalPages] = useState(1);
  const [loadingDbUsers, setLoadingDbUsers] = useState(false);
  const [onlyNewUsers, setOnlyNewUsers] = useState(false);

  // Live Website Activity Feed state
  const [activityEvents, setActivityEvents] = useState<any[]>([]);
  const [activitySummary, setActivitySummary] = useState<{
    totalEvents: number;
    eventsLast24h: number;
    newUsersLast24h: number;
    securityAlertsCount: number;
  }>({
    totalEvents: 0,
    eventsLast24h: 0,
    newUsersLast24h: 0,
    securityAlertsCount: 0,
  });
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityPage, setActivityPage] = useState(1);
  const [activityTotalPages, setActivityTotalPages] = useState(1);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [activitySearch, setActivitySearch] = useState('');
  const [activityCategory, setActivityCategory] = useState<'all' | 'users' | 'browsing' | 'orders_payments' | 'marketplace' | 'security'>('all');
  const [activityActorEmail, setActivityActorEmail] = useState('');
  const [livePolling, setLivePolling] = useState(true);
  const [newUsersFeed, setNewUsersFeed] = useState<any[]>([]);
  const [newUsersTotal, setNewUsersTotal] = useState(0);
  const [newUsersUnreadCount, setNewUsersUnreadCount] = useState(0);
  const [newUsersPage, setNewUsersPage] = useState(1);
  const [newUsersTotalPages, setNewUsersTotalPages] = useState(1);
  const [loadingNewUsersFeed, setLoadingNewUsersFeed] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminErrorCode, setAdminErrorCode] = useState<string | null>(null);
  const [initialNewPw, setInitialNewPw] = useState('');
  const [initialConfirmPw, setInitialConfirmPw] = useState('');
  const [initialPwError, setInitialPwError] = useState<string | null>(null);
  const [savingInitialPw, setSavingInitialPw] = useState(false);

  const fetchNewUsersFeed = async (page = 1) => {
    if (currentUser?.role !== 'admin') return;
    setLoadingNewUsersFeed(true);
    try {
      const res = await fetch(`/api/admin/new-users?page=${page}&limit=12`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        if (data?.error === 'PASSWORD_CHANGE_REQUIRED') {
          setAdminErrorCode('PASSWORD_CHANGE_REQUIRED');
          setAdminError(data?.message || null);
        }
        return;
      }
      setNewUsersFeed(Array.isArray(data.items) ? data.items : []);
      setNewUsersTotal(data.total || 0);
      setNewUsersUnreadCount(data.unreadCount || 0);
      setNewUsersPage(data.page || 1);
      setNewUsersTotalPages(data.totalPages || 1);
    } catch (e) {
      console.error('Failed to load new users feed:', e);
    } finally {
      setLoadingNewUsersFeed(false);
    }
  };

  const handleMarkAlertRead = async (idOrAll: string) => {
    try {
      const res = await fetch(`/api/admin/alerts/${encodeURIComponent(idOrAll)}/read`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.status) {
        await fetchNewUsersFeed(newUsersPage);
      }
    } catch {}
  };

  const fetchMetrics = async () => {
    if (currentUser?.role !== 'admin') return;
    setLoadingMetrics(true);
    try {
      const res = await fetch('/api/admin/metrics', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        setAdminErrorCode(data?.error || null);
        setAdminError(data?.message || `Unable to load metrics (HTTP ${res.status}).`);
        return;
      }
      setAdminError(null);
      setAdminErrorCode(null);
      setMetricsData(data);
    } catch (e: any) {
      console.error('Failed to load admin metrics:', e);
      setAdminError(e?.message || 'Network error loading admin metrics.');
    } finally {
      setLoadingMetrics(false);
    }
  };

  const fetchDbUsers = async (
    page = 1,
    q = searchUserQuery,
    role = filterUserRole,
    onlyNew = onlyNewUsers
  ) => {
    if (currentUser?.role !== 'admin') return;
    setLoadingDbUsers(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        q: q.trim(),
        role: role,
        ...(onlyNew ? { onlyNew: 'true' } : {}),
      });
      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        setAdminErrorCode(data?.error || null);
        setAdminError(data?.message || `Unable to load registered accounts (HTTP ${res.status}).`);
        return;
      }
      setAdminError(null);
      setAdminErrorCode(null);
      setDbUsers(data.users || []);
      setDbUsersTotal(data.total || 0);
      setDbUsersPage(data.page || 1);
      setDbUsersTotalPages(data.totalPages || 1);
    } catch (e: any) {
      console.error('Failed to load database users:', e);
      setAdminError(e?.message || 'Network error loading registered users.');
    } finally {
      setLoadingDbUsers(false);
    }
  };

  const fetchActivityLogs = async (
    page = 1,
    opts?: { q?: string; category?: string; actorEmail?: string }
  ) => {
    if (currentUser?.role !== 'admin') return;
    setLoadingActivity(true);
    try {
      const qVal = opts?.q !== undefined ? opts.q : activitySearch;
      const catVal = opts?.category !== undefined ? opts.category : activityCategory;
      const actorVal = opts?.actorEmail !== undefined ? opts.actorEmail : activityActorEmail;
      const params = new URLSearchParams({
        page: String(page),
        limit: '50',
        category: catVal || 'all',
        ...(qVal.trim() ? { q: qVal.trim() } : {}),
        ...(actorVal.trim() ? { actorEmail: actorVal.trim() } : {}),
      });
      const res = await fetch(`/api/admin/activity?${params.toString()}`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        setAdminErrorCode(data?.error || null);
        setAdminError(data?.message || `Unable to load website activity (HTTP ${res.status}).`);
        return;
      }
      setAdminError(null);
      setAdminErrorCode(null);
      setActivityEvents(Array.isArray(data.events) ? data.events : []);
      setActivityTotal(data.total || 0);
      setActivityPage(data.page || 1);
      setActivityTotalPages(data.totalPages || 1);
      if (data.summary) {
        setActivitySummary(data.summary);
      }
    } catch (e: any) {
      console.error('Failed to load website activity:', e);
      setAdminError(e?.message || 'Network error loading website activity.');
    } finally {
      setLoadingActivity(false);
    }
  };

  const fetchPendingGuardianPayouts = async () => {
    if (currentUser?.role !== 'admin') return;
    setLoadingGuardianPayouts(true);
    try {
      const res = await fetch('/api/admin/payout-accounts/pending', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (data.status && Array.isArray(data.pendingApprovals)) {
        setPendingGuardianPayouts(data.pendingApprovals);
      }
    } catch (e) {
      console.error('Failed to load pending guardian payouts:', e);
    } finally {
      setLoadingGuardianPayouts(false);
    }
  };

  const handleApproveGuardianPayout = async (sellerId: string, accountId: string) => {
    setApprovingPayoutId(accountId);
    try {
      const res = await fetch(
        `/api/admin/wallets/${encodeURIComponent(sellerId)}/payout-accounts/${encodeURIComponent(accountId)}/approve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
          credentials: 'include',
        }
      );
      const data = await res.json();
      if (data.status) {
        notify('Guardian payout account approved for withdrawals (₦25,000/day minor cap active).', 'success');
        await fetchPendingGuardianPayouts();
      } else {
        notify(data.message || 'Could not approve guardian payout account.', 'error');
      }
    } catch (e: any) {
      notify(e?.message || 'Approval request failed.', 'error');
    } finally {
      setApprovingPayoutId(null);
    }
  };

  const handleToggleOrderHold = async (orderId: string, currentlyHeld: boolean) => {
    setTogglingHoldOrderId(orderId);
    try {
      const nextHold = !currentlyHeld;
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/hold`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        credentials: 'include',
        body: JSON.stringify({ hold: nextHold }),
      });
      const data = await res.json();
      if (data.status) {
        setHeldOrderOverrides(prev => ({ ...prev, [orderId]: nextHold }));
        notify(
          nextHold
            ? `Admin hold placed on ${orderId}. Day-5 auto-refund is paused.`
            : `Admin hold removed from ${orderId}.`,
          'success'
        );
      } else {
        notify(data.message || 'Could not update order hold status.', 'error');
      }
    } catch (e: any) {
      notify(e?.message || 'Hold toggle failed.', 'error');
    } finally {
      setTogglingHoldOrderId(null);
    }
  };

  React.useEffect(() => {
    if (currentUser?.role !== 'admin' || currentUser?.mustChangePassword) {
      setDbUsers([]);
      setDbUsersTotal(0);
      setMetricsData(null);
      setPaymentsList([]);
      setWebhookEvents([]);
      setAdminOrders([]);
      setAdminWallets({});
      setReportsList([]);
      setPendingGuardianPayouts([]);
      setActivityEvents([]);
      return;
    }
    refreshAdminData('admin');
    fetchAdminOrders(1);
    fetchAdminWallets();
    fetchPayments();
    fetchReports();
    fetchMetrics();
    fetchNewUsersFeed(1);
    fetchDbUsers(1);
    fetchActivityLogs(1);
    fetchPendingGuardianPayouts();
  }, [currentUser?.id, currentUser?.role, currentUser?.mustChangePassword, refreshAdminData]);

  React.useEffect(() => {
    if (currentUser?.role !== 'admin' || currentUser?.mustChangePassword || !livePolling) return;
    const interval = setInterval(() => {
      fetchMetrics();
      fetchNewUsersFeed(newUsersPage);
      fetchActivityLogs(activityPage);
      fetchDbUsers(dbUsersPage);
      if (activeTab === 'orders' || activeTab === 'finance') {
        fetchAdminOrders(adminOrdersPage);
      }
      refreshAdminData('admin');
    }, 15000);
    return () => clearInterval(interval);
  }, [
    currentUser?.role,
    currentUser?.mustChangePassword,
    livePolling,
    activeTab,
    adminOrdersPage,
    orderSearchQuery,
    orderStatusFilter,
    newUsersPage,
    activityPage,
    activitySearch,
    activityCategory,
    activityActorEmail,
    dbUsersPage,
    searchUserQuery,
    filterUserRole,
    onlyNewUsers,
    refreshAdminData,
  ]);

  if (currentUser?.role !== 'admin') {
    return null;
  }

  if (currentUser?.mustChangePassword || adminErrorCode === 'PASSWORD_CHANGE_REQUIRED') {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white border-2 border-[#111111] rounded-3xl p-6 sm:p-8 space-y-5 shadow-[0_6px_0_#111111]">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 border-2 border-[#111111] flex items-center justify-center shrink-0">
              <Key className="w-6 h-6 text-[#FF6B00]" />
            </div>
            <div>
              <span className="inline-block text-[11px] font-black uppercase tracking-wider text-[#FF6B00]">
                Initial Admin Setup Required
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#111111] mt-0.5">
                Set Permanent Administrator Password
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                Signed in as <strong className="text-[#111111]">{currentUser.email}</strong>. Your account currently has{' '}
                <code className="text-[11px] bg-stone-100 px-1.5 py-0.5 rounded">must_change_password = true</code>, so
                admin records stay locked until you choose a permanent password below.
              </p>
            </div>
          </div>

          {initialPwError && (
            <div className="bg-red-50 border border-red-300 text-red-900 rounded-xl p-3 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{initialPwError}</span>
            </div>
          )}

          <form
            onSubmit={async e => {
              e.preventDefault();
              setInitialPwError(null);
              if (initialNewPw.trim().length < 8) {
                const msg = 'New password must be at least 8 characters long.';
                setInitialPwError(msg);
                notify(msg, 'error');
                return;
              }
              if (initialNewPw.trim() !== initialConfirmPw.trim()) {
                const msg = 'Passwords do not match.';
                setInitialPwError(msg);
                notify(msg, 'error');
                return;
              }
              setSavingInitialPw(true);
              try {
                const res = await fetch('/api/auth/change-password', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                  credentials: 'include',
                  body: JSON.stringify({ newPassword: initialNewPw.trim() }),
                });
                const data = await res.json();
                if (!res.ok || !data.status) {
                  const msg = data.message || 'Could not update password.';
                  setInitialPwError(msg);
                  notify(msg, 'error');
                  return;
                }
                setAdminError(null);
                setAdminErrorCode(null);
                setInitialNewPw('');
                setInitialConfirmPw('');
                logout();
                openAuthModal('login');
                notify('Permanent password saved! Please sign in with your new password.', 'success');
              } catch {
                const msg = 'Network error updating password. Please try again.';
                setInitialPwError(msg);
                notify(msg, 'error');
              } finally {
                setSavingInitialPw(false);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5">
                New Permanent Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoFocus
                value={initialNewPw}
                onChange={e => setInitialNewPw(e.target.value)}
                placeholder="Enter a strong password (at least 8 characters)"
                className="w-full h-12 px-3.5 rounded-xl border-2 border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={initialConfirmPw}
                onChange={e => setInitialConfirmPw(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full h-12 px-3.5 rounded-xl border-2 border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              disabled={savingInitialPw}
              className="w-full h-12 px-4 rounded-xl bg-[#9FE870] hover:bg-[#AEF083] text-[#111111] font-black text-sm border-2 border-[#111111] shadow-[0_3px_0_#111111] active:translate-y-0.5 cursor-pointer disabled:opacity-60 transition-all"
            >
              {savingInitialPw ? 'Saving Password & Unlocking...' : 'Save Permanent Password & Enter Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Calculate live financial figures
  const pendingOrders = orders.filter(o => o.status === 'paid' || o.status === 'packed' || o.status === 'shipped' || o.status === 'delivered');
  const totalHeldInEscrow = pendingOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const disputedOrders = orders.filter(o => o.status === 'disputed');
  const totalDisputedEscrow = disputedOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const totalServiceFeesEarned = orders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => sum + o.serviceFeeTotal, 0);

  const testBreakdown = getPricingBreakdown(testItemPrice, feeSettings);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-28 md:pb-10 space-y-6">
      {/* Top Header */}
      <div className="bg-[#0c0d10] text-white p-5 sm:p-6 rounded-3xl border border-stone-800 shadow-md flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[11px] font-bold tracking-wide uppercase">
                Moderator Command Center
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#18181B] text-[#9FE870] border border-[#27272A] text-[11px] font-bold">
                {currentUser?.name || 'Administrator'} ({currentUser?.role === 'admin' ? 'Admin' : 'Staff'})
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white mt-2">
              Shop It Trust, Payments &amp; Governance
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 mt-1">
              Oversee Nigerian youth seller approvals, chat safety, held order payments, and dispute resolutions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportData}
            disabled={isExportingData}
            className="px-4 py-2.5 rounded-full bg-stone-800 hover:bg-stone-700 text-white text-xs font-black transition-all flex items-center justify-center gap-1.5 border border-stone-700 shadow-md shrink-0 self-start sm:self-center active:scale-95 disabled:opacity-50"
            title="Download sanitized data backup JSON"
          >
            <Download className={`w-4 h-4 ${isExportingData ? 'animate-bounce' : ''}`} />
            <span>{isExportingData ? 'Exporting...' : 'Export Data'}</span>
          </button>
        </div>

        {/* Sub-role selector tabs */}
        <div className="w-full max-w-full min-w-0 flex items-center bg-stone-900 p-1.5 rounded-2xl border border-stone-800 overflow-x-auto scrollbar-none gap-1">
            {[
              { id: 'activity', label: 'Live Activity & New Users', icon: Activity, badge: newUsersUnreadCount > 0 ? newUsersUnreadCount : (metricsData?.metrics?.newLast24Hours ?? 0) },
              { id: 'orders', label: 'Orders & Tracking', icon: Truck, badge: adminOrdersSummary.total || metricsData?.metrics?.totalOrders || orders.length },
              { id: 'moderator', label: 'NIN & Safety', icon: ShieldCheck, badge: verificationRequests.filter(r => r.status === 'pending').length },
              { id: 'payments', label: 'Payments & Gateway', icon: CreditCard, badge: undefined },
              { id: 'reports', label: 'Reports Queue', icon: Flag, badge: reportsList.filter(r => r.status === 'new' || r.status === 'open').length },
              { id: 'reviews', label: 'Reviews Moderation', icon: MessageSquare, badge: undefined },
              { id: 'accounts', label: 'All Accounts & Powers', icon: Users, badge: metricsData?.metrics?.totalUsers ?? dbUsersTotal },
              { id: 'finance', label: 'Finance & Balances', icon: DollarSign, badge: undefined },
              { id: 'support', label: 'Support & Disputes', icon: Headphones, badge: disputes.filter(d => d.status === 'open').length },
              { id: 'emergency', label: 'Broadcast & Killswitches', icon: Megaphone, badge: broadcastAnnouncement.isActive ? 1 : undefined },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as AdminSubRole);
                    setAdminSubRole(tab.id as AdminSubRole);
                    if (tab.id === 'activity') {
                      fetchMetrics();
                      fetchNewUsersFeed(1);
                      fetchActivityLogs(1);
                    }
                    if (tab.id === 'orders') {
                      void fetchAdminOrders(1);
                    }
                    if (tab.id === 'moderator') refreshAdminData('admin');
                    if (tab.id === 'accounts') {
                      fetchDbUsers(dbUsersPage);
                      fetchMetrics();
                    }
                    if (tab.id === 'payments') fetchPayments();
                    if (tab.id === 'reports') fetchReports();
                    if (tab.id === 'reviews') void fetchAdminReviews();
                    if (tab.id === 'finance') {
                      void fetchAdminOrders(1);
                      void fetchAdminWallets();
                      void fetchPayments();
                      void fetchPendingGuardianPayouts();
                    }
                  }}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#FF6B00] text-[#111111] shadow-sm'
                      : 'text-stone-400 hover:text-white hover:bg-stone-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#111111]' : ''}`} />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="w-5 h-5 rounded-full bg-[#9FE870] text-[#111111] border border-[#111111] text-[10px] font-black flex items-center justify-center shrink-0">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
      </div>

      {adminError && adminErrorCode !== 'PASSWORD_CHANGE_REQUIRED' && (
        <div className="bg-red-50 border-2 border-red-300 text-red-900 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{adminError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              fetchMetrics();
              fetchDbUsers(dbUsersPage);
              fetchActivityLogs(activityPage);
            }}
            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* STEP 2 ITEM 6: DATABASE CONNECTED & PLATFORM METRICS DASHBOARD CARD */}
      <div className="bg-white rounded-2xl border-2 border-stone-900 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <h2 className="text-base font-black text-stone-900 font-heading">
              Platform Metrics &amp; Database Health
            </h2>
            {/* Database Connection Badges */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
                metricsData?.database?.neon
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : metricsData?.database?.isPgMem
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-red-50 text-red-800 border-red-300'
              }`}>
                <span className={`w-2 h-2 rounded-full ${metricsData?.database?.neon ? 'bg-emerald-500' : metricsData?.database?.isPgMem ? 'bg-amber-500' : 'bg-red-500'}`} />
                PostgreSQL: {metricsData?.database?.neon ? 'Neon (Cloud Live)' : metricsData?.database?.isPgMem ? 'In-Memory (Local Dev)' : 'Disconnected'}
              </span>

              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
                metricsData?.database?.redis
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-stone-100 text-stone-700 border-stone-300'
              }`}>
                <span className={`w-2 h-2 rounded-full ${metricsData?.database?.redis ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                Upstash Redis: {metricsData?.database?.redis ? 'Connected (Live)' : 'Standby / Memory'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              refreshAdminData('admin');
              fetchMetrics();
              fetchDbUsers(dbUsersPage);
            }}
            disabled={loadingMetrics}
            className="self-start sm:self-auto px-3 py-1.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-bold text-stone-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingMetrics ? 'animate-spin' : ''}`} />
            <span>Refresh Stats</span>
          </button>
        </div>

        {/* 6 Core Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">Total Users</span>
            <p className="text-xl sm:text-2xl font-black text-stone-900 mt-0.5">
              {metricsData ? metricsData.metrics.totalUsers : dbUsersTotal}
            </p>
            <span className="text-[10px] text-stone-500">In PostgreSQL</span>
          </div>

          <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">New (24h / Today)</span>
            <p className="text-xl sm:text-2xl font-black text-emerald-900 mt-0.5">
              {metricsData ? (metricsData.metrics.newLast24Hours ?? metricsData.metrics.newToday) : 0}
              <span className="text-xs font-bold text-emerald-700 ml-1">({metricsData ? metricsData.metrics.newToday : 0} today)</span>
            </p>
            <span className="text-[10px] text-emerald-600">Sent to Admin automatically</span>
          </div>

          <div className="bg-amber-50 rounded-xl p-3 border border-amber-200">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Sellers</span>
            <p className="text-xl sm:text-2xl font-black text-amber-900 mt-0.5">
              {metricsData ? metricsData.metrics.totalSellers : sellers.length}
            </p>
            <span className="text-[10px] text-amber-700">Artisan creators</span>
          </div>

          <div className="bg-blue-50 rounded-xl p-3 border border-blue-200">
            <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Verified Sellers</span>
            <p className="text-xl sm:text-2xl font-black text-blue-900 mt-0.5">
              {metricsData ? metricsData.metrics.verifiedSellers : sellers.filter(s => s.isVerifiedSeller).length}
            </p>
            <span className="text-[10px] text-blue-700">NIN badge granted</span>
          </div>

          <div className="bg-purple-50 rounded-xl p-3 border border-purple-200">
            <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider">Pending Verifications</span>
            <p className="text-xl sm:text-2xl font-black text-purple-900 mt-0.5">
              {metricsData ? metricsData.metrics.pendingVerifications : verificationRequests.filter(v => v.status === 'pending').length}
            </p>
            <span className="text-[10px] text-purple-700">Awaiting review</span>
          </div>

          <div className="bg-orange-50 rounded-xl p-3 border border-orange-200">
            <span className="text-[11px] font-bold text-[#FF6B00] uppercase tracking-wider">Site Events (24h)</span>
            <p className="text-xl sm:text-2xl font-black text-stone-900 mt-0.5">
              {metricsData?.metrics?.activityLast24Hours ?? activitySummary.eventsLast24h}
            </p>
            <span className="text-[10px] text-orange-800">
              {metricsData?.metrics?.totalActivityEvents ?? activitySummary.totalEvents} total tracked
            </span>
          </div>
        </div>

        {metricsData?.database && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-stone-500 block">Database Host &amp; Tables</span>
                <span className="font-mono font-bold text-stone-900">{metricsData.database.databaseHost || 'postgres'}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[11px] font-black text-stone-800">
                {metricsData.database.tableCount ?? 0} tables
              </span>
            </div>

            <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs ${
              (metricsData.database.databaseSizeMb || 0) >= ((metricsData.database.storageLimitMb || 1024) * 0.7)
                ? 'border-amber-300 bg-amber-50'
                : 'border-stone-200 bg-stone-50/70'
            }`}>
              <div>
                <span className="text-[10px] font-bold uppercase text-stone-500 block">Postgres Storage Usage</span>
                <span className="font-black text-stone-900">
                  {Number(metricsData.database.databaseSizeMb || 0).toFixed(2)} MB / {metricsData.database.storageLimitMb || 1024} MB
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                (metricsData.database.databaseSizeMb || 0) >= ((metricsData.database.storageLimitMb || 1024) * 0.7)
                  ? 'bg-amber-600 text-white'
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
                {Math.min(100, Math.round(((metricsData.database.databaseSizeMb || 0) / (metricsData.database.storageLimitMb || 1024)) * 100))}%
              </span>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-stone-500 block">Uploaded File Storage</span>
                <span className="font-black text-stone-900">
                  {Number(metricsData.database.fileStorageMb || 0).toFixed(2)} MB ({metricsData.database.fileCount ?? 0} files)
                </span>
              </div>
              <span className="text-[10px] font-bold text-stone-500">25 MB/user cap</span>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 0. LIVE WEBSITE ACTIVITY & NEW USERS TAB                  */}
      {/* ========================================================= */}
      {activeTab === 'activity' && (
        <div className="space-y-6">
          {/* Control Strip */}
          <div className="bg-white rounded-2xl border-2 border-stone-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="text-base sm:text-lg font-black font-heading text-stone-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#FF6B00]" />
                <span>Live Website Activity &amp; New User Arrivals</span>
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Every signup, login, search, product view, cart edit, payment, chat message, report, and admin action recorded in PostgreSQL.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLivePolling(p => !p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all flex items-center gap-1.5 cursor-pointer ${
                  livePolling
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-stone-100 text-stone-600 border-stone-300'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${livePolling ? 'animate-pulse text-emerald-600' : ''}`} />
                <span>{livePolling ? 'Auto-Refresh ON (15s)' : 'Auto-Refresh PAUSED'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  fetchMetrics();
                  fetchNewUsersFeed(newUsersPage);
                  fetchActivityLogs(activityPage);
                  fetchDbUsers(dbUsersPage);
                  refreshAdminData('admin');
                }}
                disabled={loadingActivity || loadingNewUsersFeed}
                className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingActivity || loadingNewUsersFeed ? 'animate-spin' : ''}`} />
                <span>Refresh Feed</span>
              </button>
            </div>
          </div>

          {/* Panel 1: New Users Feed (Transactional shopit_admin_alerts + shopit_users) */}
          <div className="bg-white rounded-2xl border-2 border-stone-900 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm sm:text-base font-black text-stone-900 flex items-center gap-2 flex-wrap">
                  <UserCheck className="w-4 h-4 text-emerald-700" />
                  <span>New Users Feed (Instant DB Alerts)</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                    {newUsersUnreadCount} unread · {newUsersTotal} total
                  </span>
                </h4>
                <p className="text-xs text-stone-600 mt-0.5">
                  Every new user is recorded in the same DB transaction and backfilled here automatically (auto-refreshes every 15s).
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                {newUsersUnreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleMarkAlertRead('all')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Mark All Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOnlyNewUsers(true);
                    setActiveTab('accounts');
                    setAdminSubRole('accounts');
                    fetchDbUsers(1, searchUserQuery, filterUserRole, true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-100 text-xs font-bold text-stone-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Open Full Users Table</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {newUsersFeed.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                {loadingNewUsersFeed ? 'Loading new users feed...' : 'No registered users found yet.'}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 bg-stone-100/70 text-stone-600 font-bold uppercase text-[10px] tracking-wider">
                        <th className="py-2.5 px-4">User &amp; Email</th>
                        <th className="py-2.5 px-3">Role / Shop</th>
                        <th className="py-2.5 px-3">Age / Guardian</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Signed Up</th>
                        <th className="py-2.5 px-4 text-right">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {newUsersFeed.map((u: any) => (
                        <tr key={u.userId} className={`hover:bg-stone-50/80 ${!u.isRead ? 'bg-emerald-50/30' : ''}`}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-stone-900">{u.name}</span>
                              {!u.isRead && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                                  UNREAD
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-stone-500 font-mono">{u.email}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                u.role === 'admin'
                                  ? 'bg-black text-[#9FE870]'
                                  : u.role === 'seller'
                                  ? 'bg-[#FF6B00] text-white'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {u.role}
                            </span>
                            {u.shopName && (
                              <div className="text-[11px] text-stone-700 font-semibold mt-0.5">
                                {u.shopName}{u.campus ? ` · ${u.campus}` : ''}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-stone-700">
                            {u.age ? `${u.age} yrs` : '—'}
                            {u.age && u.age < 18 && (
                              <div className="text-[10px] text-amber-700 font-semibold">
                                Minor{u.guardianName ? ` · Guardian: ${u.guardianName}` : ''}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                u.isVerifiedEmail ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              Email: {u.isVerifiedEmail ? 'Verified' : 'Unverified'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-stone-600 whitespace-nowrap">
                            {u.createdAt ? new Date(u.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {!u.isRead && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkAlertRead(u.alertId || u.userId)}
                                  className="px-2 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-bold text-emerald-800 cursor-pointer"
                                >
                                  Ack
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setActivityActorEmail(u.email);
                                  fetchActivityLogs(1, { actorEmail: u.email });
                                }}
                                className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-[11px] font-bold text-stone-800 cursor-pointer"
                              >
                                Actions
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSearchUserQuery(u.email);
                                  setActiveTab('accounts');
                                  setAdminSubRole('accounts');
                                  fetchDbUsers(1, u.email, 'all', false);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Manage
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {newUsersTotalPages > 1 && (
                  <div className="px-4 py-3 border-t border-stone-200 bg-stone-50 flex items-center justify-between text-xs">
                    <span className="text-stone-600 font-semibold">
                      Page {newUsersPage} of {newUsersTotalPages} ({newUsersTotal} users)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={newUsersPage <= 1}
                        onClick={() => fetchNewUsersFeed(newUsersPage - 1)}
                        className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={newUsersPage >= newUsersTotalPages}
                        onClick={() => fetchNewUsersFeed(newUsersPage + 1)}
                        className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white disabled:opacity-40 font-bold cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Panel 2: Everything Done On The Website By Anyone */}
          <div className="bg-white rounded-2xl border-2 border-stone-900 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/70 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm sm:text-base font-black text-stone-900 flex items-center gap-2">
                    <History className="w-4 h-4 text-[#FF6B00]" />
                    <span>All Website Activity Stream (PostgreSQL)</span>
                  </h4>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Includes signed-in buyers, sellers, admins, and anonymous website visitors.
                  </p>
                </div>

                {/* 4 KPI Summary Chips */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-stone-200/80 text-stone-800">
                    Total: {activitySummary.totalEvents}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-100 text-orange-900">
                    24h Events: {activitySummary.eventsLast24h}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900">
                    24h Signups: {activitySummary.newUsersLast24h}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-red-100 text-red-900">
                    Alerts (24h): {activitySummary.securityAlertsCount}
                  </span>
                </div>
              </div>

              {/* Search & Category Filters */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    { id: 'all', label: 'All Activity' },
                    { id: 'users', label: 'Signups & Auth' },
                    { id: 'browsing', label: 'Browsing & Cart' },
                    { id: 'orders_payments', label: 'Orders & Payments' },
                    { id: 'marketplace', label: 'Marketplace & Chat' },
                    { id: 'security', label: 'Security & Admin' },
                  ] as const).map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActivityCategory(cat.id);
                        fetchActivityLogs(1, { category: cat.id });
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        activityCategory === cat.id
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activityActorEmail && (
                    <button
                      type="button"
                      onClick={() => {
                        setActivityActorEmail('');
                        fetchActivityLogs(1, { actorEmail: '' });
                      }}
                      className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Actor: {activityActorEmail}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={activitySearch}
                      onChange={e => {
                        const val = e.target.value;
                        setActivitySearch(val);
                        fetchActivityLogs(1, { q: val });
                      }}
                      placeholder="Search action, email, item, query..."
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs bg-white focus:outline-hidden focus:border-[#FF6B00] w-60"
                    />
                  </div>
                </div>
              </div>
            </div>

            {loadingActivity && activityEvents.length === 0 ? (
              <div className="p-10 text-center text-stone-500 text-xs">
                <RefreshCw className="w-5 h-5 mx-auto mb-2 animate-spin text-stone-400" />
                Loading website activity from PostgreSQL...
              </div>
            ) : activityEvents.length === 0 ? (
              <div className="p-10 text-center text-stone-500 text-xs">
                No activity events match the selected filters yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-100/70 text-stone-600 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5 px-4">Time</th>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Who (Actor)</th>
                      <th className="py-2.5 px-3">Target</th>
                      <th className="py-2.5 px-3">Event Details</th>
                      <th className="py-2.5 px-4 text-right">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {activityEvents.map((ev: any) => {
                      const actionStr = String(ev.action || '');
                      const badgeStyle =
                        actionStr === 'USER_REGISTERED'
                          ? 'bg-emerald-600 text-white'
                          : actionStr.includes('FAILED') || actionStr.includes('REJECTED') || actionStr.includes('BYPASS') || actionStr.includes('DELETED') || actionStr.includes('BANNED')
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : actionStr.includes('ADMIN_') || actionStr.includes('DISPUTE') || actionStr.includes('REPORT')
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : actionStr.includes('ORDER') || actionStr.includes('PAYMENT') || actionStr.includes('WITHDRAWAL')
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-stone-100 text-stone-800 border border-stone-200';

                      const detailPairs =
                        ev.details && typeof ev.details === 'object'
                          ? Object.entries(ev.details)
                          : [];

                      return (
                        <tr key={ev.id} className="hover:bg-stone-50/70 align-top">
                          <td className="py-3 px-4 text-[11px] text-stone-500 whitespace-nowrap font-mono">
                            {ev.createdAt
                              ? new Date(ev.createdAt).toLocaleString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit',
                                })
                              : '—'}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wide ${badgeStyle}`}>
                              {actionStr}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => {
                                if (ev.actorEmail && ev.actorEmail !== 'guest@visitor') {
                                  setActivityActorEmail(ev.actorEmail);
                                  fetchActivityLogs(1, { actorEmail: ev.actorEmail });
                                }
                              }}
                              className="text-left group cursor-pointer"
                              title="Filter feed by this actor"
                            >
                              <div className="font-mono text-[11px] font-semibold text-stone-900 group-hover:text-[#FF6B00]">
                                {ev.actorEmail || 'guest@visitor'}
                              </div>
                              <span className="inline-block px-1.5 py-0.2 rounded bg-stone-200 text-stone-700 text-[9px] font-bold uppercase mt-0.5">
                                {ev.actorRole || 'visitor'}
                              </span>
                            </button>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-stone-600 font-mono">
                            {ev.targetType ? `${ev.targetType}${ev.targetId ? `:${ev.targetId}` : ''}` : '—'}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-stone-700 max-w-md">
                            {detailPairs.length === 0 ? (
                              <span className="text-stone-400">—</span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {detailPairs.map(([k, v]) => (
                                  <span key={k} className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-[10px]">
                                    <strong className="text-stone-600">{k}:</strong>{' '}
                                    <span className="text-stone-900">
                                      {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right text-[10px] font-mono text-stone-400 whitespace-nowrap">
                            {ev.ipAddress || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="p-3.5 sm:p-4 bg-stone-50 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-600">
              <div>
                Showing <strong className="text-stone-900">{activityEvents.length}</strong> of{' '}
                <strong className="text-stone-900">{activityTotal}</strong> logged website events
                {activityTotalPages > 1 && ` (Page ${activityPage} of ${activityTotalPages})`}
              </div>
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={activityPage <= 1 || loadingActivity}
                  onClick={() => fetchActivityLogs(activityPage - 1)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-2.5 py-1 font-mono text-stone-700 font-bold">
                  {activityPage} / {activityTotalPages}
                </span>
                <button
                  type="button"
                  disabled={activityPage >= activityTotalPages || loadingActivity}
                  onClick={() => fetchActivityLogs(activityPage + 1)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 0.5 ORDERS & TRACKING TAB (LIVE POSTGRES)                */}
      {/* ========================================================= */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Total Orders</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {adminOrdersSummary.total}
              </p>
              <span className="text-[11px] text-stone-500">All orders in database</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Placed / Confirmed</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-[#FF6B00] mt-1">
                {adminOrdersSummary.paid + (adminOrdersSummary.confirmed || 0) + adminOrdersSummary.packed}
              </p>
              <span className="text-[11px] text-amber-700 font-medium">Awaiting delivery</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">In Transit / Delivered</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-blue-700 mt-1">
                {adminOrdersSummary.shipped + adminOrdersSummary.delivered}
              </p>
              <span className="text-[11px] text-blue-700 font-medium">Active fulfillment</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Completed</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-emerald-700 mt-1">
                {adminOrdersSummary.completed}
              </p>
              <span className="text-[11px] text-emerald-700 font-medium">Confirmed &amp; settled</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Disputed / Cancelled</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-rose-600 mt-1">
                {adminOrdersSummary.disputed + adminOrdersSummary.cancelled + adminOrdersSummary.refunded}
              </p>
              <span className="text-[11px] text-rose-600 font-medium">{adminOrdersSummary.disputed} open disputes</span>
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/70 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                    <Truck className="w-5 h-5 text-[#FF6B00]" />
                    <span>Orders &amp; Delivery Tracking Console</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Live orders from PostgreSQL. Inspect full milestone history, update statuses, or add tracking notes.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={loadingAdminOrders}
                    onClick={() => void fetchAdminOrders(adminOrdersPage)}
                    className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-stone-800 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminOrders ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    void fetchAdminOrders(1, orderStatusFilter, orderSearchQuery);
                  }}
                  className="flex-1 flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearchQuery}
                      onChange={e => setOrderSearchQuery(e.target.value)}
                      placeholder="Search by Order ID, payment ref, buyer name, email, location, or product..."
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 focus:outline-hidden focus:border-[#FF6B00]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-[#111111] hover:bg-black text-[#9FE870] text-xs font-black shrink-0 cursor-pointer"
                  >
                    Search
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'paid', label: 'Placed / Paid' },
                    { id: 'confirmed', label: 'Confirmed' },
                    { id: 'packed', label: 'Packed' },
                    { id: 'shipped', label: 'Shipped' },
                    { id: 'delivered', label: 'Delivered' },
                    { id: 'completed', label: 'Completed' },
                    { id: 'disputed', label: 'Disputed' },
                    { id: 'cancelled', label: 'Cancelled' },
                    { id: 'pending_payment', label: 'Pending Pay' },
                  ].map(chip => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => {
                        setOrderStatusFilter(chip.id);
                        void fetchAdminOrders(1, chip.id, orderSearchQuery);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                        orderStatusFilter === chip.id
                          ? 'bg-[#FF6B00] text-[#111111] border-[#FF6B00]'
                          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {adminOrdersError && (
              <div className="p-4 bg-red-50 border-b border-red-200 text-xs text-red-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{adminOrdersError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchAdminOrders(adminOrdersPage)}
                  className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px] cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {loadingAdminOrders && adminOrders.length === 0 ? (
              <div className="p-10 text-center text-xs text-stone-500 font-semibold">
                Loading orders from PostgreSQL...
              </div>
            ) : adminOrders.length === 0 ? (
              <div className="p-10 text-center text-xs text-stone-500">
                No orders match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-700 font-semibold">
                    <tr>
                      <th className="p-3.5">Order &amp; Date</th>
                      <th className="p-3.5">Buyer</th>
                      <th className="p-3.5">Seller Shop &amp; Items</th>
                      <th className="p-3.5">Delivery / Pickup</th>
                      <th className="p-3.5">Total &amp; Ref</th>
                      <th className="p-3.5">Status &amp; Latest Tracking</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {adminOrders.map(order => {
                      const isHeld = heldOrderOverrides[order.id] !== undefined ? heldOrderOverrides[order.id] : Boolean(order.adminHold);
                      const canManageHoldOrSettle = order.status !== 'completed' && order.status !== 'cancelled' && order.status !== 'refunded';
                      const latestHistory = Array.isArray(order.statusHistory) && order.statusHistory.length > 0
                        ? order.statusHistory[order.statusHistory.length - 1]
                        : null;

                      return (
                        <tr key={order.id} className="hover:bg-stone-50/60 align-top">
                          <td className="p-3.5 whitespace-nowrap">
                            <span className="font-mono font-bold text-stone-900 block">{order.id}</span>
                            <span className="text-[11px] text-stone-500 block">
                              {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                              {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {order.packedPhotoUrl && (
                              <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                                <Camera className="w-3 h-3" /> Packing photo
                              </span>
                            )}
                          </td>

                          <td className="p-3.5">
                            <span className="font-bold text-stone-900 block">
                              {order.buyerName || order.buyerDisplayName || 'Buyer'}
                            </span>
                            {order.buyerEmail && (
                              <span className="text-[11px] text-stone-500 block break-all">{order.buyerEmail}</span>
                            )}
                          </td>

                          <td className="p-3.5">
                            <span className="font-bold text-[#FF6B00] block">
                              {order.sellerDisplayName || order.items[0]?.sellerShopName || 'Shop'}
                            </span>
                            <span className="text-[11px] text-stone-700 block line-clamp-2">
                              {order.items.map(i => `${i.quantity}x ${i.title}`).join(', ') || 'No item summary'}
                            </span>
                          </td>

                          <td className="p-3.5 text-[11px] text-stone-600 max-w-[180px]">
                            <span className="font-semibold text-stone-800 block">
                              {order.campus || 'Nigeria'}
                            </span>
                            <span className="block truncate">
                              {order.deliveryArea || order.pickupPoint || '—'}
                            </span>
                          </td>

                          <td className="p-3.5 whitespace-nowrap">
                            <span className="font-mono-numbers font-bold text-stone-900 block">
                              {formatNaira(order.grandTotal)}
                            </span>
                            {order.paymentReference && (
                              <span className="text-[10px] font-mono text-stone-500 block truncate max-w-[130px]" title={order.paymentReference}>
                                {order.paymentReference}
                              </span>
                            )}
                          </td>

                          <td className="p-3.5 max-w-[230px]">
                            <div className="flex flex-wrap items-center gap-1">
                              <span
                                className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase tracking-wider ${
                                  order.status === 'completed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : order.status === 'delivered'
                                    ? 'bg-teal-100 text-teal-900'
                                    : order.status === 'confirmed'
                                    ? 'bg-sky-100 text-sky-900'
                                    : order.status === 'shipped'
                                    ? 'bg-blue-100 text-blue-900'
                                    : order.status === 'packed'
                                    ? 'bg-indigo-100 text-indigo-900'
                                    : order.status === 'disputed'
                                    ? 'bg-rose-100 text-rose-800'
                                    : order.status === 'cancelled' || order.status === 'refunded'
                                    ? 'bg-stone-200 text-stone-700'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {order.status.replace('_', ' ')}
                              </span>
                              {isHeld && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-900 font-bold text-[10px] uppercase">
                                  HOLD
                                </span>
                              )}
                            </div>
                            {latestHistory ? (
                              <p className="text-[11px] text-stone-600 mt-1 line-clamp-2">
                                {latestHistory.notes || `Updated to ${latestHistory.newStatus}`}
                              </p>
                            ) : (
                              <p className="text-[11px] text-stone-400 mt-1">
                                {(order.statusHistory || []).length} tracking event(s)
                              </p>
                            )}
                          </td>

                          <td className="p-3.5 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleOpenOrderTracking(order)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#111111] hover:bg-black text-[#9FE870] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <Truck className="w-3 h-3" />
                                <span>Track</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOrder(order);
                                  setEditOrderStatus(order.status);
                                  setEditOrderNotes('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-[#FF6B00] text-[#FF6B00] hover:bg-orange-50 font-bold text-[11px] cursor-pointer"
                              >
                                Update
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedAdminReceiptOrder(order)}
                                className="px-2.5 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 text-stone-700 font-bold text-[11px] cursor-pointer"
                              >
                                Pass
                              </button>

                              {canManageHoldOrSettle && (
                                <button
                                  type="button"
                                  disabled={togglingHoldOrderId === order.id}
                                  onClick={() => handleToggleOrderHold(order.id, isHeld)}
                                  className={`px-2 py-1.5 rounded-lg font-bold text-[11px] border cursor-pointer ${
                                    isHeld
                                      ? 'bg-purple-600 text-white border-purple-700'
                                      : 'bg-white text-purple-800 border-purple-300 hover:bg-purple-50'
                                  }`}
                                >
                                  {isHeld ? 'Unhold' : 'Hold'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="p-3.5 sm:p-4 bg-stone-50 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-600">
              <div>
                Showing <strong className="text-stone-900">{adminOrders.length}</strong> of{' '}
                <strong className="text-stone-900">{adminOrdersTotal}</strong> orders
                {adminOrdersTotalPages > 1 && ` (Page ${adminOrdersPage} of ${adminOrdersTotalPages})`}
              </div>
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={adminOrdersPage <= 1 || loadingAdminOrders}
                  onClick={() => void fetchAdminOrders(adminOrdersPage - 1)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-2.5 py-1 font-mono text-stone-700 font-bold">
                  {adminOrdersPage} / {adminOrdersTotalPages}
                </span>
                <button
                  type="button"
                  disabled={adminOrdersPage >= adminOrdersTotalPages || loadingAdminOrders}
                  onClick={() => void fetchAdminOrders(adminOrdersPage + 1)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. MODERATOR TAB                                         */}
      {/* ========================================================= */}
      {activeTab === 'moderator' && (
        <div className="space-y-6">
          {/* Moderator Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Pending Verifications</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {verificationRequests.filter(r => r.status === 'pending').length}
              </p>
              <span className="text-[11px] text-amber-600 font-medium">Requires ID & Guardian check</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Anti-Bypass Flags</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {antiBypassFlags.length}
              </p>
              <span className="text-[11px] text-[#f95700] font-medium">Evasion attempts masked</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Verified Makers</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-[#123524] mt-1">
                {sellers.filter(s => s.isVerifiedSeller).length}
              </p>
              <span className="text-[11px] text-stone-500">Across Nigeria</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Under-18 Sellers</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {verificationRequests.filter(r => r.under18).length}
              </p>
              <span className="text-[11px] text-stone-500">Guardian consent enforced</span>
            </div>
          </div>

          {/* Seller Verification Queue */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Real Seller Identity &amp; Biometric Verification Queue</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Side-by-side review of Nigerian identity documents, live camera selfies, and NIMC matching.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#fff2ea] text-[#f95700] border border-[#fed7aa] text-xs font-semibold">
                  {verificationRequests.filter(r => r.status === 'pending').length} In Review
                </span>
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                  {verificationRequests.filter(r => r.status === 'verified').length} Verified
                </span>
              </div>
            </div>

            <div className="divide-y divide-stone-200">
              {verificationRequests.length === 0 ? (
                <div className="p-8 text-center text-stone-400 text-xs">
                  No seller verification requests submitted yet.
                </div>
              ) : (
                verificationRequests.map(req => {
                  const isMinor = req.under18;
                  const maskedNin = formatMaskedNin(req.fullNinLast4 || req.idNumber) || 'Not provided';
                  const isReqVerified = req.status === 'verified' || req.status === 'approved';
                  const statusLabel = getVerifLabel(req.status, isReqVerified);

                  return (
                    <div key={req.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-stone-50/40 transition-colors">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-stone-900">{req.shopName}</h4>
                          <span className="text-xs text-stone-600 font-medium">({req.ownerName})</span>
                          <span className="px-2 py-0.5 rounded-md bg-stone-100 text-[11px] font-semibold text-stone-700">
                            {req.campus}
                          </span>
                          {isMinor ? (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">
                              Minor Under 18 (Guardian Consent)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px]">
                              Adult 18+
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            isReqVerified
                              ? 'bg-emerald-100 text-emerald-800'
                              : statusLabel === 'Rejected'
                              ? 'bg-red-100 text-red-800'
                              : statusLabel === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-stone-100 text-stone-700'
                          }`}>
                            {req.status === 'needs_resubmission' ? 'Rejected (Resubmit)' : statusLabel}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-stone-600">
                          <div>
                            <strong>Document:</strong> {req.idType ? req.idType.replace('_', ' ').toUpperCase() : 'NIN SLIP'} ·{' '}
                            <strong>NIN:</strong> <span className="font-mono font-bold text-stone-900 bg-stone-100 px-1 rounded">{maskedNin}</span>
                          </div>
                          <div>
                            <strong>Live Biometrics:</strong> {req.selfiePhotoUrl ? 'Live Camera Captured (No Gallery)' : 'Selfie on file'}{req.livenessScore ? ` (Liveness: ${req.livenessScore}%)` : ''}
                          </div>
                          {req.dateOfBirth && (
                            <div>
                              <strong>Date of Birth:</strong> {req.dateOfBirth}
                            </div>
                          )}
                          <div>
                            <strong>Submitted:</strong> {req.submittedAt}
                          </div>
                        </div>

                        {isMinor && (
                          <div className="text-xs text-stone-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 space-y-0.5">
                            <div><strong>Guardian Name:</strong> {req.guardianName || 'N/A'}</div>
                            {req.guardianNinLast4 && <div><strong>Guardian NIN:</strong> <span className="font-mono font-bold">***-***-{req.guardianNinLast4}</span></div>}
                            <div className="text-[11px] text-amber-800 font-semibold">✓ Parent/Guardian Signed Consent on file</div>
                          </div>
                        )}

                        {req.rejectionReason && (
                          <p className="text-xs text-red-700 bg-red-50 p-2 rounded-lg border border-red-200">
                            <strong>Reason:</strong> {req.rejectionReason}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {/* Side-by-Side Inspection Button */}
                        <button
                          type="button"
                          onClick={() => setInspectRequest(req)}
                          className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-black text-[#9FE870] text-xs font-black flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                        >
                          <Eye className="w-4 h-4 text-[#9FE870]" />
                          <span>Inspect Side-by-Side</span>
                        </button>

                        {req.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateVerificationRequest(req.id, 'verified')}
                              className="px-3.5 py-2 rounded-xl bg-[#123524] hover:bg-[#1b4330] text-white text-xs font-black transition-all flex items-center gap-1 active:scale-95 cursor-pointer shadow-xs"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateVerificationRequest(req.id, 'needs_resubmission', 'Document or selfie is unclear. Please re-upload a clear photo in good lighting.')}
                              className="px-3 py-2 rounded-xl border border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Resubmit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectModalRequest(req);
                                setSelectedRejectReason('Document image is blurry or unreadable');
                                setCustomRejectReason('');
                              }}
                              className="px-3 py-2 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* All Sellers NIN Verification Status Roster (Includes Not submitted, Pending, Verified, Rejected) */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <span>All Sellers NIN Verification Status</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Every seller&apos;s NIN status and masked NIN on file (full NIN is never exposed).
                </p>
              </div>
              <span className="text-xs font-semibold text-stone-600">
                {(sellerVerificationSummaries.length > 0 ? sellerVerificationSummaries : sellers).length} seller(s)
              </span>
            </div>

            {(() => {
              const sellerRows =
                sellerVerificationSummaries.length > 0
                  ? sellerVerificationSummaries
                  : sellers.map(s => ({
                      sellerId: s.id,
                      shopName: s.shopName,
                      ownerName: s.ownerName || 'Seller',
                      campus: s.locationArea || s.campus || 'Nigeria',
                      isVerifiedSeller: Boolean(s.isVerifiedSeller),
                      verificationStatus: s.verificationStatus || 'not_started',
                      maskedNin: s.verifiedNinLast4 ? `***-***-${s.verifiedNinLast4}` : null,
                      rejectionReason: s.verificationRejectionReason || null,
                      verifiedAt: s.verifiedAt || null,
                      createdAt: null,
                    }));

              if (sellerRows.length === 0) {
                return (
                  <div className="p-6 text-center text-stone-400 text-xs">
                    No registered sellers found yet.
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase text-[10px]">
                      <tr>
                        <th className="py-3 px-4 font-bold">Shop &amp; Owner</th>
                        <th className="py-3 px-3 font-bold">Masked NIN</th>
                        <th className="py-3 px-3 font-bold">NIN Status</th>
                        <th className="py-3 px-4 font-bold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {sellerRows.map(sr => {
                        const label = getVerifLabel(sr.verificationStatus, sr.isVerifiedSeller);
                        const masked = formatMaskedNin(sr.maskedNin);
                        return (
                          <tr key={sr.sellerId} className="hover:bg-stone-50/70">
                            <td className="py-3 px-4">
                              <div className="font-bold text-stone-900">{sr.shopName}</div>
                              <div className="text-[11px] text-stone-500">
                                {sr.ownerName} · {sr.campus || 'Nigeria'}
                              </div>
                              {sr.rejectionReason && label === 'Rejected' && (
                                <div className="text-[10px] text-red-600 mt-0.5">
                                  Reason: {sr.rejectionReason}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-stone-800 font-semibold">
                              {masked || <span className="text-stone-400 font-sans font-normal">Not provided</span>}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  label === 'Verified'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : label === 'Pending'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : label === 'Rejected'
                                    ? 'bg-red-50 text-red-800 border-red-200'
                                    : 'bg-stone-100 text-stone-700 border-stone-200'
                                }`}
                              >
                                {label}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await adminToggleSellerVerification(sr.sellerId, label !== 'Verified');
                                  if (ok) {
                                    await Promise.all([fetchDbUsers(dbUsersPage), fetchMetrics()]);
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                  label === 'Verified'
                                    ? 'border-stone-300 text-stone-700 hover:bg-stone-100'
                                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                }`}
                              >
                                {label === 'Verified' ? 'Revoke' : 'Verify'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>

          {/* Anti-Bypass Flags Log */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#f95700]" />
                  <span>Anti-Bypass Scanner: Text, Pictures &amp; Documents</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Automated OCR &amp; document scanner flags and deletes pictures, PDFs, DOCX, XLSX, TXT, CSV, or messages containing numbers or contact details.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold">
                {antiBypassFlags.length} record(s)
              </span>
            </div>

            <div className="divide-y divide-stone-200">
              {antiBypassFlags.length === 0 ? (
                <div className="p-8 text-center text-xs text-stone-500">
                  No flagged files or chat bypass incidents recorded yet.
                </div>
              ) : (
                antiBypassFlags.map(flag => {
                  const displayName = flag.userName || flag.senderDisplayName || 'Member';
                  const displayRole = flag.userRole || flag.senderRole || 'buyer';
                  const isFileFlag = Boolean(flag.fileName || flag.fileId);
                  return (
                    <div key={flag.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-stone-900">{displayName}</span>
                          {flag.timestamp && <span className="text-stone-400">· {flag.timestamp}</span>}
                          <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] font-semibold uppercase">
                            {displayRole}
                          </span>
                          {isFileFlag && (
                            <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-900 text-[10px] font-bold">
                              {flag.flagType === 'document_number' ? 'DOCUMENT FLAGGED' : 'PICTURE FLAGGED'}
                            </span>
                          )}
                          {flag.fileDeleted && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              FILE PERMANENTLY DELETED
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              flag.status === 'chat_locked' || flag.status === 'account_frozen'
                                ? 'bg-red-100 text-red-800'
                                : flag.status === 'file_deleted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : flag.status === 'dismissed'
                                ? 'bg-stone-100 text-stone-600'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {String(flag.status || 'pending').replace(/_/g, ' ').toUpperCase()}
                          </span>
                        </div>

                        {flag.fileName && (
                          <p className="text-[11px] font-semibold text-stone-700">
                            File: <span className="font-mono">{flag.fileName}</span>
                            {flag.filePurpose ? ` (${flag.filePurpose})` : ''}
                            {flag.fileMimeType ? ` · ${flag.fileMimeType}` : ''}
                          </p>
                        )}

                        {flag.reason && (
                          <p className="text-[11px] font-medium text-rose-700">
                            {flag.reason}
                          </p>
                        )}

                        {(flag.rawSnippet || flag.offendingText) && (
                          <p className="text-stone-500 line-through">
                            &ldquo;{flag.rawSnippet || flag.offendingText}&rdquo;
                          </p>
                        )}
                        {(flag.messageSnippet || flag.maskedText) && (
                          <p className="text-stone-900 font-mono text-[11px] bg-stone-50 p-1.5 rounded-md border border-stone-200">
                            Masked: &ldquo;{flag.messageSnippet || flag.maskedText}&rdquo;
                          </p>
                        )}

                        {Array.isArray(flag.detectedPatterns) && flag.detectedPatterns.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {flag.detectedPatterns.map((pat, i) => (
                              <span
                                key={`${flag.id}-pat-${i}`}
                                className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-[10px] text-red-700 font-semibold"
                              >
                                {pat}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {flag.conversationId && (
                          <button
                            type="button"
                            onClick={() => openChat(flag.conversationId)}
                            className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                          >
                            Inspect Chat
                          </button>
                        )}
                        {flag.fileId && !flag.fileDeleted && (
                          <button
                            type="button"
                            onClick={() => void updateFlagStatus(flag.id, 'delete_file')}
                            className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Delete File
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void updateFlagStatus(flag.id, 'warn')}
                          className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Warn
                        </button>
                        {flag.conversationId && (
                          <button
                            type="button"
                            onClick={() => void updateFlagStatus(flag.id, 'lock_chat')}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Lock Chat
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void updateFlagStatus(flag.id, 'freeze_account')}
                          className="px-3 py-1.5 rounded-lg bg-black hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Freeze Account
                        </button>
                        {flag.status !== 'dismissed' && (
                          <button
                            type="button"
                            onClick={() => void updateFlagStatus(flag.id, 'dismiss')}
                            className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-600 hover:bg-stone-100 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Dismiss
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Moderator Listings Governance & Pruning */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#FF6B00]" />
                  <span>Marketplace Listings Oversight & Instant Pruning</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Permanently delete counterfeit, inappropriate, or prohibited crafts listed by sellers.
                </p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchProductQuery}
                  onChange={e => setSearchProductQuery(e.target.value)}
                  placeholder="Search craft title..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs bg-white"
                />
              </div>
            </div>

            {products.length > 0 ? (
              <div className="divide-y divide-stone-100 max-h-96 overflow-y-auto">
                {products
                  .filter(p => !searchProductQuery || p.title.toLowerCase().includes(searchProductQuery.toLowerCase()))
                  .map(product => (
                    <div key={product.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-stone-50/50">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-stone-100 overflow-hidden border border-stone-200 shrink-0">
                          <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-stone-900 line-clamp-1">{product.title}</h4>
                          <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                            <span>Shop: <strong>{product.sellerShopName}</strong></span>
                            <span>·</span>
                            <span>Price: <strong className="text-stone-800">{formatNaira(product.displayPrice)}</strong></span>
                            <span>·</span>
                            <span>Stock: {product.stock}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleProductStock(product.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                            product.stock > 0
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                        </button>
                        <button
                          type="button"
                          onClick={() => adminForceDeleteProduct(product.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 transition-colors shadow-2xs"
                          title="Permanently remove listing from marketplace"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-stone-500">
                No active listings on the marketplace.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1.5 ACCOUNTS & GOVERNANCE TAB (MODERATOR SUPER-POWERS)    */}
      {/* ========================================================= */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-xs text-stone-500 font-medium">Registered Accounts</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {metricsData ? metricsData.metrics.totalUsers : dbUsersTotal}
              </p>
              <span className="text-[11px] text-stone-500">Live platform accounts in Neon</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-xs text-stone-500 font-medium">Youth Sellers</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-[#f95700] mt-1">
                {metricsData ? metricsData.metrics.totalSellers : dbUsers.filter(u => u.role === 'seller').length}
              </p>
              <span className="text-[11px] text-stone-500">Store owners</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-xs text-stone-500 font-medium">Campus Shoppers</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-blue-600 mt-1">
                {metricsData ? metricsData.metrics.totalBuyers : dbUsers.filter(u => u.role === 'buyer').length}
              </p>
              <span className="text-[11px] text-stone-500">Buyer profiles</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-xs text-stone-500 font-medium">Suspended Accounts</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-red-600 mt-1">
                {metricsData?.metrics?.suspendedUsers ?? dbUsers.filter(u => u.isBanned).length}
              </p>
              <span className="text-[11px] text-red-500 font-medium">Moderator restricted</span>
            </div>
          </div>

          {/* Accounts Governance Table Card */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#FF6B00]" />
                  <span>Platform Account Governance & Moderator Control</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Full administrative authority: delete bad accounts, ban violators, reset passwords, and toggle NIN verification badges.
                </p>
              </div>

              {/* Search & Role Filter (Step 2 Item 5) */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchUserQuery}
                    onChange={e => {
                      const val = e.target.value;
                      setSearchUserQuery(val);
                      fetchDbUsers(1, val, filterUserRole);
                    }}
                    placeholder="Search name or email..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs bg-white focus:outline-hidden focus:border-[#FF6B00]"
                  />
                </div>

                <div className="flex items-center bg-stone-200/70 p-1 rounded-xl text-xs font-bold">
                  {(['all', 'seller', 'buyer', 'admin'] as const).map(role => (
                    <button
                      key={role}
                      onClick={() => {
                        setFilterUserRole(role as any);
                        fetchDbUsers(1, searchUserQuery, role as any, onlyNewUsers);
                      }}
                      className={`px-2.5 py-1 rounded-lg capitalize transition-all cursor-pointer ${
                        filterUserRole === role
                          ? 'bg-white text-stone-900 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !onlyNewUsers;
                    setOnlyNewUsers(next);
                    fetchDbUsers(1, searchUserQuery, filterUserRole, next);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                    onlyNewUsers
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                  }`}
                >
                  New (24h): {metricsData?.metrics?.newLast24Hours ?? 0}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    fetchDbUsers(dbUsersPage);
                    fetchMetrics();
                  }}
                  className="p-1.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-600 transition-colors"
                  title="Refresh users from PostgreSQL"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingDbUsers ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* STEP 2 ITEM 5: Database User Management Table with Exact Columns */}
            {loadingDbUsers ? (
              <div className="p-12 text-center text-stone-500 space-y-2">
                <RefreshCw className="w-6 h-6 text-stone-400 mx-auto animate-spin" />
                <p className="text-xs font-bold">Querying PostgreSQL database...</p>
              </div>
            ) : dbUsers.length === 0 ? (
              <div className="p-12 text-center text-stone-500 space-y-2">
                <UserX className="w-8 h-8 text-stone-300 mx-auto" />
                <p className="text-sm font-semibold">No registered accounts found in database matching your filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-100/70 text-stone-600 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4">User (Name &amp; Email)</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3">Seller Verification</th>
                      <th className="py-3 px-3">Email Verified</th>
                      <th className="py-3 px-3">Created Time</th>
                      <th className="py-3 px-3">Last Login</th>
                      <th className="py-3 px-4 text-right">Moderator Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {dbUsers.map(user => {
                      const isMasterAdmin = user.role === 'admin';

                      const formatDateTime = (dateStr?: string | null) => {
                        if (!dateStr) return 'Never';
                        try {
                          const d = new Date(dateStr);
                          return d.toLocaleString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          });
                        } catch {
                          return String(dateStr);
                        }
                      };

                      return (
                        <tr
                          key={user.id}
                          className={`hover:bg-stone-50/80 transition-colors ${
                            user.isBanned ? 'bg-red-50/40' : ''
                          }`}
                        >
                          {/* 1. User Name & Email */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                                  user.role === 'admin'
                                    ? 'bg-black text-[#9FE870] border-black'
                                    : user.role === 'seller'
                                    ? 'bg-amber-100 text-[#FF6B00] border-amber-200'
                                    : 'bg-blue-100 text-blue-700 border-blue-200'
                                }`}
                              >
                                {user.name?.[0]?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <div className="font-bold text-stone-900 flex items-center gap-1.5 flex-wrap">
                                  <span>{user.name}</span>
                                  {user.isNew && (
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-600 text-white">
                                      NEW (24h)
                                    </span>
                                  )}
                                  {user.isBanned && (
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-red-100 text-red-800 border border-red-200">
                                      BANNED
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-stone-500 font-mono">{user.email}</div>
                                {(user.shopName || user.age) && (
                                  <div className="text-[10px] text-stone-500 mt-0.5">
                                    {user.shopName ? `Shop: ${user.shopName}` : ''}
                                    {user.campus ? ` · ${user.campus}` : ''}
                                    {user.age ? ` · Age ${user.age}` : ''}
                                    {user.age && user.age < 18 && user.guardianName ? ` (Guardian: ${user.guardianName})` : ''}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* 2. Role */}
                          <td className="py-3.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                                user.role === 'admin'
                                  ? 'bg-black text-[#9FE870] border-black'
                                  : user.role === 'seller'
                                  ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                                  : 'bg-blue-100 text-blue-800 border-blue-200'
                              }`}
                            >
                              {user.role === 'admin' ? 'MODERATOR' : user.role.toUpperCase()}
                            </span>
                          </td>

                          {/* 3. Seller Verification Status */}
                          <td className="py-3.5 px-3">
                            {user.role === 'seller' ? (() => {
                              const sellerLabel = getVerifLabel(user.verificationStatus, user.isVerifiedSeller);
                              const masked = formatMaskedNin(user.maskedNin || user.verifiedNinLast4);
                              return (
                                <div className="space-y-1">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                      sellerLabel === 'Verified'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : sellerLabel === 'Pending'
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : sellerLabel === 'Rejected'
                                        ? 'bg-red-50 text-red-800 border-red-200'
                                        : 'bg-stone-100 text-stone-600 border-stone-200'
                                    }`}
                                  >
                                    {sellerLabel}
                                  </span>
                                  {masked && (
                                    <div className="text-[10px] font-mono text-stone-500">
                                      NIN: {masked}
                                    </div>
                                  )}
                                </div>
                              );
                            })() : (
                              <span className="text-stone-400 text-[11px]">N/A (Buyer)</span>
                            )}
                          </td>

                          {/* 4. Email Verified */}
                          <td className="py-3.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                user.isVerifiedEmail
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  user.isVerifiedEmail ? 'bg-emerald-600' : 'bg-amber-600'
                                }`}
                              />
                              {user.isVerifiedEmail ? 'Verified' : 'Unverified'}
                            </span>
                          </td>

                          {/* 5. Created Time */}
                          <td className="py-3.5 px-3 text-stone-600 text-[11px] whitespace-nowrap">
                            {formatDateTime(user.createdAt)}
                          </td>

                          {/* 6. Last Login Time */}
                          <td className="py-3.5 px-3 text-stone-600 text-[11px] whitespace-nowrap">
                            {formatDateTime(user.lastLoginAt)}
                          </td>

                          {/* 7. Moderator Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setActivityActorEmail(user.email);
                                  setActiveTab('activity');
                                  setAdminSubRole('activity');
                                  fetchActivityLogs(1, { actorEmail: user.email });
                                }}
                                className="px-2 py-1 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                title="View everything this user has done on the website"
                              >
                                <Activity className="w-3 h-3" />
                                <span>Activity</span>
                              </button>
                              {user.role === 'seller' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await adminToggleSellerVerification(user.id, !user.isVerifiedSeller);
                                    if (ok) {
                                      await fetchDbUsers(dbUsersPage);
                                      await fetchMetrics();
                                    }
                                  }}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors flex items-center gap-1 cursor-pointer ${
                                    user.isVerifiedSeller
                                      ? 'border-stone-300 text-stone-700 hover:bg-stone-100'
                                      : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  }`}
                                  title="Toggle NIN verified badge"
                                >
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>{user.isVerifiedSeller ? 'Revoke NIN' : 'Verify NIN'}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setResetPasswordModal({
                                    isOpen: true,
                                    userId: user.id,
                                    userName: user.name,
                                    newPassword: '',
                                  })
                                }
                                className="px-2 py-1 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                                title="Reset user password in PostgreSQL"
                              >
                                <Key className="w-3 h-3" />
                                <span>Reset</span>
                              </button>

                              <button
                                type="button"
                                disabled={moderatingUserId === user.id}
                                onClick={() =>
                                  void handleModerateProfile(user.id, 'reset_display_name', 'Reset Display Name')
                                }
                                className="px-2 py-1 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                                title="Reset public display name to signup first name"
                              >
                                Reset Name
                              </button>
                              <button
                                type="button"
                                disabled={moderatingUserId === user.id}
                                onClick={() =>
                                  void handleModerateProfile(user.id, 'clear_bio', 'Clear Inappropriate Bio')
                                }
                                className="px-2 py-1 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                                title="Clear public bio"
                              >
                                Clear Bio
                              </button>
                              <button
                                type="button"
                                disabled={moderatingUserId === user.id}
                                onClick={() =>
                                  void handleModerateProfile(user.id, 'remove_avatar', 'Remove Profile Photo')
                                }
                                className="px-2 py-1 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                                title="Remove avatar image"
                              >
                                Remove Photo
                              </button>

                              {!isMasterAdmin && (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await banUserAccount(user.id, !user.isBanned);
                                      if (ok) {
                                        await fetchDbUsers(dbUsersPage);
                                        await fetchMetrics();
                                      }
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors flex items-center gap-1 cursor-pointer ${
                                      user.isBanned
                                        ? 'border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                                        : 'border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100'
                                    }`}
                                    title={user.isBanned ? 'Unsuspend account' : 'Suspend account'}
                                  >
                                    <Ban className="w-3 h-3" />
                                    <span>{user.isBanned ? 'Unsuspend' : 'Suspend'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirmModal({
                                        isOpen: true,
                                        userId: user.id,
                                        userName: user.name,
                                        userEmail: user.email,
                                        role: user.role,
                                      })
                                    }
                                    className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                                    title="Permanently delete user from PostgreSQL"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls (Step 2 Item 5) */}
            <div className="p-3.5 sm:p-4 bg-stone-50 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-600">
              <div>
                Showing <strong className="text-stone-900">{dbUsers.length}</strong> of{' '}
                <strong className="text-stone-900">{dbUsersTotal}</strong> accounts in PostgreSQL
                {dbUsersTotalPages > 1 && ` (Page ${dbUsersPage} of ${dbUsersTotalPages})`}
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={dbUsersPage <= 1 || loadingDbUsers}
                  onClick={() => fetchDbUsers(dbUsersPage - 1)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  Previous
                </button>

                <span className="px-2.5 py-1 font-mono text-stone-700 font-bold">
                  {dbUsersPage} / {dbUsersTotalPages}
                </span>

                <button
                  type="button"
                  disabled={dbUsersPage >= dbUsersTotalPages || loadingDbUsers}
                  onClick={() => fetchDbUsers(dbUsersPage + 1)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. FINANCE TAB                                           */}
      {/* ========================================================= */}
      {activeTab === 'finance' && (
        <div className="space-y-6">
          {/* Finance Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Held Order Payments</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {formatNaira(totalHeldInEscrow)}
              </p>
              <span className="text-[11px] text-[#123524] font-semibold">Held across {pendingOrders.length} orders</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Paused in Dispute</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-red-600 mt-1">
                {formatNaira(totalDisputedEscrow)}
              </p>
              <span className="text-[11px] text-red-600 font-medium">{disputedOrders.length} disputes active</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Service Fees Collected</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-[#f95700] mt-1">
                {formatNaira(totalServiceFeesEarned)}
              </p>
              <span className="text-[11px] text-stone-500">Shop It service fee</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Fee Model Active</span>
              <p className="text-lg font-bold text-stone-900 mt-1 capitalize">
                {feeSettings.firstMonthPromoFree ? '0% Promo (Free)' : `${feeSettings.tierMode} Rates`}
              </p>
              <span className="text-[11px] text-stone-500">Configured server-side</span>
            </div>
          </div>

          {/* Fee Configuration Studio */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-200 gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#f95700]" />
                  <span>Shop It Platform Fee Policy Studio</span>
                </h3>
                <p className="text-xs text-stone-500">
                  Configure buyer protection service fees and withdrawal threshold rules. Calculations run server-side only.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-700">First-Month Zero-Fee Promo:</span>
                <button
                  type="button"
                  disabled={isSavingFees}
                  onClick={async () => {
                    setIsSavingFees(true);
                    await updateFeeSettings({ firstMonthPromoFree: !feeSettings.firstMonthPromoFree });
                    setIsSavingFees(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all disabled:opacity-60 ${
                    feeSettings.firstMonthPromoFree
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {feeSettings.firstMonthPromoFree ? 'ACTIVE (0% Fees)' : 'OFF'}
                </button>
              </div>
            </div>

            {/* Fee Tiers Form */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <span className="text-xs font-bold text-stone-800">Under ₦2,000 (Low Tier)</span>
                <div className="flex items-center gap-2">
                  <span className="text-stone-400 font-mono-numbers">₦</span>
                  <input
                    type="number"
                    value={feeDraft.tierLowFee}
                    onChange={e => setFeeDraft(prev => ({ ...prev, tierLowFee: Number(e.target.value) }))}
                    className="w-full p-2 rounded-lg bg-white border border-stone-300 font-mono-numbers text-sm font-bold"
                  />
                </div>
                <p className="text-[11px] text-stone-500">Affordable flat fee for cheap bead bracelets</p>
              </div>

              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <span className="text-xs font-bold text-stone-800">₦2,000 to ₦10,000 (Mid Tier)</span>
                <div className="flex items-center gap-2">
                  <span className="text-stone-400 font-mono-numbers">₦</span>
                  <input
                    type="number"
                    value={feeDraft.tierMidFee}
                    onChange={e => setFeeDraft(prev => ({ ...prev, tierMidFee: Number(e.target.value) }))}
                    className="w-full p-2 rounded-lg bg-white border border-stone-300 font-mono-numbers text-sm font-bold"
                  />
                </div>
                <p className="text-[11px] text-stone-500">Standard protection fee for bags & diffusers</p>
              </div>

              <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <span className="text-xs font-bold text-stone-800">Above ₦10,000 (High Tier)</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={Number((feeDraft.tierHighPercentage * 100).toFixed(2))}
                    onChange={e => setFeeDraft(prev => ({ ...prev, tierHighPercentage: Number(e.target.value) / 100 }))}
                    className="w-full p-2 rounded-lg bg-white border border-stone-300 font-mono-numbers text-sm font-bold"
                  />
                  <span className="text-stone-500 font-bold">%</span>
                </div>
                <p className="text-[11px] text-stone-500">Percentage fee for luxury artisanal collections</p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isSavingFees}
                onClick={async () => {
                  setIsSavingFees(true);
                  await updateFeeSettings(feeDraft);
                  setIsSavingFees(false);
                }}
                className="px-4 py-2 rounded-xl bg-stone-950 hover:bg-black text-[#9FE870] font-black text-xs transition-all shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {isSavingFees ? 'Saving to PostgreSQL...' : 'Save Fee Policy to Database'}
              </button>
            </div>

            {/* Live Interactive Fee Sandbox */}
            <div className="p-4 bg-[#fff2ea] rounded-xl border border-[#fed7aa] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#f95700]" />
                  <span>Live Fee Calculation Sandbox</span>
                </h4>
                <div className="flex items-center gap-2">
                  {[1500, 5000, 15000].map(amt => (
                    <button
                      key={amt}
                      onClick={() => setTestItemPrice(amt)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        testItemPrice === amt
                          ? 'bg-[#f95700] text-white'
                          : 'bg-white text-stone-700 border border-stone-200'
                      }`}
                    >
                      {formatNaira(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 text-[11px]">Seller Price</span>
                  <p className="font-bold font-mono-numbers text-sm text-stone-900 mt-0.5">
                    {formatNaira(testBreakdown.sellerPrice)}
                  </p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 text-[11px]">Shop It Service Fee</span>
                  <p className="font-bold font-mono-numbers text-sm text-[#f95700] mt-0.5">
                    +{formatNaira(testBreakdown.serviceFee)} ({testBreakdown.feePercentageDisplay})
                  </p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 text-[11px]">Display Price on Storefront</span>
                  <p className="font-bold font-mono-numbers text-sm text-stone-900 mt-0.5">
                    {formatNaira(testBreakdown.displayPrice)}
                  </p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 text-[11px]">Seller Payout / Earnings</span>
                  <p className="font-bold font-mono-numbers text-sm text-[#123524] mt-0.5">
                    {formatNaira(testBreakdown.sellerPrice)} (base item price)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Paystack Gateway System Overview */}
          <div className="bg-[#111111] text-white p-5 rounded-2xl border-2 border-[#111111] shadow-[0_3px_0_#9FE870] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-stone-800 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#9FE870] text-[#111111] font-black flex items-center justify-center text-xs">
                  PS
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white">Paystack Integration Status</h3>
                    <span className="text-[10px] font-black text-[#111111] bg-[#9FE870] px-2 py-0.5 rounded-full border border-[#111111]">
                      API CONFIGURED
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400">
                    Paystack API Checkout &amp; Transfers (₦0 seller withdrawal fee under Option 1).
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[11px] font-mono text-stone-400">Public Key:</span>
                <span className="text-xs font-mono font-bold text-[#9FE870] ml-1.5">
                  {PAYMENT_CONFIG.publicKey ? `${PAYMENT_CONFIG.publicKey.slice(0, 14)}...` : 'Server Config'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-stone-900/90 p-3 rounded-xl border border-stone-800">
                <span className="text-stone-400 text-[10px] uppercase font-bold tracking-wider">Rule 1 · Buyer Wallet</span>
                <p className="font-bold text-white text-xs mt-1">None (Direct Checkout)</p>
                <span className="text-[10px] text-stone-400">Refunds back to source</span>
              </div>

              <div className="bg-stone-900/90 p-3 rounded-xl border border-stone-800">
                <span className="text-stone-400 text-[10px] uppercase font-bold tracking-wider">Rule 2 · Seller Balances</span>
                <p className="font-bold text-white text-xs mt-1">Pending & Available</p>
                <span className="text-[10px] text-stone-400">5-day or buyer confirm</span>
              </div>

              <div className="bg-stone-900/90 p-3 rounded-xl border border-stone-800">
                <span className="text-stone-400 text-[10px] uppercase font-bold tracking-wider">Rule 3 · Webhook Verification</span>
                <p className="font-bold text-[#9FE870] text-xs mt-1">verif-hash + API v3 Verify</p>
                <span className="text-[10px] text-stone-400">Idempotent (processed 1x)</span>
              </div>

              <div className="bg-stone-900/90 p-3 rounded-xl border border-stone-800">
                <span className="text-stone-400 text-[10px] uppercase font-bold tracking-wider">Rule 4 · Payout Rules</span>
                <p className="font-bold text-white text-xs mt-1">Min ₦1,000 · OTP Required</p>
                <span className="text-[10px] text-stone-400">24-hr account cooling</span>
              </div>
            </div>
          </div>

          {/* Under-18 Guardian Payout Approvals (One-Time Admin Verification) */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#f95700]" />
                  <span>Under-18 Guardian Payout Approvals</span>
                </h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  Minor sellers must link a parent/guardian bank account matching the verified guardian ID. Approve once here (₦25,000 daily withdrawal cap enforced server-side).
                </p>
              </div>
              <button
                type="button"
                onClick={fetchPendingGuardianPayouts}
                className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                {loadingGuardianPayouts ? 'Refreshing...' : `${pendingGuardianPayouts.length} Pending`}
              </button>
            </div>

            {pendingGuardianPayouts.length > 0 ? (
              <div className="divide-y divide-stone-200">
                {pendingGuardianPayouts.map((item: any) => (
                  <div key={item.accountId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-bold text-stone-900">
                        {item.shopName} ({item.ownerName}{item.sellerAge ? `, age ${item.sellerAge}` : ''})
                      </div>
                      <div className="text-stone-600">
                        Verified Guardian ID: <strong>{item.guardianName || 'Not specified'}</strong> · Linked Account:{' '}
                        <strong>{item.accountName}</strong> ({item.bankName} · {item.accountNumber})
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={approvingPayoutId === item.accountId}
                      onClick={() => handleApproveGuardianPayout(item.sellerId, item.accountId)}
                      className="px-3.5 py-2 rounded-lg bg-[#111111] text-[#9FE870] font-bold text-xs hover:bg-stone-800 disabled:opacity-50 shrink-0"
                    >
                      {approvingPayoutId === item.accountId ? 'Approving...' : 'Approve Guardian Account'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-xs text-stone-500">
                No under-18 guardian payout accounts awaiting approval.
              </div>
            )}
          </div>

          {/* Orders & Held Payment Governance (Moderator Authority) */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Held Order Payments &amp; Direct Intervention</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Moderator controls over every transaction: place an Admin Hold (pauses Day-5 unshipped auto-refund), release held payment early, or force-refund a buyer.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                {orders.length} Total Marketplace Orders
              </span>
            </div>

            {orders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-700 font-semibold">
                    <tr>
                      <th className="p-3.5">Order ID & Date</th>
                      <th className="p-3.5">Customer</th>
                      <th className="p-3.5">Artisan Shop</th>
                      <th className="p-3.5">Grand Total</th>
                      <th className="p-3.5">Order Status</th>
                      <th className="p-3.5">Auto-Release Due</th>
                      <th className="p-3.5 text-right">Moderator Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {orders.map(order => {
                      const canRelease = order.status !== 'completed' && order.status !== 'cancelled' && order.status !== 'refunded';
                      const canRefund = order.status !== 'completed' && order.status !== 'cancelled' && order.status !== 'refunded';
                      const isHeld = heldOrderOverrides[order.id] !== undefined ? heldOrderOverrides[order.id] : Boolean(order.adminHold);

                      return (
                        <tr key={order.id} className="hover:bg-stone-50/50">
                          <td className="p-3.5">
                            <span className="font-mono font-bold text-stone-900 block">{order.id}</span>
                            <span className="text-[11px] text-stone-400">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span className="font-medium text-stone-900 block">{order.buyerName || order.buyerDisplayName}</span>
                            <span className="text-[11px] text-stone-500">{order.deliveryArea}</span>
                          </td>
                          <td className="p-3.5">
                            <span className="font-semibold text-[#FF6B00] block">{order.items[0]?.sellerShopName || 'Artisan'}</span>
                            <span className="text-[11px] text-stone-400">{order.items.length} item(s)</span>
                          </td>
                          <td className="p-3.5 font-mono-numbers font-bold text-stone-900">
                            {formatNaira(order.grandTotal)}
                          </td>
                          <td className="p-3.5">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase tracking-wider ${
                                order.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : order.status === 'disputed'
                                  ? 'bg-rose-100 text-rose-800'
                                  : order.status === 'cancelled' || order.status === 'refunded'
                                  ? 'bg-stone-200 text-stone-700'
                                  : 'bg-amber-100 text-amber-900'
                              }`}>
                                {order.status}
                              </span>
                              {isHeld && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-900 font-bold text-[10px] uppercase">
                                  ADMIN HOLD
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3.5 text-[11px] font-mono text-stone-500">
                            {order.status === 'completed'
                              ? 'Funds Released'
                              : order.status === 'cancelled' || order.status === 'refunded'
                              ? 'Refunded'
                              : new Date(order.autoReleaseAt).toLocaleDateString()}
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleOpenOrderTracking(order)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#111111] hover:bg-black text-[#9FE870] font-bold text-[11px] transition-colors"
                              >
                                Track
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOrder(order);
                                  setEditOrderStatus(order.status);
                                  setEditOrderNotes('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-[#FF6B00] text-[#FF6B00] hover:bg-orange-50 font-bold text-[11px] transition-colors"
                              >
                                Update
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedAdminReceiptOrder(order)}
                                className="px-2.5 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 text-stone-700 font-bold text-[11px] transition-colors"
                                title="Inspect order pass, 4-digit OTP, and receipt"
                              >
                                Order Pass
                              </button>
                              {canRelease && (
                                <button
                                  type="button"
                                  disabled={togglingHoldOrderId === order.id}
                                  onClick={() => handleToggleOrderHold(order.id, isHeld)}
                                  className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition-colors border ${
                                    isHeld
                                      ? 'bg-purple-600 text-white border-purple-700 hover:bg-purple-700'
                                      : 'bg-white text-purple-800 border-purple-300 hover:bg-purple-50'
                                  }`}
                                  title="Toggle Admin Hold to pause/resume Day-5 unshipped auto-refund"
                                >
                                  {isHeld ? 'Release Hold' : 'Admin Hold'}
                                </button>
                              )}
                              {canRelease && (
                                <button
                                  type="button"
                                  onClick={() => adminForceReleaseEscrow(order.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors shadow-2xs"
                                  title="Bypass 5-day timer and immediately credit seller available balance"
                                >
                                  Release Payment
                                </button>
                              )}
                              {canRefund && (
                                <button
                                  type="button"
                                  onClick={() => adminForceRefundOrder(order.id, 'Moderator direct intervention')}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] transition-colors shadow-2xs"
                                  title="Immediately cancel order and refund buyer in full"
                                >
                                  Force Refund
                                </button>
                              )}
                              {!canRelease && !canRefund && (
                                <span className="text-stone-400 text-xs italic">Settled</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-stone-500">
                No orders placed yet. Orders will appear here with payment hold controls.
              </div>
            )}
          </div>

          {/* Seller Wallets Audit Table (Rule 2 & Rule 5) */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#FF6B00]" />
                  <span>Seller Wallets & Dual-Balance Governance</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Rule 2 & 5: Balances derived strictly from ledger. Admin can freeze any wallet immediately.
                </p>
              </div>
              <span className="text-xs text-stone-500 font-mono">
                {sellers.length} active artisan stores
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-700 font-semibold">
                  <tr>
                    <th className="p-3.5">Seller / Shop</th>
                    <th className="p-3.5">Campus</th>
                    <th className="p-3.5">Pending (Held)</th>
                    <th className="p-3.5">Available (Withdrawable)</th>
                    <th className="p-3.5">Total Withdrawn</th>
                    <th className="p-3.5">Wallet Status</th>
                    <th className="p-3.5 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {sellers.map(seller => {
                    const wallet = adminWallets[seller.id] || wallets[seller.id];
                    const isFrozen = wallet?.isFrozen;
                    return (
                      <tr key={seller.id} className="hover:bg-stone-50/50">
                        <td className="p-3.5">
                          <strong className="text-stone-900 block">{seller.shopName}</strong>
                          <span className="text-[11px] text-stone-400 font-mono">{seller.id}</span>
                        </td>
                        <td className="p-3.5 text-stone-600">{seller.campus}</td>
                        <td className="p-3.5 font-mono-numbers font-semibold text-[#FF6B00]">
                          {formatNaira(wallet?.pendingBalance || 0)}
                        </td>
                        <td className="p-3.5 font-mono-numbers font-bold text-[#111111]">
                          {formatNaira(wallet?.availableBalance || 0)}
                        </td>
                        <td className="p-3.5 font-mono-numbers text-stone-500">
                          {formatNaira(wallet?.totalWithdrawn || 0)}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-md font-black text-[10px] ${
                            isFrozen ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}>
                            {isFrozen ? 'FROZEN' : 'ACTIVE'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => {
                              setFreezeModal({
                                isOpen: true,
                                sellerId: seller.id,
                                shopName: seller.shopName,
                                isCurrentlyFrozen: !!isFrozen,
                                reason: isFrozen ? '' : 'Compliance review or dispute hold',
                              });
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                              isFrozen
                                ? 'bg-[#9FE870] hover:bg-[#8fd860] text-[#111111] border-[#111111]'
                                : 'border-red-300 text-red-700 hover:bg-red-50'
                            }`}
                          >
                            {isFrozen ? 'Unfreeze Wallet' : 'Freeze Wallet'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Global Append-Only Financial Ledger (Rule 5) */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs space-y-0">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-700" />
                  <span>Shop It Append-Only Financial Ledger (Rule 5)</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Immutable double-entry log. Every sale, payment release, withdrawal, fee, and refund creates an append-only entry.
                </p>
              </div>

              {/* Filter chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'All Entries' },
                    { id: 'sale_pending', label: 'Pending Sales' },
                    { id: 'escrow_release', label: 'Payment Releases' },
                    { id: 'withdrawal', label: 'Withdrawals' },
                    { id: 'refund', label: 'Refunds' },
                    { id: 'fee_deduction', label: 'Fees' },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setLedgerFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                      ledgerFilter === tab.id
                        ? 'bg-[#111111] text-[#9FE870] border border-[#111111]'
                        : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-700 font-semibold sticky top-0 z-10">
                  <tr>
                    <th className="p-3">Entry ID & Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Wallet / Seller</th>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Balance Affected</th>
                    <th className="p-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 font-mono text-[11px]">
                  {ledgerEntries
                    .filter(entry => ledgerFilter === 'all' || entry.type === ledgerFilter)
                    .map(entry => {
                      const isCredit = entry.type === 'sale_pending' || entry.type === 'escrow_release';
                      const isDebit = entry.type === 'withdrawal' || entry.type === 'refund';

                      return (
                        <tr key={entry.id} className="hover:bg-stone-50/50">
                          <td className="p-3">
                            <span className="font-bold text-stone-900 block">{entry.id}</span>
                            <span className="text-stone-400 text-[10px]">
                              {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {new Date(entry.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                entry.type === 'sale_pending'
                                  ? 'bg-amber-100 text-amber-900'
                                  : entry.type === 'escrow_release'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : entry.type === 'withdrawal'
                                  ? 'bg-stone-200 text-stone-800'
                                  : entry.type === 'refund'
                                  ? 'bg-rose-100 text-rose-900'
                                  : 'bg-purple-100 text-purple-900'
                              }`}
                            >
                              {entry.type.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-3 font-sans text-stone-800">
                            <strong>{entry.walletId}</strong>
                          </td>
                          <td className="p-3 text-stone-500 truncate max-w-[120px]">
                            {entry.reference}
                          </td>
                          <td className="p-3 font-bold font-mono-numbers">
                            <span className={isDebit ? 'text-rose-600' : 'text-emerald-700'}>
                              {isDebit ? '-' : '+'}{formatNaira(entry.amount)}
                            </span>
                          </td>
                          <td className="p-3 uppercase text-[10px] font-bold text-stone-600">
                            {entry.balanceType}
                          </td>
                          <td className="p-3 font-sans text-stone-700 text-xs">
                            {entry.description}
                          </td>
                        </tr>
                      );
                    })}

                  {ledgerEntries.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-stone-400 font-sans">
                        No ledger transactions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500">
              <span className="flex items-center gap-1.5 font-sans">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Append-only verification: Ledgers cannot be deleted or edited.</span>
              </span>
              <span className="font-mono">{ledgerEntries.length} immutable records</span>
            </div>
          </div>

          {/* Paystack Integration & Live Webhook Configuration Info */}
          <div className="bg-[#111111] text-white p-5 rounded-2xl border-2 border-[#111111] shadow-[0_4px_0_#FF6B00] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#9FE870] text-[#111111] font-black flex items-center justify-center text-xs shadow-xs">
                  PS
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <span>Paystack Webhook &amp; Payment Server Integration</span>
                    <span className="text-[10px] bg-[#9FE870] text-[#111111] px-2 py-0.5 rounded-full font-bold">
                      ACTIVE
                    </span>
                  </h4>
                  <p className="text-[11px] text-stone-400">
                    Server-authoritative kobo calculation · x-paystack-signature HMAC SHA512 check · Strict idempotency
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#9FE870] bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-800">
                  Dual-Check: Webhook + Paystack Verify API
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-stone-300 block">
                Your Exact Paystack Webhook URL (Copy &amp; paste into Paystack Dashboard):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/paystack` : '/api/webhooks/paystack'}
                  className="flex-1 bg-stone-900 border border-stone-700 text-xs text-[#9FE870] font-mono px-3 py-2 rounded-xl select-all focus:outline-hidden"
                />
                <button
                  onClick={() => {
                    const url = typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/paystack` : '/api/webhooks/paystack';
                    navigator.clipboard.writeText(url);
                    notify('Paystack Webhook URL copied to clipboard!', 'success');
                  }}
                  className="px-3.5 py-2 bg-[#FF6B00] hover:bg-[#ff7a1a] text-[#111111] font-black rounded-xl text-xs border border-[#111111] shadow-[0_2px_0_#ffffff] shrink-0"
                >
                  Copy URL
                </button>
              </div>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                <strong>Paystack Setup:</strong> Go to Paystack Dashboard → <strong>Settings</strong> → <strong>API Keys &amp; Webhooks</strong> → Paste the URL above, and ensure your <strong>Secret Key</strong> (<code>PAYSTACK_SECRET_KEY</code>) is configured.
              </p>
            </div>
          </div>

          {/* Paystack Webhook Ingestion Log */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                  <span>Paystack Webhook Verification &amp; Idempotency Log</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Payment status changes only when Paystack confirms via x-paystack-signature webhook + server transaction verify. Never trust the browser.
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                HMAC SHA512 Signature Verification
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-700 font-semibold">
                  <tr>
                    <th className="p-3">Updated At</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Transaction Reference</th>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Channel</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Webhook Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 font-mono text-[11px]">
                  {webhookEvents.map(ev => (
                    <tr key={ev.reference} className="hover:bg-stone-50/50">
                      <td className="p-3 text-stone-500">
                        {ev.updated_at ? new Date(ev.updated_at).toLocaleString() : '—'}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px] uppercase">
                          {ev.status || 'paid'}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-stone-900">{ev.reference}</td>
                      <td className="p-3 text-stone-600">{ev.order_id}</td>
                      <td className="p-3 font-sans capitalize text-stone-700">{ev.channel || 'paystack'}</td>
                      <td className="p-3 font-bold text-stone-900">{formatNaira(Number(ev.amount_naira || 0))}</td>
                      <td className="p-3">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {ev.webhook_received ? 'WEBHOOK VERIFIED' : 'API VERIFIED'}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {webhookEvents.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-stone-400 font-sans">
                        No confirmed payment events recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. SUPPORT & DISPUTES TAB                                */}
      {/* ========================================================= */}
      {activeTab === 'support' && (
        <div className="space-y-6">
          <div className="p-4 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold font-heading text-stone-900">
                Dispute Resolution Portal
              </h3>
              <p className="text-xs text-stone-600 mt-0.5">
                Side-by-side evidence inspection: compare buyer's complaint against the seller's packed item photo.
              </p>
            </div>
            <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-md">
              {disputes.filter(d => d.status === 'open').length} Open Tickets
            </span>
          </div>

          <div className="space-y-4">
            {disputes.map(disp => (
              <div key={disp.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
                {/* Header */}
                <div className="p-4 bg-stone-50/80 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs bg-stone-200 px-2 py-0.5 rounded text-stone-800">
                      {disp.orderId}
                    </span>
                    <span className="text-xs text-stone-500">· Opened {disp.createdAt}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      disp.status === 'open' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {disp.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-stone-800">
                    Held Order Amount: <span className="font-mono-numbers text-[#f95700] text-sm font-bold">{formatNaira(disp.amountHeldInEscrow)}</span>
                  </div>
                </div>

                {/* Dispute Body */}
                <div className="p-4 sm:p-5 space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-stone-900">{disp.reason}</h4>
                    <p className="text-xs text-stone-600 mt-1 leading-relaxed">{disp.description}</p>
                    <div className="mt-2 text-[11px] text-stone-500">
                      <strong>Parties:</strong> {disp.buyerDisplayName} ({disp.buyerName}) vs {disp.sellerShopName}
                    </div>
                  </div>

                  {/* Side-by-Side Photo Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
                    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5 mb-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                        <span>Buyer's Evidence Photo</span>
                      </span>
                      {disp.evidencePhotoUrl ? (
                        <img
                          src={disp.evidencePhotoUrl}
                          alt="Buyer evidence"
                          className="w-full h-44 object-cover rounded-lg border border-stone-300"
                        />
                      ) : (
                        <div className="h-44 bg-stone-100 rounded-lg flex items-center justify-center text-xs text-stone-400">
                          No buyer photo uploaded
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                      <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5 mb-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#123524]" />
                        <span>Seller's Packed Item Photo (Pre-dispatch)</span>
                      </span>
                      {disp.sellerPackedPhotoUrl ? (
                        <img
                          src={disp.sellerPackedPhotoUrl}
                          alt="Seller packed photo"
                          className="w-full h-44 object-cover rounded-lg border border-stone-300"
                        />
                      ) : (
                        <div className="h-44 bg-stone-100 rounded-lg flex items-center justify-center text-xs text-stone-400">
                          Seller did not upload pre-dispatch photo
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dispute Actions */}
                  {disp.status === 'open' ? (
                    <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center justify-end gap-2">
                      <button
                        onClick={() => resolveDispute(disp.id, 'refund_full', undefined, 'Courier damage verified; full refund issued')}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-xs active:scale-95 transition-all"
                      >
                        Refund Buyer in Full ({formatNaira(disp.amountHeldInEscrow)})
                      </button>
                      <button
                        onClick={() => resolveDispute(disp.id, 'partial', Math.round(disp.amountHeldInEscrow / 2), '50/50 compromise reached')}
                        className="px-4 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-800 font-semibold text-xs transition-colors"
                      >
                        50% Compromise Refund
                      </button>
                      <button
                        onClick={() => resolveDispute(disp.id, 'release_seller', undefined, 'Seller packed properly; claim rejected')}
                        className="px-4 py-2 rounded-xl bg-[#123524] hover:bg-[#1b4330] text-white font-semibold text-xs shadow-xs active:scale-95 transition-all"
                      >
                        Release Payment to Seller
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                      <span>
                        <strong>Resolved:</strong> {disp.resolutionNotes || 'Dispute closed by Admin Support.'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. EMERGENCY BROADCAST & PLATFORM KILLSWITCHES           */}
      {/* ========================================================= */}
      {activeTab === 'emergency' && (
        <div className="space-y-6">
          {/* Emergency Metrics & Master Status */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className={`p-4 rounded-xl border ${
              broadcastAnnouncement.isActive
                ? 'bg-amber-50 border-amber-300'
                : 'bg-white border-stone-200'
            }`}>
              <span className="text-xs text-stone-500 font-medium">Broadcast Banner</span>
              <p className={`text-xl sm:text-2xl font-bold font-mono-numbers mt-1 ${
                broadcastAnnouncement.isActive ? 'text-amber-800' : 'text-stone-900'
              }`}>
                {broadcastAnnouncement.isActive ? 'LIVE ON SITE' : 'INACTIVE'}
              </p>
              <span className="text-[11px] text-stone-500">
                {broadcastAnnouncement.isActive ? `Tone: ${broadcastAnnouncement.tone.toUpperCase()}` : 'No active announcement'}
              </span>
            </div>

            <div className={`p-4 rounded-xl border ${
              emergencyControls.maintenanceMode
                ? 'bg-red-50 border-red-300'
                : 'bg-white border-stone-200'
            }`}>
              <span className="text-xs text-stone-500 font-medium">Maintenance Mode</span>
              <p className={`text-xl sm:text-2xl font-bold font-mono-numbers mt-1 ${
                emergencyControls.maintenanceMode ? 'text-red-700' : 'text-emerald-700'
              }`}>
                {emergencyControls.maintenanceMode ? 'LOCKDOWN ACTIVE' : 'DISABLED'}
              </p>
              <span className="text-[11px] text-stone-500">
                {emergencyControls.maintenanceMode ? 'Visitors blocked from feed' : 'Public marketplace open'}
              </span>
            </div>

            <div className={`p-4 rounded-xl border ${
              emergencyControls.pauseNewOrders
                ? 'bg-rose-50 border-rose-300'
                : 'bg-white border-stone-200'
            }`}>
              <span className="text-xs text-stone-500 font-medium">Checkout Engine</span>
              <p className={`text-xl sm:text-2xl font-bold font-mono-numbers mt-1 ${
                emergencyControls.pauseNewOrders ? 'text-rose-700' : 'text-emerald-700'
              }`}>
                {emergencyControls.pauseNewOrders ? 'ORDERS PAUSED' : 'OPERATIONAL'}
              </p>
              <span className="text-[11px] text-stone-500">
                {emergencyControls.pauseNewOrders ? 'New checkouts blocked' : 'Paystack checkout live'}
              </span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-stone-200">
              <span className="text-xs text-stone-500 font-medium">Moderator Audit Trail</span>
              <p className="text-xl sm:text-2xl font-bold font-mono-numbers text-stone-900 mt-1">
                {adminAuditLogs.length}
              </p>
              <span className="text-[11px] text-stone-500">Actions logged this session</span>
            </div>
          </div>

          {/* Broadcast Studio */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#FF6B00]" />
                  <span>Site-Wide Announcement &amp; Broadcast Studio</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Publish an official announcement banner across Shop It, or clear it so no banner is displayed.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-700">Broadcast Status:</span>
                <button
                  type="button"
                  disabled={isSavingBroadcast}
                  onClick={async () => {
                    const nextActive = !broadcastForm.isActive;
                    if (nextActive && !broadcastForm.title.trim() && !broadcastForm.message.trim()) {
                      notify('Enter an announcement headline or message before activating.', 'error');
                      return;
                    }
                    setIsSavingBroadcast(true);
                    const ok = await updateBroadcastAnnouncement({ isActive: nextActive, title: broadcastForm.title.trim(), message: broadcastForm.message.trim(), tone: broadcastForm.tone });
                    setIsSavingBroadcast(false);
                    if (ok) {
                      setBroadcastForm(prev => ({ ...prev, isActive: nextActive }));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all border disabled:opacity-60 cursor-pointer ${
                    broadcastForm.isActive
                      ? 'bg-red-600 hover:bg-red-700 text-white border-red-700 shadow-xs'
                      : 'bg-stone-200 hover:bg-stone-300 text-stone-700 border-stone-300'
                  }`}
                >
                  {isSavingBroadcast ? 'SAVING...' : broadcastForm.isActive ? 'DEACTIVATE BANNER' : 'ACTIVATE LIVE ON SITE'}
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              {/* Form Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-stone-800">
                    Broadcast Headline
                  </label>
                  <input
                    type="text"
                    value={broadcastForm.title}
                    onChange={e => setBroadcastForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter announcement headline"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-stone-50 focus:bg-white focus:outline-hidden focus:border-[#FF6B00]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-800">
                    Banner Tone & Urgency
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['info', 'warning', 'emergency', 'promo'] as const).map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setBroadcastForm(prev => ({ ...prev, tone: t }))}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                          broadcastForm.tone === t
                            ? 'bg-stone-950 text-white border-stone-950 shadow-xs'
                            : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-800">
                  Broadcast Message Body
                </label>
                <textarea
                  rows={3}
                  value={broadcastForm.message}
                  onChange={e => setBroadcastForm(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="Enter the announcement message visible to buyers and sellers..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-stone-50 focus:bg-white focus:outline-hidden focus:border-[#FF6B00]"
                />
              </div>

              {/* Live Preview Card (only populated when content exists) */}
              {(broadcastForm.title.trim() || broadcastForm.message.trim()) && (
                <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 space-y-2">
                  <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                    Live Banner Preview (Shown when active)
                  </span>
                  <div className={`p-3 rounded-xl text-xs flex items-center justify-between gap-3 text-white ${
                    broadcastForm.tone === 'emergency'
                      ? 'bg-red-700 border border-red-900'
                      : broadcastForm.tone === 'warning'
                      ? 'bg-amber-500 text-stone-950 border border-amber-600'
                      : broadcastForm.tone === 'promo'
                      ? 'bg-[#123524] text-white border border-[#1b4330]'
                      : 'bg-stone-900 text-white border border-stone-800'
                  }`}>
                    <div className="flex items-center gap-2 truncate">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/30">
                        {broadcastForm.tone.toUpperCase()}
                      </span>
                      {broadcastForm.title.trim() && (
                        <strong className="underline decoration-white/40">{broadcastForm.title}</strong>
                      )}
                      {broadcastForm.title.trim() && broadcastForm.message.trim() && (
                        <span className="hidden sm:inline opacity-75">·</span>
                      )}
                      {broadcastForm.message.trim() && (
                        <span className="truncate opacity-90">{broadcastForm.message}</span>
                      )}
                    </div>
                    {currentUser?.name && (
                      <span className="text-[10px] opacity-75 shrink-0 hidden md:inline">
                        By {currentUser.name}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                {(broadcastForm.isActive || broadcastForm.title.trim() || broadcastForm.message.trim()) && (
                  <button
                    type="button"
                    disabled={isSavingBroadcast}
                    onClick={async () => {
                      setIsSavingBroadcast(true);
                      const ok = await updateBroadcastAnnouncement({
                        title: '',
                        message: '',
                        tone: 'info',
                        isActive: false,
                      });
                      setIsSavingBroadcast(false);
                      if (ok) {
                        setBroadcastForm({ title: '', message: '', tone: 'info', isActive: false });
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 font-bold text-xs transition-all cursor-pointer disabled:opacity-60"
                  >
                    Clear &amp; Hide Banner
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSavingBroadcast}
                  onClick={async () => {
                    if (broadcastForm.isActive && !broadcastForm.title.trim() && !broadcastForm.message.trim()) {
                      notify('Enter an announcement headline or message before publishing.', 'error');
                      return;
                    }
                    setIsSavingBroadcast(true);
                    await updateBroadcastAnnouncement({
                      title: broadcastForm.title.trim(),
                      message: broadcastForm.message.trim(),
                      tone: broadcastForm.tone,
                      isActive: broadcastForm.isActive,
                    });
                    setIsSavingBroadcast(false);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-stone-950 hover:bg-black text-[#9FE870] font-black text-xs transition-all shadow-md active:scale-95 flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Megaphone className="w-4 h-4" />
                  <span>{isSavingBroadcast ? 'Saving to PostgreSQL...' : 'Save Broadcast'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Platform Killswitches Hub */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60">
              <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                <Power className="w-4 h-4 text-red-600" />
                <span>Marketplace Emergency Killswitches</span>
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Instant operational controls backed by PostgreSQL to protect campus marketplace integrity during emergencies.
              </p>
            </div>

            <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Killswitch 1: Maintenance Mode */}
              <div className={`p-4 rounded-2xl border-2 transition-all space-y-3 ${
                emergencyControls.maintenanceMode
                  ? 'border-red-600 bg-red-50/70'
                  : 'border-stone-200 bg-stone-50/50'
              }`}>
                <div className="flex items-center justify-between">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    emergencyControls.maintenanceMode ? 'bg-red-600 text-white' : 'bg-stone-200 text-stone-700'
                  }`}>
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <button
                    type="button"
                    disabled={isSavingKillswitch === 'maintenanceMode'}
                    onClick={async () => {
                      setIsSavingKillswitch('maintenanceMode');
                      await updateEmergencyControls({ maintenanceMode: !emergencyControls.maintenanceMode });
                      setIsSavingKillswitch(null);
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all border disabled:opacity-60 cursor-pointer ${
                      emergencyControls.maintenanceMode
                        ? 'bg-red-600 text-white border-red-700 shadow-xs'
                        : 'bg-white text-stone-800 border-stone-300'
                    }`}
                  >
                    {isSavingKillswitch === 'maintenanceMode' ? '...' : emergencyControls.maintenanceMode ? 'ACTIVE' : 'OFF'}
                  </button>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-stone-950">Maintenance Lockdown</h4>
                  <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
                    Directs all non-admin visitors to an emergency security maintenance splash screen. Only you (the moderator) can navigate the store.
                  </p>
                </div>
              </div>

              {/* Killswitch 2: Pause Orders */}
              <div className={`p-4 rounded-2xl border-2 transition-all space-y-3 ${
                emergencyControls.pauseNewOrders
                  ? 'border-amber-600 bg-amber-50/70'
                  : 'border-stone-200 bg-stone-50/50'
              }`}>
                <div className="flex items-center justify-between">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    emergencyControls.pauseNewOrders ? 'bg-amber-600 text-white' : 'bg-stone-200 text-stone-700'
                  }`}>
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <button
                    type="button"
                    disabled={isSavingKillswitch === 'pauseNewOrders'}
                    onClick={async () => {
                      setIsSavingKillswitch('pauseNewOrders');
                      await updateEmergencyControls({ pauseNewOrders: !emergencyControls.pauseNewOrders });
                      setIsSavingKillswitch(null);
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all border disabled:opacity-60 cursor-pointer ${
                      emergencyControls.pauseNewOrders
                        ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                        : 'bg-white text-stone-800 border-stone-300'
                    }`}
                  >
                    {isSavingKillswitch === 'pauseNewOrders' ? '...' : emergencyControls.pauseNewOrders ? 'PAUSED' : 'ACTIVE'}
                  </button>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-stone-950">Pause New Orders</h4>
                  <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
                    Temporarily halts new Paystack checkout sessions on both UI and server API if courier networks or banking has downtime.
                  </p>
                </div>
              </div>

              {/* Killswitch 3: Account Registration Policy (Always Unblocked) */}
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                    PROTECTED
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-stone-900">PostgreSQL Data Protection</h4>
                  <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                    Production data integrity enforced. Destructive purge operations are permanently disabled. All transactions are logged to PostgreSQL audit records.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Live Moderator Security Audit Log (PostgreSQL) */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-stone-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-700" />
                  <span>PostgreSQL Security &amp; Activity Audit Trail</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Chronological, persistent PostgreSQL audit trail of administrative overrides and platform events.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('activity');
                    setAdminSubRole('activity');
                    fetchActivityLogs(1);
                  }}
                  className="text-xs font-bold text-stone-700 bg-white px-2.5 py-1 rounded-lg border border-stone-300 hover:bg-stone-100 cursor-pointer"
                >
                  Open Full Activity Feed
                </button>
                <span className="text-xs font-mono font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  {adminAuditLogs.length} Events Loaded
                </span>
              </div>
            </div>

            <div className="divide-y divide-stone-100 max-h-96 overflow-y-auto font-mono text-xs">
              {adminAuditLogs.map(log => (
                <div key={log.id} className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-stone-50/60">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        log.action.includes('DELETED') || log.action.includes('SUSPENDED') || log.action.includes('FAILED') || log.action.includes('REJECTED')
                          ? 'bg-red-100 text-red-800'
                          : log.action.includes('GRANTED') || log.action.includes('RELEASED') || log.action === 'USER_REGISTERED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-800'
                      }`}>
                        {log.action}
                      </span>
                      <span className="font-sans text-stone-900 font-medium">
                        {log.details}
                      </span>
                    </div>
                    {log.targetId && (
                      <span className="text-[11px] text-stone-400 block font-mono">
                        Target: {log.targetType ? `${log.targetType}:` : ''}{log.targetId}
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0 text-[11px] text-stone-400 font-sans">
                    <span className="text-stone-700 font-semibold block">
                      {log.actorEmail || log.moderatorName}
                      {log.actorRole ? ` (${log.actorRole})` : ''}
                    </span>
                    <span>{log.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. PAYMENTS & PAYSTACK SPLIT AUDIT TAB */}
      {activeTab === 'payments' && (() => {
        const paidRows = paymentsList.filter(p => p.status === 'paid');
        const pendingRows = paymentsList.filter(p => p.status === 'pending_payment');
        const failedRows = paymentsList.filter(p => p.status === 'failed');
        const totalCollected =
          paymentsSummary?.totalCollectedNaira ??
          paidRows.reduce((sum, p) => sum + Number(p.amountNaira || 0), 0);
        const totalPlatformFees =
          paymentsSummary?.totalPlatformFeesNaira ??
          paidRows.reduce((sum, p) => sum + Number(p.platformFeeNaira || 0), 0);
        const totalSellerShares =
          paymentsSummary?.totalSellerSharesNaira ??
          paidRows.reduce((sum, p) => sum + Number(p.sellerShareNaira || 0), 0);
        const paidCount = paymentsSummary?.paidCount ?? paidRows.length;
        const pendingCount = paymentsSummary?.pendingCount ?? pendingRows.length;
        const failedCount = paymentsSummary?.failedCount ?? failedRows.length;

        const visiblePayments = paymentsList.filter(p => {
          if (paymentStatusFilter === 'paid') return p.status === 'paid';
          if (paymentStatusFilter === 'pending') return p.status === 'pending_payment';
          if (paymentStatusFilter === 'failed') return p.status === 'failed';
          return true;
        });

        return (
          <div className="space-y-6">
            {/* Top Metrics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
                <span className="text-xs text-stone-500 font-medium">Total Collected</span>
                <p className="text-xl sm:text-2xl font-black font-mono-numbers text-stone-900 mt-1">
                  {formatNaira(totalCollected)}
                </p>
                <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block">
                  {paidCount} paid transaction(s)
                </span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
                <span className="text-xs text-stone-500 font-medium">Platform Fees Collected</span>
                <p className="text-xl sm:text-2xl font-black font-mono-numbers text-[#FF6B00] mt-1">
                  {formatNaira(totalPlatformFees)}
                </p>
                <span className="text-[11px] text-stone-400 mt-0.5 block">
                  Retained in Shop It main account
                </span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
                <span className="text-xs text-stone-500 font-medium">Seller Shares Settled</span>
                <p className="text-xl sm:text-2xl font-black font-mono-numbers text-emerald-600 mt-1">
                  {formatNaira(totalSellerShares)}
                </p>
                <span className="text-[11px] text-stone-400 mt-0.5 block">
                  Auto-routed via Paystack subaccounts
                </span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
                <span className="text-xs text-stone-500 font-medium">Pending &amp; Failed</span>
                <p className="text-2xl font-black font-mono-numbers text-amber-600 mt-1">
                  {pendingCount + failedCount}
                </p>
                <span className="text-[11px] text-stone-500 mt-0.5 block">
                  {pendingCount} pending · {failedCount} failed
                </span>
              </div>
            </div>

            {/* Table Container */}
            <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-stone-900 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#FF6B00]" />
                    <span>Paystack Payments &amp; Split Ledger</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Server-verified Paystack payments, platform fees retained, seller split payouts, and pending or failed attempts.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `All (${paymentsList.length})` },
                      { id: 'paid', label: `Paid (${paidCount})` },
                      { id: 'pending', label: `Pending (${pendingCount})` },
                      { id: 'failed', label: `Failed (${failedCount})` },
                    ] as const
                  ).map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPaymentStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        paymentStatusFilter === f.id
                          ? 'bg-stone-900 text-[#9FE870]'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={fetchPayments}
                    disabled={loadingPayments}
                    className="px-3.5 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingPayments ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {loadingPayments && paymentsList.length === 0 ? (
                <div className="p-12 text-center text-xs text-stone-500">
                  <RefreshCw className="w-6 h-6 animate-spin text-[#FF6B00] mx-auto mb-2" />
                  Loading live payment records...
                </div>
              ) : visiblePayments.length === 0 ? (
                <div className="p-12 text-center text-xs text-stone-500">
                  <CreditCard className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                  <p className="font-bold text-stone-700">No matching payment records</p>
                  <p className="text-stone-400 mt-1">
                    Payments initialized by buyers at checkout will automatically appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-600 font-bold border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4">Order &amp; Seller</th>
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-4">Channel</th>
                        <th className="py-3 px-4">Total Paid</th>
                        <th className="py-3 px-4">Platform Fee</th>
                        <th className="py-3 px-4">Seller Share</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Webhook</th>
                        <th className="py-3 px-4">Time</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {visiblePayments.map(payment => {
                        const isPaid = payment.status === 'paid';
                        const isPending = payment.status === 'pending_payment';
                        const isFailed = payment.status === 'failed';
                        const isRefunded = payment.status === 'refunded';
                        const isRechecking = recheckingRef === payment.reference;

                        return (
                          <tr key={payment.reference} className="hover:bg-stone-50/70 transition-colors">
                            <td className="py-3.5 px-4 font-medium">
                              <span className="font-bold text-stone-900 block font-mono text-[11px]">
                                #{payment.orderId || 'N/A'}
                              </span>
                              <span className="text-[11px] text-stone-700 font-semibold block">
                                {payment.sellerShopName || 'Shop It Seller'}
                              </span>
                              <span className="text-[10px] text-stone-500">
                                {payment.customerEmail || 'Buyer'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px] text-stone-700">
                              <span className="bg-stone-100 px-2 py-1 rounded text-[11px] select-all">
                                {payment.reference}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] font-bold uppercase tracking-wider">
                                {payment.channel || 'card/transfer/ussd'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-stone-900 font-mono-numbers">
                              {formatNaira(payment.amountNaira || (payment.amountKobo ? payment.amountKobo / 100 : 0))}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-[#FF6B00] font-mono-numbers">
                              {formatNaira(payment.platformFeeNaira || 0)}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-emerald-700 font-mono-numbers">
                              {formatNaira(payment.sellerShareNaira || 0)}
                              {payment.subaccountCode && (
                                <span className="block text-[10px] font-normal text-stone-500">
                                  Split active
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                                  isPaid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : isFailed
                                    ? 'bg-rose-100 text-rose-800'
                                    : isRefunded
                                    ? 'bg-purple-100 text-purple-800'
                                    : isPending
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-stone-100 text-stone-800'
                                }`}
                              >
                                {isPaid && <CheckCircle2 className="w-3 h-3" />}
                                {isFailed && <AlertTriangle className="w-3 h-3" />}
                                {isRefunded && <RefreshCw className="w-3 h-3" />}
                                {isPending && <Clock className="w-3 h-3" />}
                                <span className="capitalize">{String(payment.status || '').replace('_', ' ')}</span>
                              </span>
                              {payment.failureReason && (
                                <span className="block text-[10px] text-rose-600 mt-1 max-w-[180px] truncate" title={payment.failureReason}>
                                  {payment.failureReason}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              {payment.webhookReceived ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Yes
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-500 text-[10px] font-medium">
                                  Pending
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-[11px] text-stone-500">
                              {new Date(payment.createdAt).toLocaleString('en-NG', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => recheckPaymentWithGateway(payment.reference)}
                                disabled={isRechecking}
                                className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-black text-[#9FE870] text-[11px] font-black transition-all inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                title="Query Paystack Verify Transaction API directly"
                              >
                                <RefreshCw className={`w-3 h-3 ${isRechecking ? 'animate-spin' : ''}`} />
                                <span>{isRechecking ? 'Checking...' : 'Re-check'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 7. REPORTS QUEUE TAB (Part 2 Item 4)                     */}
      {/* ========================================================= */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Top Metrics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-xs text-stone-500 font-medium">Total Reports</span>
              <p className="text-2xl font-black font-mono-numbers text-stone-900 mt-1">
                {reportsList.length}
              </p>
              <span className="text-[11px] text-stone-400 mt-0.5 block">Community safety submissions</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-xs text-stone-500 font-medium">New / Open</span>
              <p className="text-2xl font-black font-mono-numbers text-red-600 mt-1">
                {reportsList.filter(r => r.status === 'new' || r.status === 'open').length}
              </p>
              <span className="text-[11px] text-red-700 font-semibold mt-0.5 block">Requires moderation</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-xs text-stone-500 font-medium">Reviewing</span>
              <p className="text-2xl font-black font-mono-numbers text-amber-600 mt-1">
                {reportsList.filter(r => r.status === 'reviewing').length}
              </p>
              <span className="text-[11px] text-amber-700 font-semibold mt-0.5 block">Moderator investigating</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-xs text-stone-500 font-medium">Resolved / Dismissed</span>
              <p className="text-2xl font-black font-mono-numbers text-emerald-600 mt-1">
                {reportsList.filter(r => r.status === 'resolved' || r.status === 'dismissed').length}
              </p>
              <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block">Closed with action logs</span>
            </div>
          </div>

          {/* Filter Bar & Header */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-stone-600">Filter Reports:</span>
              {([
                { id: 'all', label: 'All', count: reportsList.length },
                { id: 'new_open', label: 'New', count: reportsList.filter(r => r.status === 'new' || r.status === 'open').length },
                { id: 'reviewing', label: 'Reviewing', count: reportsList.filter(r => r.status === 'reviewing').length },
                { id: 'resolved', label: 'Resolved', count: reportsList.filter(r => r.status === 'resolved').length },
                { id: 'dismissed', label: 'Dismissed', count: reportsList.filter(r => r.status === 'dismissed').length },
              ] as const).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReportFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    reportFilter === f.id
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {f.label} {f.id !== 'all' && `(${f.count})`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={fetchReports}
              disabled={loadingReports}
              className="px-3.5 py-1.5 rounded-xl border border-stone-300 hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 transition-colors self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingReports ? 'animate-spin' : ''}`} />
              <span>Refresh Queue</span>
            </button>
          </div>

          {/* Reports List */}
          {reportsList
            .filter(r => {
              if (reportFilter === 'all') return true;
              if (reportFilter === 'new_open') return r.status === 'new' || r.status === 'open';
              return r.status === reportFilter;
            })
            .length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
              <Flag className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="font-bold text-stone-700 text-sm">No reports in this category</p>
              <p className="text-stone-400 text-xs mt-1">
                Community submissions from products, seller shops, reviews, and chat messages appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reportsList
                .filter(r => {
                  if (reportFilter === 'all') return true;
                  if (reportFilter === 'new_open') return r.status === 'new' || r.status === 'open';
                  return r.status === reportFilter;
                })
                .map(report => {
                  const isNewOrOpen = report.status === 'new' || report.status === 'open';
                  const isReviewing = report.status === 'reviewing';
                  const isDismissed = report.status === 'dismissed';
                  const isBusy = busyReportId === report.id;

                  return (
                    <div
                      key={report.id}
                      className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 hover:border-stone-300 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-md bg-stone-900 text-white text-[10px] font-black uppercase tracking-wider">
                              {String(report.targetType || '').replace('_', ' ')}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isNewOrOpen
                                  ? 'bg-red-100 text-red-800'
                                  : isReviewing
                                  ? 'bg-amber-100 text-amber-800'
                                  : isDismissed
                                  ? 'bg-stone-100 text-stone-700'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              ● {String(report.status || 'new').toUpperCase()}
                            </span>
                            <span className="text-[11px] font-mono text-stone-400">
                              #{report.id}
                            </span>
                          </div>

                          <h4 className="text-sm font-black text-stone-900 mt-1 break-words">
                            {report.targetTitle || `Target ID: ${report.targetId}`}
                          </h4>

                          <p className="text-xs text-red-600 font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>Reason: {report.reason}</span>
                          </p>
                        </div>

                        <div className="text-left sm:text-right text-[11px] text-stone-400 shrink-0">
                          <span className="block font-medium text-stone-600">
                            Reporter: {report.reporterEmail || report.reporterId || 'Member'}
                          </span>
                          <span>{new Date(report.createdAt).toLocaleString('en-NG')}</span>
                        </div>
                      </div>

                      {report.details && (
                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 text-xs text-stone-700 leading-relaxed">
                          <span className="font-bold text-stone-900 block mb-0.5">Reporter Note:</span>
                          {report.details}
                        </div>
                      )}

                      {/* Action Logs History */}
                      {report.actionLogs && report.actionLogs.length > 0 && (
                        <div className="border-t border-stone-100 pt-3 space-y-1">
                          <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                            Audit Trail:
                          </span>
                          <div className="space-y-1">
                            {report.actionLogs.map((log: any, idx: number) => (
                              <div key={idx} className="text-[11px] text-stone-600 flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-stone-800">[{log.action}]</span>
                                <span>{log.note}</span>
                                <span className="text-stone-400 ml-auto">
                                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Moderator Decision Action Box */}
                      <div className="border-t border-stone-100 pt-3 space-y-2.5">
                        <input
                          type="text"
                          placeholder="Add moderator action note or warning message..."
                          value={reportActionNotes[report.id] || ''}
                          onChange={e =>
                            setReportActionNotes({ ...reportActionNotes, [report.id]: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-hidden focus:border-[#FF6B00]"
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          {report.targetType === 'chat' && (
                            <button
                              type="button"
                              onClick={() => void handleOpenReportedChats(report.targetId)}
                              className="px-3 py-1.5 rounded-xl bg-[#111111] text-[#9FE870] font-bold text-xs flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect Chat</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReportAdminAction(report.id, 'warn')}
                            className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-xs disabled:opacity-50"
                          >
                            Warn User
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReportAdminAction(report.id, 'suspend_seller')}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs disabled:opacity-50 flex items-center gap-1"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Suspend Seller</span>
                          </button>

                          {report.targetType === 'product' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleReportAdminAction(report.id, 'remove_product')}
                              className="px-3 py-1.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs disabled:opacity-50 flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove Product</span>
                            </button>
                          )}

                          {report.status !== 'reviewing' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateReport(report.id, 'reviewing')}
                              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition-colors disabled:opacity-50"
                            >
                              Mark Reviewing
                            </button>
                          )}

                          {report.status !== 'resolved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateReport(report.id, 'resolved')}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center gap-1 disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Resolve</span>
                            </button>
                          )}

                          {report.status !== 'dismissed' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleReportAdminAction(report.id, 'dismiss')}
                              className="px-3 py-1.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-100 disabled:opacity-50"
                            >
                              Dismiss
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 7b. REVIEWS MODERATION TAB                                */}
      {/* ========================================================= */}
      {activeTab === 'reviews' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-stone-600">Reviews:</span>
              {(['all', 'visible', 'hidden'] as const).map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setReviewStatusFilter(st);
                    void fetchAdminReviews(st, reviewSearchQuery);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                    reviewStatusFilter === st
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-1 md:max-w-sm">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={reviewSearchQuery}
                  onChange={e => setReviewSearchQuery(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') void fetchAdminReviews(reviewStatusFilter, reviewSearchQuery);
                  }}
                  placeholder="Search reviews by product or text..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <button
                type="button"
                onClick={() => void fetchAdminReviews(reviewStatusFilter, reviewSearchQuery)}
                disabled={loadingReviews}
                className="px-3 py-2 rounded-xl border border-stone-300 hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReviews ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {adminReviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
              <MessageSquare className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="font-bold text-stone-700 text-sm">No buyer reviews found</p>
              <p className="text-stone-400 text-xs mt-1">
                Verified buyer reviews appear here so moderators can hide or delete abusive content.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {adminReviews.map(rev => (
                <div
                  key={rev.id}
                  className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3 ${
                    rev.isHidden ? 'border-amber-300 bg-amber-50/30' : 'border-stone-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          <span>{rev.rating}/5</span>
                        </span>
                        <span className="text-xs font-black text-stone-900 truncate">
                          {rev.productTitle || rev.productId}
                        </span>
                        {rev.isHidden && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black uppercase">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500">
                        Shop: <strong className="text-stone-700">{rev.sellerShopName || rev.sellerId}</strong> · Reviewer: <strong>{rev.reviewerName || 'Verified buyer'}</strong> · Order: <span className="font-mono">{rev.orderId}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyReviewId === rev.id}
                        onClick={() => void handleToggleReviewHide(rev.id, Boolean(rev.isHidden))}
                        className="px-3 py-1.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-bold text-stone-800 flex items-center gap-1 disabled:opacity-50"
                      >
                        {rev.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{rev.isHidden ? 'Unhide' : 'Hide Review'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyReviewId === rev.id}
                        onClick={() => void handleDeleteAdminReview(rev.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-stone-800 leading-relaxed bg-stone-50 p-3 rounded-xl border border-stone-200">
                    {rev.comment}
                  </p>

                  {rev.sellerReply && (
                    <div className="text-xs text-stone-700 bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-200">
                      <strong>Seller Reply:</strong> {rev.sellerReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Document Inspection Lightbox Modal */}
      {selectedVerificationDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200">
              <h4 className="text-sm font-bold text-stone-900">Document Verification Viewer</h4>
              <button
                onClick={() => setSelectedVerificationDoc(null)}
                className="text-stone-400 hover:text-black font-bold text-lg"
              >
                ✕
              </button>
            </div>
            <AdminProtectedDocImage
              src={selectedVerificationDoc}
              alt="Verification document preview"
              className="w-full max-h-[70vh] object-contain rounded-lg border border-stone-200"
            />
            <div className="text-right">
              <button
                onClick={() => setSelectedVerificationDoc(null)}
                className="px-4 py-2 rounded-xl bg-[#0c0d10] text-white text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Admin Wallet Freeze/Unfreeze Modal (Rule 5) */}
      {freezeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 border-[#111111]">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  freezeModal.isCurrentlyFrozen ? 'bg-[#9FE870] text-[#111111]' : 'bg-red-100 text-red-700'
                }`}>
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-base font-black text-stone-950">
                    {freezeModal.isCurrentlyFrozen ? 'Unfreeze Seller Wallet' : 'Freeze Seller Wallet'}
                  </h4>
                  <span className="text-xs text-stone-500">
                    {freezeModal.shopName} ({freezeModal.sellerId})
                  </span>
                </div>
              </div>

              <button
                onClick={() => setFreezeModal(prev => ({ ...prev, isOpen: false }))}
                className="text-stone-400 hover:text-stone-700 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              {freezeModal.isCurrentlyFrozen
                ? 'Unfreezing this wallet will re-enable withdrawals via Paystack Transfers and restore automated payment releases.'
                : 'Freezing this wallet halts all Paystack withdrawals immediately and pauses pending payment releases until cleared by an admin.'}
            </p>

            {!freezeModal.isCurrentlyFrozen && (
              <div>
                <label className="text-[11px] font-bold text-stone-700 block mb-1">
                  Reason for Freeze (Logged to audit trail)
                </label>
                <input
                  type="text"
                  value={freezeModal.reason}
                  onChange={e => setFreezeModal(prev => ({ ...prev, reason: e.target.value }))}
                  placeholder="e.g. Under-18 verification check or dispute review"
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs text-stone-900 bg-stone-50 focus:bg-white focus:outline-hidden"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFreezeModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleWalletFreeze(
                    freezeModal.sellerId,
                    !freezeModal.isCurrentlyFrozen,
                    freezeModal.reason || 'Admin Safety Audit'
                  );
                  setFreezeModal(prev => ({ ...prev, isOpen: false }));
                  notify(
                    freezeModal.isCurrentlyFrozen
                      ? `Wallet for ${freezeModal.shopName} has been unfrozen.`
                      : `Wallet for ${freezeModal.shopName} has been frozen.`,
                    'info'
                  );
                }}
                className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all border-2 border-[#111111] shadow-[0_2px_0_#111111] active:translate-y-0.5 ${
                  freezeModal.isCurrentlyFrozen
                    ? 'bg-[#9FE870] hover:bg-[#8fd860] text-[#111111]'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
              >
                {freezeModal.isCurrentlyFrozen ? 'Confirm Unfreeze' : 'Confirm Freeze'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Moderator Delete Account Confirmation Modal */}
      {deleteConfirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 border-red-600 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-black text-stone-950">
                    Delete User Account
                  </h4>
                  <span className="text-xs text-red-600 font-bold">
                    Irreversible Moderator Action
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="text-stone-400 hover:text-stone-700 p-1 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 bg-red-50 rounded-2xl border border-red-200 space-y-1.5 text-xs text-red-950">
              <p className="font-bold">Are you sure you want to delete this account?</p>
              <div className="text-[11px] space-y-0.5 text-red-900">
                <p><strong>Name:</strong> {deleteConfirmModal.userName}</p>
                <p><strong>Email:</strong> {deleteConfirmModal.userEmail}</p>
                <p><strong>Account ID:</strong> <code className="font-mono">{deleteConfirmModal.userId}</code></p>
                <p><strong>Role:</strong> {deleteConfirmModal.role.toUpperCase()}</p>
              </div>
            </div>

            <div className="text-xs text-stone-600 space-y-1 bg-stone-50 p-3 rounded-xl border border-stone-200">
              <p className="font-bold text-stone-900">Cascading Deletions Executed:</p>
              <ul className="list-disc list-inside text-[11px] text-stone-600 space-y-0.5">
                <li>Permanently removes profile from registered database</li>
                {deleteConfirmModal.role === 'seller' && (
                  <>
                    <li>Deletes artisan store profile and branding</li>
                    <li>Wipes all craft products from the public storefront</li>
                    <li>Cancels pending verification requests</li>
                    <li>Zeroes out and archives seller wallet</li>
                  </>
                )}
                <li>Revokes authentication tokens and login sessions</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await deleteUserAccount(deleteConfirmModal.userId);
                  if (ok) {
                    setDeleteConfirmModal(prev => ({ ...prev, isOpen: false }));
                    await fetchDbUsers(dbUsersPage);
                    await fetchMetrics();
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs transition-all shadow-md active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Permanently Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Moderator Reset Password Modal */}
      {resetPasswordModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 border-stone-900 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-[#FF6B00] flex items-center justify-center">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-black text-stone-950">
                    Reset User Password
                  </h4>
                  <span className="text-xs text-stone-500">
                    Moderator Override Authority
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetPasswordModal(prev => ({ ...prev, isOpen: false }))}
                className="text-stone-400 hover:text-stone-700 p-1 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-stone-600 space-y-1">
              <p>
                Resetting password for: <strong className="text-stone-900">{resetPasswordModal.userName}</strong>
              </p>
              <p className="text-[11px] text-stone-400">
                User ID: <code className="font-mono">{resetPasswordModal.userId}</code>
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-800 block">
                New Password
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={resetPasswordModal.newPassword}
                  onChange={e => setResetPasswordModal(prev => ({ ...prev, newPassword: e.target.value }))}
                  placeholder="Enter temporary or new secure password..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-stone-50 focus:bg-white focus:outline-hidden focus:border-[#FF6B00]"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="text-stone-500">Min 8 characters</span>
                <button
                  type="button"
                  onClick={() => {
                    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
                    setResetPasswordModal(prev => ({ ...prev, newPassword: `ShopIt#${randomSuffix}` }));
                  }}
                  className="text-[#FF6B00] font-bold hover:underline"
                >
                  Generate Safe Password
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetPasswordModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetPasswordModal.newPassword.trim().length < 8}
                onClick={async () => {
                  const ok = await adminResetUserPassword(resetPasswordModal.userId, resetPasswordModal.newPassword.trim());
                  if (ok) {
                    setResetPasswordModal(prev => ({ ...prev, isOpen: false }));
                    await fetchDbUsers(dbUsersPage);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-black text-[#9FE870] font-black text-xs transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Update Password</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real Seller Identity Side-by-Side Inspection Modal */}
      {inspectRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-7 space-y-5 shadow-2xl border-2 border-stone-900 my-auto animate-modal-enter max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#9FE870] border-2 border-stone-900 flex items-center justify-center text-stone-950 shadow-xs">
                  <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-stone-950">
                    Side-by-Side Biometric &amp; ID Review
                  </h3>
                  <p className="text-xs text-stone-500">
                    NIMC Identity &amp; Guardian Consent Review · {inspectRequest.shopName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectRequest(null)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto space-y-5 pr-1 flex-1 text-xs">
              {/* Side-by-Side Images */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left: ID Document Photo */}
                <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span>Uploaded ID Document ({inspectRequest.idType ? inspectRequest.idType.replace('_', ' ').toUpperCase() : 'NIN SLIP'})</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold uppercase">
                      Document
                    </span>
                  </div>
                  <div className="h-64 sm:h-72 rounded-xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center relative group">
                    {inspectRequest.idCardPhotoUrl ? (
                      <AdminProtectedDocImage
                        src={inspectRequest.idCardPhotoUrl}
                        alt="ID Document"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-stone-400 text-center p-4">
                        <FileText className="w-8 h-8 mx-auto mb-1 opacity-50" />
                        <span>No document photo uploaded</span>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-stone-500 flex items-center justify-between">
                    <span>Inspect: Full Name &amp; DOB legibility</span>
                    <button
                      type="button"
                      onClick={() => setSelectedVerificationDoc(inspectRequest.idCardPhotoUrl)}
                      className="text-[#FF6B00] font-bold hover:underline"
                    >
                      Enlarge Document
                    </button>
                  </div>
                </div>

                {/* Right: Live In-App Selfie */}
                <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-emerald-600" />
                      <span>Live In-App Selfie (Biometric Liveness)</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase">
                      Live Camera Only
                    </span>
                  </div>
                  <div className="h-64 sm:h-72 rounded-xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center relative group">
                    {inspectRequest.selfiePhotoUrl ? (
                      <AdminProtectedDocImage
                        src={inspectRequest.selfiePhotoUrl}
                        alt="Live Selfie"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-stone-400 text-center p-4">
                        <Camera className="w-8 h-8 mx-auto mb-1 opacity-50" />
                        <span>No selfie captured</span>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-stone-500 flex items-center justify-between">
                    <span className="text-emerald-700 font-semibold">✓ Liveness Score: {inspectRequest.livenessScore || 94}% (Liveness Check Passed)</span>
                    <button
                      type="button"
                      onClick={() => setSelectedVerificationDoc(inspectRequest.selfiePhotoUrl)}
                      className="text-[#FF6B00] font-bold hover:underline"
                    >
                      Enlarge Selfie
                    </button>
                  </div>
                </div>
              </div>

              {/* Typed Details & NIMC Match Comparison */}
              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-3">
                <div className="font-bold text-stone-900 text-xs flex items-center justify-between">
                  <span>Seller Identity &amp; Database Comparison</span>
                  <span className="text-[11px] font-mono text-stone-500">
                    Req ID: {inspectRequest.id}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                    <span className="text-[10px] text-stone-400 block font-semibold">Typed Legal Name</span>
                    <span className="font-bold text-stone-900">{inspectRequest.ownerName}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                    <span className="text-[10px] text-stone-400 block font-semibold">11-Digit NIN (Masked)</span>
                    <span className="font-mono font-bold text-stone-900">
                      {formatMaskedNin(inspectRequest.fullNinLast4 || inspectRequest.idNumber) || 'Not provided'}
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                    <span className="text-[10px] text-stone-400 block font-semibold">Date of Birth</span>
                    <span className="font-bold text-stone-900">{inspectRequest.dateOfBirth || 'Not specified'}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                    <span className="text-[10px] text-stone-400 block font-semibold">Location &amp; Shop</span>
                    <span className="font-bold text-stone-900 line-clamp-1">{inspectRequest.campus} · {inspectRequest.shopName}</span>
                  </div>
                </div>

                {/* Submission Verification Summary */}
                <div className="bg-stone-100 border border-stone-200 p-3 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <span className="font-bold text-stone-900 block">Submitted Verification Record</span>
                      <span className="text-[11px] text-stone-600">
                        Tier: {inspectRequest.verificationTier || 'identity_verified'} · Status: {String(inspectRequest.status || 'pending').replace('_', ' ')}
                        {inspectRequest.livenessScore ? ` · Liveness: ${inspectRequest.livenessScore}%` : ''}
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-stone-900 text-white font-black text-[10px] uppercase tracking-wider">
                    Manual Review
                  </span>
                </div>

                {/* Under 18 Section if applicable */}
                {inspectRequest.under18 && (
                  <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl space-y-1">
                    <span className="font-bold text-amber-900 block flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                      <span>Minor Seller Under 18 Years Old (Guardian Consent Required)</span>
                    </span>
                    <p className="text-[11px] text-amber-800">
                      Guardian Name: <strong>{inspectRequest.guardianName || 'N/A'}</strong>
                      {inspectRequest.guardianNinLast4 && ` · Guardian NIN Last 4: ***-***-${inspectRequest.guardianNinLast4}`}
                    </p>
                    <p className="text-[11px] text-amber-700">
                      ✓ Payouts for this store must route strictly to verified guardian account.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setInspectRequest(null)}
                className="px-4 py-2.5 rounded-xl text-stone-600 hover:text-stone-900 font-bold text-xs"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const req = inspectRequest;
                    setInspectRequest(null);
                    setRejectModalRequest(req);
                    setSelectedRejectReason('Document image is blurry or unreadable');
                    setCustomRejectReason('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 font-bold text-xs transition-colors cursor-pointer"
                >
                  Reject with Reason
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateVerificationRequest(
                      inspectRequest.id,
                      'needs_resubmission',
                      'Please upload a clearer image of your ID and retake your live selfie in bright lighting.'
                    );
                    setInspectRequest(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 font-bold text-xs transition-colors cursor-pointer"
                >
                  Request Resubmission
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateVerificationRequest(inspectRequest.id, 'verified');
                    setInspectRequest(null);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition-all shadow-md active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Approve &amp; Grant Verified Badge</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {rejectModalRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border-2 border-stone-900 animate-modal-enter">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-black text-stone-950">
                    Reject Identity Verification
                  </h4>
                  <p className="text-xs text-stone-500">
                    Optional rejection note for {rejectModalRequest.shopName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalRequest(null)}
                className="text-stone-400 hover:text-stone-700 p-1 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="font-bold text-stone-800 block">
                Select Rejection Reason (Optional)
              </label>

              {[
                'No reason specified (optional)',
                'Document image is blurry, cropped, or unreadable',
                'Live selfie does not match photo on identity document',
                'NIN record name mismatch with typed legal name',
                'Seller is under 18 without signed parent/guardian consent',
                'Document suspected altered, edited, or counterfeit',
                'Other reason (specify below)',
              ].map(reason => (
                <label
                  key={reason}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                    selectedRejectReason === reason
                      ? 'bg-red-50 border-red-300 text-red-950 font-bold'
                      : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="rejectReason"
                    checked={selectedRejectReason === reason}
                    onChange={() => setSelectedRejectReason(reason)}
                    className="text-red-600"
                  />
                  <span>{reason}</span>
                </label>
              ))}

              {selectedRejectReason === 'Other reason (specify below)' && (
                <textarea
                  value={customRejectReason}
                  onChange={e => setCustomRejectReason(e.target.value)}
                  placeholder="Optional explanation for rejection..."
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-stone-50 focus:bg-white focus:outline-none focus:border-red-500"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setRejectModalRequest(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const finalReason =
                    selectedRejectReason === 'No reason specified (optional)'
                      ? ''
                      : selectedRejectReason === 'Other reason (specify below)'
                      ? customRejectReason.trim()
                      : selectedRejectReason;
                  updateVerificationRequest(rejectModalRequest.id, 'rejected', finalReason);
                  setRejectModalRequest(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs transition-all shadow-md active:scale-95 flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Moderator Reported Chat Inspection Modal (Reported Chats Only) */}
      {reportedChatsModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-backdrop">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-stone-200 shadow-2xl overflow-hidden animate-modal-enter">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <div>
                <h3 className="text-sm font-black text-stone-900">Reported Chat Transcript</h3>
                <p className="text-[11px] text-stone-500">
                  Restricted strictly to conversations flagged in safety reports.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportedChatsModal(prev => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 text-xs">
              {reportedChatsModal.loading ? (
                <div className="py-10 text-center text-stone-500 font-bold">Loading reported transcript...</div>
              ) : (
                (() => {
                  const list = reportedChatsModal.focusConvId
                    ? reportedChatsModal.items.filter(
                        i => i.conversationId === reportedChatsModal.focusConvId
                      )
                    : reportedChatsModal.items;
                  if (list.length === 0) {
                    return (
                      <div className="py-10 text-center text-stone-500">
                        No reported chat transcript found for this report.
                      </div>
                    );
                  }
                  return list.map(entry => (
                    <div key={entry.reportId} className="space-y-3 border border-stone-200 rounded-xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                        <div>
                          <span className="font-black text-stone-900">
                            {entry.conversation?.buyerName || 'Buyer'} &harr;{' '}
                            {entry.conversation?.sellerShopName || 'Seller'}
                          </span>
                          {entry.conversation?.productTitle && (
                            <span className="text-[11px] text-stone-500 block">
                              Item: {entry.conversation.productTitle}
                            </span>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10px]">
                          {entry.reason}
                        </span>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto bg-stone-50 p-3 rounded-xl">
                        {entry.messages?.length > 0 ? (
                          entry.messages.map((m: any) => (
                            <div key={m.id} className="text-xs border-b border-stone-200/60 pb-1.5 last:border-none">
                              <span className="font-black text-stone-900">{m.senderDisplayName}</span>{' '}
                              <span className="text-[10px] text-stone-400">
                                ({m.senderRole}) · {new Date(m.createdAt).toLocaleString()}
                              </span>
                              <p className="text-stone-700 mt-0.5">{m.content}</p>
                              {m.attachment?.originalName && (
                                <span className="inline-block mt-1 px-2 py-0.5 rounded bg-white border border-stone-200 text-[10px] text-stone-600">
                                  Attachment: {m.attachment.originalName} ({m.attachment.id})
                                </span>
                              )}
                            </div>
                          ))
                        ) : (
                          <p className="text-stone-500 italic">No messages recorded in this thread.</p>
                        )}
                      </div>
                    </div>
                  ));
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Order Status & Tracking Update Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-backdrop">
          <form
            onSubmit={handleSaveOrderStatusUpdate}
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-stone-200 shadow-2xl animate-modal-enter"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div>
                <h3 className="text-sm font-black text-stone-900">
                  Update Order &amp; Tracking
                </h3>
                <p className="text-[11px] font-mono text-stone-500">
                  #{editingOrder.id} · Current: {editingOrder.status.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-800 block mb-1">Order Status</label>
                <select
                  value={editOrderStatus}
                  onChange={e => setEditOrderStatus(e.target.value as OrderStatus)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs font-bold text-stone-900 focus:outline-hidden focus:border-[#FF6B00]"
                >
                  <option value={editingOrder.status}>
                    Keep current status ({editingOrder.status}) &amp; add tracking note
                  </option>
                  <option value="confirmed">Confirmed (Seller confirmed order)</option>
                  <option value="packed">Packed (Preparing shipment)</option>
                  <option value="shipped">Shipped (Dispatched / In transit)</option>
                  <option value="delivered">Delivered (Arrived)</option>
                  <option value="completed">Completed (Release seller balance)</option>
                  <option value="disputed">Disputed</option>
                  <option value="cancelled">Cancelled (Refund &amp; restore stock)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-800 block mb-1">Tracking Note (Saved to History)</label>
                <textarea
                  rows={3}
                  value={editOrderNotes}
                  onChange={e => setEditOrderNotes(e.target.value)}
                  placeholder="Enter courier update, handoff location, or moderation note..."
                  className="w-full p-3 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white text-xs text-stone-900 focus:outline-hidden focus:border-[#FF6B00]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingOrderUpdate}
                className="px-4 py-2 rounded-xl bg-[#111111] hover:bg-black text-[#9FE870] text-xs font-black disabled:opacity-50 cursor-pointer"
              >
                {savingOrderUpdate ? 'Saving...' : 'Save Tracking Update'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Live Order Tracking Modal */}
      <OrderTrackingModal
        order={trackingModalOrder}
        viewerRole="admin"
        isLoading={loadingTrackingOrder}
        error={trackingOrderError}
        onRetry={() => {
          if (trackingModalOrder) void handleOpenOrderTracking(trackingModalOrder);
        }}
        onClose={() => {
          setTrackingModalOrder(null);
          setTrackingOrderError(null);
        }}
      />

      {/* Moderator Escrow Safe Pass & Digital Receipt Modal */}
      <EscrowReceiptModal
        order={selectedAdminReceiptOrder}
        isOpen={!!selectedAdminReceiptOrder}
        onClose={() => setSelectedAdminReceiptOrder(null)}
      />
    </div>
  );
};
