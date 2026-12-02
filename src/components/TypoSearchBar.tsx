import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  NIGERIAN_STATES,
  NIGERIAN_UNIVERSITIES,
  POPULAR_NIGERIAN_UNIVERSITIES,
  ALL_LOCATIONS_FILTER,
  isAllLocationsFilter,
} from '../data/nigerianLocations';
import { ProductCategory } from '../types';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  X,
  Clock,
  GraduationCap,
  ChevronDown,
  Check,
  ShieldCheck,
} from 'lucide-react';

const CATEGORIES: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'All Items' },
  { id: 'beads', label: 'Waist Beads & Jewelry' },
  { id: 'fragrance', label: 'Perfume Oils & Scents' },
  { id: 'bags', label: 'Crochet & Tote Bags' },
  { id: 'fashion', label: 'Fashion & Wear' },
  { id: 'decor', label: 'Art & Room Decor' },
];

export const TypoSearchBar: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedCampus,
    setSelectedCampus,
    selectedState,
    setSelectedState,
    selectedCity,
    setSelectedCity,
    selectedArea,
    setSelectedArea,
    priceFilter,
    setPriceFilter,
    sortBy,
    setSortBy,
    verifiedOnly,
    setVerifiedOnly,
    resetFilters,
    products,
    sellers,
  } = useApp();

  const [showFilters, setShowFilters] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const locationBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (locationBoxRef.current && !locationBoxRef.current.contains(e.target as Node)) {
        setIsLocationOpen(false);
      }
    };
    if (isLocationOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isLocationOpen]);

  // Recent Searches state: Stores the last 5 searches in localStorage
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shopit_recent_searches');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const addRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean || clean.length < 2) return;

    setRecentSearches(prev => {
      const filtered = prev.filter(t => t.toLowerCase() !== clean.toLowerCase());
      const updated = [clean, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('shopit_recent_searches', JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to save recent search', err);
      }
      return updated;
    });
  };

  const removeRecentSearch = (termToRemove: string) => {
    setRecentSearches(prev => {
      const updated = prev.filter(t => t.toLowerCase() !== termToRemove.toLowerCase());
      try {
        localStorage.setItem('shopit_recent_searches', JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to update recent searches', err);
      }
      return updated;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('shopit_recent_searches');
    } catch (err) {
      console.error('Failed to clear recent searches', err);
    }
  };

  const handleSelectRecent = (term: string) => {
    setSearchQuery(term);
    addRecentSearch(term);
    setIsSearchFocused(false);
  };

  // Cascading dropdown options: All 36 States + FCT & all 774 LGAs
  const activeStateObj = NIGERIAN_STATES.find(s => s.state === selectedState);
  const lgasList = activeStateObj ? activeStateObj.lgas : [];
  const activeCityAreas = useMemo(() => {
    if (!activeStateObj) return [];
    if (selectedCity !== 'all') {
      const matched = activeStateObj.cities.find(
        c => c.city.toLowerCase() === selectedCity.toLowerCase()
      );
      if (matched) return matched.areas;
    }
    return Array.from(new Set(activeStateObj.cities.flatMap(c => c.areas)));
  }, [activeStateObj, selectedCity]);

  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName);
    setSelectedCity('all');
    setSelectedArea('all');
  };

  const handleCityChange = (cityName: string) => {
    setSelectedCity(cityName);
    setSelectedArea('all');
  };

  // Custom / non-university locations dynamically gathered from active products and shops
  const liveCustomLocations = useMemo(() => {
    const seen = new Set<string>();
    const uniSet = new Set(NIGERIAN_UNIVERSITIES.map(u => u.shortName.toLowerCase()));
    const result: string[] = [];
    const addLoc = (raw?: string) => {
      const clean = (raw || '').trim();
      if (!clean || isAllLocationsFilter(clean)) return;
      const lower = clean.toLowerCase();
      if (uniSet.has(lower) || seen.has(lower)) return;
      seen.add(lower);
      result.push(clean);
    };
    products.forEach(p => {
      addLoc(p.locationArea);
      addLoc(p.location?.area);
      addLoc(p.sellerCampus);
    });
    sellers.forEach(s => {
      addLoc(s.locationArea);
      addLoc(s.location?.area);
      addLoc(s.campus);
    });
    return result.sort((a, b) => a.localeCompare(b));
  }, [products, sellers]);

  const filteredCustomLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return liveCustomLocations.slice(0, 12);
    return liveCustomLocations.filter(loc => loc.toLowerCase().includes(q));
  }, [liveCustomLocations, locationQuery]);

  const filteredUniversities = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return NIGERIAN_UNIVERSITIES;
    return NIGERIAN_UNIVERSITIES.filter(
      u =>
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.state.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.type.toLowerCase().includes(q) ||
        (u.aliases && u.aliases.some(a => a.toLowerCase().includes(q)))
    );
  }, [locationQuery]);

  const popularUniversities = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return POPULAR_NIGERIAN_UNIVERSITIES;
    return filteredUniversities.filter(u => u.isPopular);
  }, [locationQuery, filteredUniversities]);

  const otherUniversities = useMemo(
    () => filteredUniversities.filter(u => !u.isPopular),
    [filteredUniversities]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    !isAllLocationsFilter(selectedCampus) ||
    selectedState !== 'all' ||
    selectedCity !== 'all' ||
    selectedArea !== 'all' ||
    priceFilter !== 'all' ||
    verifiedOnly ||
    sortBy !== 'newest';

  const activeLocationLabel = !isAllLocationsFilter(selectedCampus)
    ? selectedCampus
    : selectedArea !== 'all'
    ? selectedArea
    : selectedState !== 'all'
    ? selectedState
    : 'All Locations';

  return (
    <div className="space-y-3.5 min-w-0 w-full">
      {/* Search Input & Location Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3">
        {/* Search input with Recent Searches Dropdown */}
        <div className="relative sm:col-span-6 min-w-0">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#A1A1AA] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => {
              setTimeout(() => setIsSearchFocused(false), 200);
              if (searchQuery.trim().length >= 2) {
                addRecentSearch(searchQuery);
              }
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (searchQuery.trim().length >= 2) {
                  addRecentSearch(searchQuery);
                }
                setIsSearchFocused(false);
                (e.target as HTMLElement).blur();
              }
            }}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search beads, perfume oils, crochet bags, locations..."
            className="w-full h-11 pl-10 pr-9 rounded-full bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] text-xs sm:text-sm text-[#111111] dark:text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/15 transition-all font-medium shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Recent Searches Floating Dropdown (Last 5 searches) */}
          {isSearchFocused && recentSearches.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-2xl shadow-xl p-3 space-y-2.5 animate-modal-enter">
              <div className="flex items-center justify-between text-xs pb-1.5 border-b border-neutral-100 dark:border-[#27272A]">
                <div className="flex items-center gap-1.5 font-bold text-[#111111] dark:text-white">
                  <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Recent Searches</span>
                </div>
                <button
                  type="button"
                  onMouseDown={e => {
                    e.preventDefault();
                    clearAllRecentSearches();
                  }}
                  className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#FF6B00] transition-colors"
                >
                  Clear all
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {recentSearches.map(term => (
                  <div
                    key={term}
                    onMouseDown={e => {
                      e.preventDefault();
                      handleSelectRecent(term);
                    }}
                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F4F4F5] dark:bg-[#1E2028] hover:bg-[#111111] hover:text-[#9FE870] rounded-full text-xs font-semibold text-[#111111] dark:text-white transition-all cursor-pointer"
                  >
                    <Clock className="w-3 h-3 text-[#71717A] dark:text-[#A1A1AA] group-hover:text-[#9FE870]" />
                    <span>{term}</span>
                    <button
                      type="button"
                      onMouseDown={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeRecentSearch(term);
                      }}
                      className="text-[#A1A1AA] hover:text-red-500 ml-0.5 p-0.5 rounded-full"
                      title="Remove"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Location Picker (All Nigerian Universities + Custom Towns/Areas) + Filters Button */}
        <div className="grid grid-cols-12 sm:contents gap-2">
          <div ref={locationBoxRef} className="relative col-span-8 sm:col-span-4 min-w-0">
            <button
              type="button"
              onClick={() => setIsLocationOpen(prev => !prev)}
              aria-label="Filter by university or custom location"
              className={`w-full h-11 pl-3.5 pr-3 rounded-full border flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold transition-all shadow-2xs ${
                !isAllLocationsFilter(selectedCampus)
                  ? 'bg-[#FFF7F0] dark:bg-[#1E2028] border-[#FF6B00] text-[#111111] dark:text-white'
                  : 'bg-white dark:bg-[#15161C] border-neutral-200 dark:border-[#27272A] text-[#111111] dark:text-white hover:border-[#FF6B00]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span className="truncate">{activeLocationLabel}</span>
              </span>
              <ChevronDown className="w-4 h-4 text-[#71717A] dark:text-[#A1A1AA] shrink-0" />
            </button>

            {isLocationOpen && (
              <div className="absolute top-full left-0 mt-1.5 z-50 w-[min(calc(100vw-2rem),320px)] sm:w-full sm:min-w-[280px] bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-2xl shadow-2xl p-2.5 space-y-2 animate-modal-enter">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] pointer-events-none" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={e => setLocationQuery(e.target.value)}
                    placeholder="Search university, town or area..."
                    autoFocus
                    className="w-full h-9 pl-8 pr-7 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs font-medium text-[#111111] dark:text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#FF6B00]"
                  />
                  {locationQuery && (
                    <button
                      type="button"
                      onClick={() => setLocationQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1 pr-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCampus(ALL_LOCATIONS_FILTER);
                      setIsLocationOpen(false);
                      setLocationQuery('');
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between transition-colors ${
                      isAllLocationsFilter(selectedCampus)
                        ? 'bg-[#111111] text-[#9FE870]'
                        : 'text-[#111111] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#1E2028]'
                    }`}
                  >
                    <span>All Locations (Nigeria)</span>
                    {isAllLocationsFilter(selectedCampus) && <Check className="w-3.5 h-3.5" />}
                  </button>

                  {locationQuery.trim().length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCampus(locationQuery.trim());
                        setIsLocationOpen(false);
                        setLocationQuery('');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold bg-[#FFF7F0] dark:bg-[#271C14] text-[#FF6B00] hover:bg-[#FFEDE0] flex items-center gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Filter by &ldquo;{locationQuery.trim()}&rdquo;</span>
                    </button>
                  )}

                  {filteredCustomLocations.length > 0 && (
                    <div className="pt-1">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                        Areas &amp; Towns
                      </div>
                      {filteredCustomLocations.map(areaName => {
                        const active = selectedCampus.toLowerCase() === areaName.toLowerCase();
                        return (
                          <button
                            key={areaName}
                            type="button"
                            onClick={() => {
                              setSelectedCampus(areaName);
                              setIsLocationOpen(false);
                              setLocationQuery('');
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                              active
                                ? 'bg-[#111111] text-[#9FE870]'
                                : 'text-[#111111] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#1E2028]'
                            }`}
                          >
                            <span className="truncate flex items-center gap-1.5">
                              <MapPin className="w-3 h-3 text-[#FF6B00] shrink-0" />
                              <span className="truncate">{areaName}</span>
                            </span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {popularUniversities.length > 0 && (
                    <div className="pt-1">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#FF6B00] flex items-center gap-1">
                        <GraduationCap className="w-3 h-3 text-[#FF6B00]" />
                        <span>Popular Universities ({popularUniversities.length})</span>
                      </div>
                      {popularUniversities.map(uni => {
                        const active = selectedCampus.toLowerCase() === uni.shortName.toLowerCase();
                        return (
                          <button
                            key={'pop-' + uni.shortName + uni.name}
                            type="button"
                            onClick={() => {
                              setSelectedCampus(uni.shortName);
                              setIsLocationOpen(false);
                              setLocationQuery('');
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-left transition-colors flex items-center justify-between gap-2 ${
                              active
                                ? 'bg-[#111111] text-[#9FE870]'
                                : 'text-[#111111] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#1E2028]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{uni.shortName}</div>
                              <div className={`text-[10px] truncate ${active ? 'text-white/75' : 'text-[#71717A] dark:text-[#A1A1AA]'}`}>
                                {uni.name} · {uni.state}
                              </div>
                            </div>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-1">
                    <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1">
                      <GraduationCap className="w-3 h-3 text-[#FF6B00]" />
                      <span>All Nigerian Universities ({otherUniversities.length})</span>
                    </div>
                    {filteredUniversities.length > 0 ? (
                      otherUniversities.map(uni => {
                        const active = selectedCampus.toLowerCase() === uni.shortName.toLowerCase();
                        return (
                          <button
                            key={uni.shortName + uni.name}
                            type="button"
                            onClick={() => {
                              setSelectedCampus(uni.shortName);
                              setIsLocationOpen(false);
                              setLocationQuery('');
                            }}
                            className={`w-full px-3 py-1.5 rounded-xl text-left transition-colors flex items-center justify-between gap-2 ${
                              active
                                ? 'bg-[#111111] text-[#9FE870]'
                                : 'text-[#111111] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#1E2028]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{uni.shortName}</div>
                              <div className={`text-[10px] truncate ${active ? 'text-white/75' : 'text-[#71717A] dark:text-[#A1A1AA]'}`}>
                                {uni.name} · {uni.state}
                              </div>
                            </div>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })
                    ) : (
                      <p className="px-3 py-2 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                        No matching university. Tap &ldquo;Filter by&rdquo; above for any custom town or area.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="col-span-4 sm:col-span-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`w-full h-11 px-3 rounded-full border flex items-center justify-center gap-1.5 text-xs font-bold transition-all shadow-2xs ${
                showFilters || verifiedOnly || selectedState !== 'all' || selectedCity !== 'all' || selectedArea !== 'all' || priceFilter !== 'all' || sortBy !== 'newest'
                  ? 'bg-[#111111] dark:bg-stone-800 text-[#9FE870] border-[#111111] dark:border-stone-700'
                  : 'bg-white dark:bg-[#15161C] text-[#111111] dark:text-white border-neutral-200 dark:border-[#27272A] hover:border-[#FF6B00]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <span>Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expanded State > City > Area & Price/Sort Filter Drawer */}
      {showFilters && (
        <div className="p-4 bg-white dark:bg-[#15161C] rounded-3xl border border-neutral-200 dark:border-[#27272A] space-y-4 shadow-sm animate-modal-enter">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider mb-1">
                State
              </label>
              <select
                value={selectedState}
                onChange={e => handleStateChange(e.target.value)}
                aria-label="Filter by state"
                className="w-full h-10 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
              >
                <option value="all">All States</option>
                {NIGERIAN_STATES.map(s => (
                  <option key={s.state} value={s.state}>
                    {s.state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider mb-1">
                Local Government (LGA)
              </label>
              <select
                disabled={selectedState === 'all'}
                value={selectedCity}
                onChange={e => handleCityChange(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00] disabled:bg-[#F4F4F5] dark:disabled:bg-[#15161C] disabled:text-[#A1A1AA]"
              >
                <option value="all">
                  {selectedState === 'all' ? 'Select State first' : `All LGAs (${lgasList.length})`}
                </option>
                {lgasList.map(lga => (
                  <option key={lga} value={lga}>
                    {lga}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider mb-1">
                Area / Town
              </label>
              <select
                disabled={selectedState === 'all'}
                value={selectedArea}
                onChange={e => setSelectedArea(e.target.value)}
                className="w-full h-10 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-bold text-[#FF6B00] focus:outline-none focus:border-[#FF6B00] disabled:bg-[#F4F4F5] dark:disabled:bg-[#15161C] disabled:text-[#A1A1AA]"
              >
                <option value="all">
                  {selectedState === 'all' ? 'Select State first' : 'All Areas'}
                </option>
                {activeCityAreas.map(a => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider mb-1">
                Price Range
              </label>
              <select
                value={priceFilter}
                onChange={e => setPriceFilter(e.target.value as any)}
                className="w-full h-10 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
              >
                <option value="all">All Prices</option>
                <option value="under2k">Under ₦2,000</option>
                <option value="2k-5k">₦2,000 – ₦5,000</option>
                <option value="5k-10k">₦5,000 – ₦10,000</option>
                <option value="above10k">Above ₦10,000</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] uppercase tracking-wider mb-1">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="w-full h-10 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
              >
                <option value="newest">Newest First</option>
                <option value="verified_first">Verified Sellers First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="top_rated">Top Rated</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Quick Recent Searches Chips Row */}
      {recentSearches.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
          <span className="text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1 shrink-0 mr-1">
            <Clock className="w-3 h-3 text-[#FF6B00]" />
            <span>Recent:</span>
          </span>
          {recentSearches.map(term => (
            <div
              key={term}
              onClick={() => handleSelectRecent(term)}
              className="inline-flex items-center gap-1 px-3 py-1 bg-white dark:bg-[#15161C] hover:bg-[#111111] hover:text-[#9FE870] border border-neutral-200 dark:border-[#27272A] rounded-full text-[11px] font-semibold text-[#3F3F46] dark:text-[#F4F4F5] transition-all cursor-pointer shrink-0 group"
            >
              <span>{term}</span>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  removeRecentSearch(term);
                }}
                className="text-[#A1A1AA] hover:text-red-500 ml-0.5 p-0.5 rounded-full"
                title="Remove"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={clearAllRecentSearches}
            className="text-[10px] text-[#A1A1AA] hover:text-[#FF6B00] font-bold shrink-0 ml-1 underline cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {/* Soft Category Pills + Verified Sellers Toggle (wrap safely without horizontal overflow) */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs w-full">
        {CATEGORIES.map(cat => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`h-9 px-3.5 rounded-full font-bold transition-all flex items-center gap-1.5 text-xs ${
                isActive
                  ? 'bg-[#111111] text-[#9FE870] shadow-xs'
                  : 'bg-white dark:bg-[#15161C] text-[#3F3F46] dark:text-white border border-neutral-200/80 dark:border-[#27272A] hover:border-[#FF6B00]'
              }`}
            >
              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />}
              <span>{cat.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setVerifiedOnly(!verifiedOnly)}
          className={`h-9 px-3.5 rounded-full font-bold transition-all flex items-center gap-1.5 text-xs ${
            verifiedOnly
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-white dark:bg-[#15161C] text-emerald-800 dark:text-[#9FE870] border border-emerald-200 dark:border-emerald-800 hover:border-emerald-500'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Verified Sellers</span>
        </button>
      </div>

      {/* Active filters summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#71717A] dark:text-[#A1A1AA] pt-1 px-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold">Filtering:</span>
            {!isAllLocationsFilter(selectedCampus) && (
              <span className="font-bold text-[#FF6B00]">Location: {selectedCampus}</span>
            )}
            {selectedState !== 'all' && (
              <span className="font-bold text-[#111111] dark:text-white">· State: {selectedState}</span>
            )}
            {selectedCity !== 'all' && (
              <span className="font-bold text-[#111111] dark:text-white">· LGA: {selectedCity}</span>
            )}
            {selectedArea !== 'all' && (
              <span className="font-bold text-[#FF6B00]">· Area: {selectedArea}</span>
            )}
            {selectedCategory !== 'all' && (
              <span className="font-bold text-[#111111] dark:text-white">
                · {CATEGORIES.find(c => c.id === selectedCategory)?.label}
              </span>
            )}
            {verifiedOnly && (
              <span className="font-bold text-emerald-700 dark:text-[#9FE870]">· Verified Sellers Only</span>
            )}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs text-[#FF6B00] hover:underline font-bold"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};
