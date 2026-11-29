import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Edit3, Check, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SavedAddress } from '../types';
import { NIGERIAN_STATES } from '../data/nigerianLocations';

interface SavedAddressesManagerProps {
  compact?: boolean;
}

export const SavedAddressesManager: React.FC<SavedAddressesManagerProps> = ({ compact = false }) => {
  const { savedAddresses, saveDeliveryAddresses, currentUser, notify } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [label, setLabel] = useState('Hostel');
  const [recipientName, setRecipientName] = useState(currentUser?.displayName || currentUser?.name || '');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [stateName, setStateName] = useState('Lagos');
  const [campus, setCampus] = useState('');
  const [landmark, setLandmark] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setLabel('Hostel');
    setRecipientName(currentUser?.displayName || currentUser?.name || '');
    setStreet('');
    setArea('');
    setStateName('Lagos');
    setCampus('');
    setLandmark('');
    setIsDefault(savedAddresses.length === 0);
  };

  const openNewForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setLabel(addr.label || 'Address');
    setRecipientName(addr.recipientName || '');
    setStreet(addr.street || '');
    setArea(addr.area || '');
    setStateName(addr.state || 'Lagos');
    setCampus(addr.campus || '');
    setLandmark(addr.landmark || '');
    setIsDefault(Boolean(addr.isDefault));
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!street.trim() || !area.trim() || !stateName.trim()) {
      notify('Please fill in street/hostel, area, and state.', 'error');
      return;
    }

    const newAddr: SavedAddress = {
      id: editingId || `addr_${Date.now()}`,
      label: label.trim() || 'Delivery Address',
      recipientName: recipientName.trim() || undefined,
      street: street.trim(),
      area: area.trim(),
      state: stateName.trim(),
      campus: campus.trim() || undefined,
      landmark: landmark.trim() || undefined,
      isDefault: isDefault || savedAddresses.length === 0,
    };

    let nextList: SavedAddress[];
    if (editingId) {
      nextList = savedAddresses.map(a => (a.id === editingId ? newAddr : a));
    } else {
      nextList = [...savedAddresses, newAddr];
    }

    if (newAddr.isDefault) {
      nextList = nextList.map(a => ({ ...a, isDefault: a.id === newAddr.id }));
    }

    setIsSaving(true);
    const ok = await saveDeliveryAddresses(nextList);
    setIsSaving(false);
    if (ok) {
      setShowForm(false);
      resetForm();
    }
  };

  const handleSetDefault = async (id: string) => {
    const nextList = savedAddresses.map(a => ({ ...a, isDefault: a.id === id }));
    await saveDeliveryAddresses(nextList);
  };

  const handleDelete = async (id: string) => {
    const filtered = savedAddresses.filter(a => a.id !== id);
    if (filtered.length > 0 && !filtered.some(a => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    await saveDeliveryAddresses(filtered);
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className={`${compact ? 'text-sm' : 'text-base'} font-extrabold text-[#111111] dark:text-white flex items-center gap-2`}>
            <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0" />
            <span>Saved Delivery Addresses</span>
          </h3>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
            Save your hostel, campus hub, or home address for faster checkout.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={openNewForm}
            className="min-h-[44px] px-4 py-2 rounded-full bg-[#111111] dark:bg-[#9FE870] text-white dark:text-[#111111] font-bold text-xs flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Address</span>
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-[#FAFAFB] dark:bg-[#1E2028] rounded-3xl border border-[#EFEFF2] dark:border-[#27272A] p-4 sm:p-5 space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-sm text-[#111111] dark:text-white">
              {editingId ? 'Edit Saved Address' : 'New Delivery Address'}
            </span>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="text-xs font-bold text-[#71717A] hover:text-[#111111] dark:hover:text-white px-2 py-1"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#111111] dark:text-white block">Label *</label>
              <input
                type="text"
                required
                maxLength={40}
                value={label}
                onChange={e => setLabel(e.target.value)}
                placeholder="e.g. Hostel, Campus Gate, Home"
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#111111] dark:text-white block">Recipient Name</label>
              <input
                type="text"
                maxLength={80}
                value={recipientName}
                onChange={e => setRecipientName(e.target.value)}
                placeholder="Who receives the order?"
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-[#111111] dark:text-white block">
              Street, Hostel, or Hall *
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={street}
              onChange={e => setStreet(e.target.value)}
              placeholder="e.g. Moremi Hall Room 204 or 12 Herbert Macaulay Way"
              className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#111111] dark:text-white block">Area / Neighborhood *</label>
              <input
                type="text"
                required
                maxLength={80}
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder="e.g. Akoka / Yaba"
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#111111] dark:text-white block">State *</label>
              <select
                value={stateName}
                onChange={e => setStateName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              >
                {NIGERIAN_STATES.map(s => (
                  <option key={s.state} value={s.state}>
                    {s.state}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-[#111111] dark:text-white block">Campus (Optional)</label>
              <input
                type="text"
                maxLength={60}
                value={campus}
                onChange={e => setCampus(e.target.value)}
                placeholder="e.g. UNILAG, OAU, UI"
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[#111111] dark:text-white block">Nearest Landmark (Optional)</label>
              <input
                type="text"
                maxLength={100}
                value={landmark}
                onChange={e => setLandmark(e.target.value)}
                placeholder="e.g. Beside Main Gate Bookshop"
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={e => setIsDefault(e.target.checked)}
              className="w-4 h-4 accent-[#FF6B00] rounded"
            />
            <span className="font-semibold text-[#111111] dark:text-white">
              Set as default delivery address
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="min-h-[44px] px-4 py-2 rounded-full border border-[#E4E4E7] dark:border-[#27272A] font-bold text-[#52525B] dark:text-[#A1A1AA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] text-white font-bold shadow-md shadow-[#FF6B00]/20 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}</span>
            </button>
          </div>
        </form>
      )}

      {savedAddresses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {savedAddresses.map(addr => (
            <div
              key={addr.id}
              className={`rounded-3xl p-4 border transition-all flex flex-col justify-between gap-3 min-w-0 ${
                addr.isDefault
                  ? 'bg-[#FFF8F3] dark:bg-[#1E1A16] border-[#FF6B00]/40 shadow-sm'
                  : 'bg-white dark:bg-[#15161C] border-[#EFEFF2] dark:border-[#27272A]'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[#111111] dark:text-white truncate">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#9FE870] text-[#111111] text-[10px] font-extrabold shrink-0">
                      Default
                    </span>
                  )}
                </div>
                {addr.recipientName && (
                  <p className="text-xs font-semibold text-[#52525B] dark:text-[#D4D4D8] truncate">
                    {addr.recipientName}
                  </p>
                )}
                <p className="text-xs text-[#3F3F46] dark:text-[#D4D4D8] break-words">
                  {addr.street}
                </p>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] break-words">
                  {[addr.area, addr.campus, addr.state].filter(Boolean).join(', ')}
                </p>
                {addr.landmark && (
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] italic break-words">
                    Landmark: {addr.landmark}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFEFF2] dark:border-[#27272A]">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => void handleSetDefault(addr.id)}
                    className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#FAFAFB] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] text-[11px] font-bold text-[#111111] dark:text-white hover:border-[#FF6B00] flex items-center gap-1"
                  >
                    <Star className="w-3 h-3 text-[#FF6B00]" />
                    <span>Make Default</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditForm(addr)}
                  className="min-h-[36px] px-3 py-1.5 rounded-full bg-[#FAFAFB] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] text-[11px] font-bold text-[#111111] dark:text-white hover:border-[#FF6B00] flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3 text-[#FF6B00]" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(addr.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-[11px] font-bold text-rose-600 dark:text-rose-300 flex items-center gap-1 ml-auto"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !showForm && (
          <div className="p-6 text-center rounded-3xl bg-[#FAFAFB] dark:bg-[#1E2028] border border-dashed border-[#E4E4E7] dark:border-[#27272A] space-y-2">
            <MapPin className="w-6 h-6 text-[#FF6B00] mx-auto" />
            <p className="text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA]">
              No saved delivery addresses yet. Add one so checkout takes one tap.
            </p>
          </div>
        )
      )}
    </div>
  );
};
