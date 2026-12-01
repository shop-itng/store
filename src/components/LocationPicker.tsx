import React, { useMemo, useState } from 'react';
import {
  NIGERIAN_STATES,
  NIGERIAN_UNIVERSITIES,
  POPULAR_NIGERIAN_UNIVERSITIES,
  NigerianUniversity,
  findNigerianUniversity,
  getStateLgas,
} from '../data/nigerianLocations';
import {
  MapPin,
  Search,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Compass,
} from 'lucide-react';

export interface LocationValue {
  state: string;
  city: string;
  campus: string;
  area: string;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  optional?: boolean;
  compact?: boolean;
  showUniversityQuestion?: boolean;
  label?: string;
  helperText?: string;
  areaPlaceholder?: string;
  areaInputRef?: React.RefObject<HTMLInputElement | null>;
  error?: string | null;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  optional = false,
  compact = false,
  label = 'Location (University or Town / Area)',
  helperText,
  areaPlaceholder = 'e.g. Enter your town, area or neighborhood',
  areaInputRef,
  error,
}) => {
  const matchedUni = useMemo(() => findNigerianUniversity(value.campus), [value.campus]);
  const [isUniListOpen, setIsUniListOpen] = useState(false);
  const [uniSearch, setUniSearch] = useState('');
  const [isCustomMode, setIsCustomMode] = useState<boolean>(() => {
    if (value.campus && !findNigerianUniversity(value.campus)) return true;
    if (!value.campus && value.area) return true;
    return false;
  });

  const filteredUniversities = useMemo(() => {
    const q = uniSearch.trim().toLowerCase();
    const list = q
      ? NIGERIAN_UNIVERSITIES.filter(
          u =>
            u.name.toLowerCase().includes(q) ||
            u.shortName.toLowerCase().includes(q) ||
            u.state.toLowerCase().includes(q) ||
            u.city.toLowerCase().includes(q) ||
            u.type.toLowerCase().includes(q) ||
            (u.aliases && u.aliases.some(a => a.toLowerCase().includes(q)))
        )
      : NIGERIAN_UNIVERSITIES;
    return list;
  }, [uniSearch]);

  const popularMatches = useMemo(() => {
    const q = uniSearch.trim().toLowerCase();
    if (!q) return POPULAR_NIGERIAN_UNIVERSITIES;
    return filteredUniversities.filter(u => u.isPopular);
  }, [uniSearch, filteredUniversities]);

  const otherMatches = useMemo(() => {
    return filteredUniversities.filter(u => !u.isPopular);
  }, [filteredUniversities]);

  const activeStateObj = useMemo(
    () => NIGERIAN_STATES.find(s => s.state === value.state) || null,
    [value.state]
  );

  const stateLgas = useMemo(() => getStateLgas(value.state), [value.state]);

  const suggestedAreas = useMemo(() => {
    if (!activeStateObj) return [];
    const cityObj = activeStateObj.cities.find(
      c => c.city.toLowerCase() === (value.city || '').toLowerCase()
    );
    if (cityObj) return cityObj.areas;
    return activeStateObj.cities.flatMap(c => c.areas).slice(0, 6);
  }, [activeStateObj, value.city]);

  const handleStateChange = (newState: string) => {
    const stateObj = NIGERIAN_STATES.find(s => s.state === newState);
    const defaultLga = stateObj?.lgas[0] || stateObj?.cities[0]?.city || '';
    onChange({
      ...value,
      state: newState,
      city: defaultLga,
    });
  };

  const handleCityChange = (newCity: string) => {
    onChange({
      ...value,
      city: newCity,
    });
  };

  const handleSelectUniversity = (uni: NigerianUniversity) => {
    const stateObj = NIGERIAN_STATES.find(s => s.state === uni.state);
    const lgaMatch =
      stateObj?.lgas.find(l => l.toLowerCase() === uni.city.toLowerCase()) ||
      stateObj?.lgas[0] ||
      uni.city;
    setIsCustomMode(false);
    setIsUniListOpen(false);
    setUniSearch('');
    onChange({
      state: uni.state,
      city: lgaMatch,
      campus: uni.shortName,
      area: value.area && value.area.trim() ? value.area : uni.city,
    });
  };

  const handleSelectOtherCustom = () => {
    setIsCustomMode(true);
    setIsUniListOpen(false);
    setUniSearch('');
    onChange({
      ...value,
      campus: '',
    });
    if (areaInputRef?.current) {
      window.setTimeout(() => areaInputRef.current?.focus(), 40);
    }
  };

  const handleClearUniversity = () => {
    setIsCustomMode(false);
    setIsUniListOpen(false);
    onChange({
      ...value,
      campus: '',
    });
  };

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {label && (
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <label className="text-xs font-bold text-[#111111] dark:text-white flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
            <span>
              {label}
              {optional ? ' (Optional)' : ' *'}
            </span>
          </label>
          {helperText && (
            <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">{helperText}</span>
          )}
        </div>
      )}

      {/* Searchable University / Custom Location Selector */}
      <div className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <button
            type="button"
            onClick={() => setIsUniListOpen(o => !o)}
            className="flex-1 min-w-0 flex items-center gap-2 text-left"
          >
            {isCustomMode ? (
              <Compass className="w-4 h-4 text-[#FF6B00] shrink-0" />
            ) : (
              <GraduationCap className="w-4 h-4 text-[#FF6B00] shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#111111] dark:text-white truncate">
                {matchedUni
                  ? `${matchedUni.shortName} — ${matchedUni.name}`
                  : value.campus
                    ? value.campus
                    : isCustomMode
                      ? 'Custom location (Area / Town / City)'
                      : 'Select Nigerian University or "Other / Not listed"'}
              </div>
              <div className="text-[10px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                {matchedUni
                  ? `${matchedUni.type} University · ${matchedUni.state}`
                  : isCustomMode
                    ? 'Not in a university — enter your area, town or city below'
                    : 'All Federal, State & Private universities + any town/area'}
              </div>
            </div>
            {isUniListOpen ? (
              <ChevronUp className="w-4 h-4 text-[#71717A] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#71717A] shrink-0" />
            )}
          </button>

          {(value.campus || isCustomMode) && (
            <button
              type="button"
              onClick={handleClearUniversity}
              title="Clear selection"
              className="p-1.5 rounded-full text-[#71717A] hover:text-[#111111] dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-[#27272A] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isUniListOpen && (
          <div className="border-t border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] p-2.5 space-y-2">
            {/* Search Box */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={uniSearch}
                onChange={e => setUniSearch(e.target.value)}
                placeholder="Search any university in Nigeria (e.g. UNILAG, FUNAAB, Babcock)..."
                className="w-full h-9 pl-8 pr-8 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
              />
              {uniSearch && (
                <button
                  type="button"
                  onClick={() => setUniSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Other / Custom Location Option */}
            <button
              type="button"
              onClick={handleSelectOtherCustom}
              className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                isCustomMode && !value.campus
                  ? 'bg-[#FFF4EC] dark:bg-[#2A1C12] border-[#FF6B00] text-[#FF6B00]'
                  : 'bg-[#FAFAFA] dark:bg-[#1E2028] border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white hover:border-[#FF6B00]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Compass className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                <span className="truncate">Other / My location is not listed (Type town, area or city)</span>
              </span>
              {isCustomMode && !value.campus && <Check className="w-3.5 h-3.5 shrink-0 text-[#FF6B00]" />}
            </button>

            {/* Universities List: Popular Universities First, Then Complete List */}
            <div className="max-h-56 overflow-y-auto divide-y divide-neutral-100 dark:divide-[#27272A] rounded-xl border border-[#EFEFF2] dark:border-[#27272A]">
              {filteredUniversities.length > 0 ? (
                <>
                  {popularMatches.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 bg-[#FAFAFA] dark:bg-[#1E2028] text-[10px] font-black uppercase tracking-wider text-[#FF6B00] sticky top-0 z-10 border-b border-neutral-100 dark:border-[#27272A]">
                        Popular Universities ({popularMatches.length})
                      </div>
                      <div className="divide-y divide-neutral-100 dark:divide-[#27272A]">
                        {popularMatches.map(uni => {
                          const selected =
                            matchedUni?.shortName === uni.shortName || value.campus === uni.shortName;
                          return (
                            <button
                              key={`pop-${uni.shortName}-${uni.name}`}
                              type="button"
                              onClick={() => handleSelectUniversity(uni)}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#FFF4EC] dark:bg-[#2A1C12]'
                                  : 'hover:bg-[#FAFAFA] dark:hover:bg-[#1E2028]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-[#111111] dark:text-white truncate">
                                  {uni.shortName} <span className="font-medium text-[#71717A] dark:text-[#A1A1AA]">· {uni.name}</span>
                                </div>
                                <div className="text-[10px] text-[#71717A] dark:text-[#A1A1AA]">
                                  {uni.type} · {uni.city}, {uni.state}
                                </div>
                              </div>
                              {selected && <Check className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {otherMatches.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 bg-[#FAFAFA] dark:bg-[#1E2028] text-[10px] font-black uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] sticky top-0 z-10 border-b border-neutral-100 dark:border-[#27272A]">
                        All Other Nigerian Universities ({otherMatches.length})
                      </div>
                      <div className="divide-y divide-neutral-100 dark:divide-[#27272A]">
                        {otherMatches.map(uni => {
                          const selected =
                            matchedUni?.shortName === uni.shortName || value.campus === uni.shortName;
                          return (
                            <button
                              key={`${uni.shortName}-${uni.name}`}
                              type="button"
                              onClick={() => handleSelectUniversity(uni)}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#FFF4EC] dark:bg-[#2A1C12]'
                                  : 'hover:bg-[#FAFAFA] dark:hover:bg-[#1E2028]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-[#111111] dark:text-white truncate">
                                  {uni.shortName} <span className="font-medium text-[#71717A] dark:text-[#A1A1AA]">· {uni.name}</span>
                                </div>
                                <div className="text-[10px] text-[#71717A] dark:text-[#A1A1AA]">
                                  {uni.type} · {uni.city}, {uni.state}
                                </div>
                              </div>
                              {selected && <Check className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-3 text-center space-y-2">
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    No university matched &ldquo;{uniSearch}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const typed = uniSearch.trim();
                      setIsCustomMode(true);
                      setIsUniListOpen(false);
                      setUniSearch('');
                      onChange({
                        ...value,
                        campus: '',
                        area: typed || value.area,
                      });
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#FF6B00] text-white text-xs font-bold"
                  >
                    Use &ldquo;{uniSearch.trim()}&rdquo; as my location
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* State + City + Custom Area / Town Input */}
      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-2.5`}>
        <div className="space-y-1 min-w-0">
          <label className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] block">
            State{optional ? '' : ' *'}
          </label>
          <select
            value={value.state}
            onChange={e => handleStateChange(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
          >
            {optional && <option value="">Select state (optional)</option>}
            {NIGERIAN_STATES.map(s => (
              <option key={s.state} value={s.state}>
                {s.state}
              </option>
            ))}
          </select>
        </div>

        {activeStateObj && stateLgas.length > 0 && (
          <div className="space-y-1 min-w-0">
            <label className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] block">
              Local Government (LGA)
            </label>
            <select
              value={value.city}
              onChange={e => handleCityChange(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
            >
              {optional && <option value="">Any LGA</option>}
              {stateLgas.map(lga => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
              {value.city && !stateLgas.includes(value.city) && value.city !== 'Other Town / Area' && (
                <option value={value.city}>{value.city}</option>
              )}
              <option value="Other Town / Area">Other Town / Area</option>
            </select>
          </div>
        )}

        <div className={`space-y-1 min-w-0 ${compact ? 'sm:col-span-2' : ''}`}>
          <label className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] block">
            {isCustomMode ? 'Custom Area, Town or City' : 'Area / Neighborhood'}
            {!optional && !value.campus ? ' *' : ''}
          </label>
          <input
            ref={areaInputRef}
            type="text"
            maxLength={100}
            required={!optional && !value.campus}
            value={value.area}
            onChange={e => onChange({ ...value, area: e.target.value })}
            placeholder={areaPlaceholder}
            className="w-full h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
          />
        </div>
      </div>

      {/* Quick popular area chips for selected state/LGA */}
      {suggestedAreas.length > 0 && !isUniListOpen && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold text-[#71717A] dark:text-[#A1A1AA]">Quick areas:</span>
          {suggestedAreas.slice(0, 6).map(area => (
            <button
              key={area}
              type="button"
              onClick={() => onChange({ ...value, area })}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                value.area.toLowerCase() === area.toLowerCase()
                  ? 'bg-[#111111] text-[#9FE870] border-[#111111]'
                  : 'bg-white dark:bg-[#15161C] text-[#52525B] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A] hover:border-[#FF6B00]'
              }`}
            >
              {area}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="text-[11px] text-rose-600 font-semibold">{error}</p>
      )}
    </div>
  );
};
