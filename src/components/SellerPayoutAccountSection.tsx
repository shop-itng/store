import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Edit2,
  Loader2,
  ArrowRight,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SupportedBank,
  fetchSellerPayoutAccount,
  fetchSupportedBanks,
  resolveBankAccount,
  saveSellerPayoutAccount,
} from '../utils/paymentService';
import { SellerPayoutAccount } from '../types';

export const SellerPayoutAccountSection: React.FC<{ forceExpanded?: boolean }> = ({
  forceExpanded = false,
}) => {
  const { currentSeller, notify, refreshCurrentUser, retryMarketplaceLoad } = useApp();

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [banks, setBanks] = useState<SupportedBank[]>([]);
  const [banksError, setBanksError] = useState<string | null>(null);
  const [savedAccount, setSavedAccount] = useState<SellerPayoutAccount | null>(
    currentSeller?.payoutAccount || null
  );
  const [hasPayoutAccount, setHasPayoutAccount] = useState<boolean>(
    Boolean(currentSeller?.hasPayoutAccount || currentSeller?.payoutAccount)
  );
  const [isEditing, setIsEditing] = useState<boolean>(
    forceExpanded || !Boolean(currentSeller?.hasPayoutAccount || currentSeller?.payoutAccount)
  );

  // Form state
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBankCode, setSelectedBankCode] = useState(
    currentSeller?.payoutAccount?.bankCode || ''
  );
  const [accountNumber, setAccountNumber] = useState('');
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resolvedName, setResolvedName] = useState<string | null>(null);
  const [resolvedLast4, setResolvedLast4] = useState<string | null>(null);
  const [confirmedName, setConfirmedName] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    setLoadingInitial(true);
    setBanksError(null);
    const [acctRes, bankRes] = await Promise.all([
      fetchSellerPayoutAccount(),
      fetchSupportedBanks(),
    ]);

    if (bankRes.status) {
      setBanks(bankRes.banks);
    } else {
      setBanksError(bankRes.message || 'Unable to load Nigerian banks from Paystack.');
    }

    if (acctRes.status) {
      setHasPayoutAccount(acctRes.hasPayoutAccount);
      setSavedAccount(acctRes.payoutAccount);
      if (acctRes.payoutAccount?.bankCode) {
        setSelectedBankCode(prev => prev || acctRes.payoutAccount!.bankCode);
      }
      setIsEditing(!acctRes.hasPayoutAccount);
    }
    setLoadingInitial(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredBanks = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter(
      b => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  }, [banks, bankSearch]);

  const selectedBank = useMemo(
    () => banks.find(b => b.code === selectedBankCode) || null,
    [banks, selectedBankCode]
  );

  const handleBankChange = (code: string) => {
    setSelectedBankCode(code);
    setResolvedName(null);
    setResolvedLast4(null);
    setConfirmedName(false);
    setFormError(null);
  };

  const handleAccountNumberChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 10);
    setAccountNumber(digits);
    setResolvedName(null);
    setResolvedLast4(null);
    setConfirmedName(false);
    setFormError(null);
  };

  const handleResolveAccount = async () => {
    setFormError(null);
    if (!selectedBankCode) {
      setFormError('Please select your Nigerian bank first.');
      return;
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      setFormError('Enter a valid 10-digit Nigerian bank account number.');
      return;
    }

    setResolving(true);
    const res = await resolveBankAccount(selectedBankCode, accountNumber);
    setResolving(false);

    if (!res.status || !res.accountName) {
      setResolvedName(null);
      setResolvedLast4(null);
      setConfirmedName(false);
      setFormError(
        res.message || 'Could not resolve this account number with Paystack. Please double-check the bank and digits.'
      );
      return;
    }

    setResolvedName(res.accountName);
    setResolvedLast4(res.last4 || accountNumber.slice(-4));
    setConfirmedName(false);
    notify(`Account verified: ${res.accountName}`, 'success');
  };

  const handleSaveSubaccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedBankCode || !/^\d{10}$/.test(accountNumber)) {
      setFormError('Please select a bank and enter a 10-digit account number.');
      return;
    }
    if (!resolvedName) {
      setFormError('Please verify your account name with Paystack first.');
      return;
    }
    if (!confirmedName) {
      setFormError('Please confirm that the resolved account name belongs to you.');
      return;
    }

    setSaving(true);
    const res = await saveSellerPayoutAccount({
      bankCode: selectedBankCode,
      bankName: selectedBank?.name || savedAccount?.bankName,
      accountNumber,
      confirmAccountName: resolvedName,
      isUpdate: hasPayoutAccount,
    });
    setSaving(false);

    if (!res.status || !res.hasPayoutAccount) {
      setFormError(res.message || 'Unable to save payout account with Paystack.');
      notify(res.message || 'Failed to save payout account.', 'error');
      return;
    }

    setHasPayoutAccount(true);
    setSavedAccount(res.payoutAccount);
    setIsEditing(false);
    setAccountNumber('');
    setResolvedName(null);
    setResolvedLast4(null);
    setConfirmedName(false);

    notify(
      hasPayoutAccount
        ? 'Payout account updated and linked to your Paystack subaccount!'
        : 'Payout account saved! Your products are now open for checkout and automatic payouts.',
      'success'
    );

    await Promise.all([refreshCurrentUser(), retryMarketplaceLoad()]);
  };

  return (
    <section
      id="seller-payout-account-section"
      className={`rounded-2xl border-2 p-5 transition-all ${
        hasPayoutAccount
          ? 'bg-white dark:bg-[#15161C] border-emerald-300 dark:border-emerald-700/60 shadow-xs'
          : 'bg-amber-50/70 dark:bg-[#15161C] border-[#FF6B00] shadow-[0_3px_0_#111111] dark:shadow-none'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-[#27272A]">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              hasPayoutAccount
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-[#FF6B00] text-[#111111] border-[#111111]'
            }`}
          >
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Payout account
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  hasPayoutAccount
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                }`}
              >
                {hasPayoutAccount ? 'Active · Auto-Payout Ready' : 'Setup Required'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA] mt-0.5">
              {hasPayoutAccount
                ? 'Buyer payments automatically split and settle your share directly to this bank account via Paystack.'
                : 'Save your Nigerian bank account to activate Paystack automatic split payouts. Buyers cannot purchase your items until this is saved.'}
            </p>
          </div>
        </div>

        {hasPayoutAccount && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setIsEditing(true);
              setAccountNumber('');
              setResolvedName(null);
              setResolvedLast4(null);
              setConfirmedName(false);
              setFormError(null);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#111111] text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity shrink-0 self-start sm:self-center"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Update payout account</span>
          </button>
        )}
      </div>

      {loadingInitial ? (
        <div className="py-6 flex items-center gap-2 text-xs text-slate-500 dark:text-[#A1A1AA]">
          <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
          <span>Loading payout account status...</span>
        </div>
      ) : (
        <div className="pt-4 space-y-4">
          {!hasPayoutAccount && (
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#1E2028] border border-amber-300 dark:border-amber-700/60 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
              <div>
                <strong className="block">Checkout is paused for your shop until a payout account is saved.</strong>
                <span className="text-[11px] text-amber-800 dark:text-amber-300">
                  Verify your bank account below to automatically create your Paystack subaccount and enable purchases.
                </span>
              </div>
            </div>
          )}

          {savedAccount && !isEditing && (
            <div className="p-4 rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-slate-200 dark:border-[#27272A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white text-sm">
                  <span>{savedAccount.bankName}</span>
                  <span className="font-mono text-slate-500 dark:text-[#A1A1AA]">
                    {savedAccount.accountNumberMasked || `****${savedAccount.last4}`}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-[#D4D4D8] font-semibold">
                  Account Name: {savedAccount.accountName}
                </div>
                {savedAccount.subaccountCode && (
                  <div className="text-[11px] text-emerald-700 dark:text-[#9FE870] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Paystack Subaccount Active ({savedAccount.subaccountCode})</span>
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-500 dark:text-[#A1A1AA] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-[#9FE870] shrink-0" />
                <span>Item price settled automatically on each paid order</span>
              </div>
            </div>
          )}

          {isEditing && (
            <form onSubmit={handleSaveSubaccount} className="space-y-4">
              {banksError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2">
                  <span>{banksError}</span>
                  <button
                    type="button"
                    onClick={() => void loadData()}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#15161C] border border-rose-300 font-bold flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 dark:text-[#D4D4D8] block">
                    Select Nigerian Bank *
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={bankSearch}
                      onChange={e => setBankSearch(e.target.value)}
                      placeholder="Filter bank name (e.g. OPay, GTBank, Access)..."
                      className="w-full h-9 pl-8 pr-3 mb-1.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                  <select
                    value={selectedBankCode}
                    onChange={e => handleBankChange(e.target.value)}
                    required
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  >
                    <option value="">-- Choose Bank --</option>
                    {filteredBanks.map(b => (
                      <option key={`${b.code}-${b.name}`} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 dark:text-[#D4D4D8] block">
                    10-Digit Account Number *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={accountNumber}
                      onChange={e => handleAccountNumberChange(e.target.value)}
                      placeholder="0123456789"
                      required
                      className="flex-1 h-11 px-3.5 rounded-xl border border-slate-300 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                    />
                    <button
                      type="button"
                      disabled={resolving || !selectedBankCode || accountNumber.length !== 10}
                      onClick={() => void handleResolveAccount()}
                      className="px-4 h-11 rounded-xl bg-[#111111] hover:bg-neutral-800 text-[#9FE870] font-bold text-xs shrink-0 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                    >
                      {resolving ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Resolving...</span>
                        </>
                      ) : (
                        <span>Resolve Account</span>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[#A1A1AA]">
                    We verify your account name live with Paystack before creating your subaccount.
                  </p>
                </div>
              </div>

              {resolvedName && (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700/60 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-[#9FE870] block">
                        Paystack Account Verified
                      </span>
                      <p className="text-sm font-black text-emerald-950 dark:text-white mt-0.5">
                        {resolvedName}
                      </p>
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {selectedBank?.name || 'Selected Bank'} · Ending in {resolvedLast4 || accountNumber.slice(-4)}
                      </p>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#9FE870] shrink-0" />
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer select-none pt-2 border-t border-emerald-200 dark:border-emerald-800/50">
                    <input
                      type="checkbox"
                      checked={confirmedName}
                      onChange={e => setConfirmedName(e.target.checked)}
                      className="mt-0.5 rounded border-emerald-400 text-[#FF6B00] focus:ring-[#FF6B00]"
                    />
                    <span className="text-emerald-950 dark:text-emerald-100 font-semibold leading-snug">
                      I confirm the account name <strong>{resolvedName}</strong> is correct and should receive my automatic Paystack order payouts.
                    </span>
                  </label>
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {hasPayoutAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setFormError(null);
                    }}
                    className="px-4 h-10 rounded-xl border border-slate-300 dark:border-[#27272A] text-xs font-bold text-slate-700 dark:text-[#D4D4D8] hover:bg-slate-50 dark:hover:bg-[#1E2028]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving || !resolvedName || !confirmedName}
                  className="px-5 h-10 rounded-xl bg-[#FF6B00] hover:bg-[#e56000] text-white font-black text-xs flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{hasPayoutAccount ? 'Updating Subaccount...' : 'Saving Payout Account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{hasPayoutAccount ? 'Confirm & Update Payout Account' : 'Confirm & Save Payout Account'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
};
