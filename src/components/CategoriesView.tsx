import React from 'react';
import { useApp } from '../context/AppContext';
import { ProductCategory } from '../types';
import { ProductCard } from './ProductCard';
import {
  ArrowLeft,
  Sparkles,
  Lamp,
  Palette,
  Grid2X2,
  ArrowRight,
  Search,
} from 'lucide-react';

export interface CategoryTileMeta {
  id: ProductCategory;
  name: string;
  shortName: string;
  description: string;
  image?: string;
  accentGradient: string;
}

export const CATEGORY_ITEMS: CategoryTileMeta[] = [
  {
    id: 'beads',
    name: 'Beads & Jewelry',
    shortName: 'Beads',
    description: 'Waist beads, bracelets & custom charms',
    image: '/images/cat_beads.jpg',
    accentGradient: 'from-[#FFF0E5] to-[#FFE2CC] dark:from-[#2A170A] dark:to-[#3A1E0D]',
  },
  {
    id: 'fragrance',
    name: 'Fragrance & Scents',
    shortName: 'Fragrance',
    description: 'Long-lasting perfume oils & body mists',
    image: '/images/cat_fragrance.jpg',
    accentGradient: 'from-[#ECFDF5] to-[#D1FAE5] dark:from-[#0A2619] dark:to-[#113825]',
  },
  {
    id: 'bags',
    name: 'Crochet & Bags',
    shortName: 'Bags',
    description: 'Handmade totes, pouches & knit bags',
    image: '/images/cat_bags.jpg',
    accentGradient: 'from-[#FFF7ED] to-[#FFEDD5] dark:from-[#291B0B] dark:to-[#38240E]',
  },
  {
    id: 'fashion',
    name: 'Fashion & Wear',
    shortName: 'Fashion',
    description: 'Tees, bucket hats, thrift & wearables',
    image: '/images/cat_fashion.jpg',
    accentGradient: 'from-[#F4F4F5] to-[#E4E4E7] dark:from-[#1E2028] dark:to-[#27272A]',
  },
  {
    id: 'decor',
    name: 'Room Decor',
    shortName: 'Decor',
    description: 'Soy candles, resin trays & room pieces',
    accentGradient: 'from-[#FFF4EC] to-[#DDF9CC] dark:from-[#1F1A14] dark:to-[#142619]',
  },
  {
    id: 'crafts',
    name: 'Custom Crafts',
    shortName: 'Crafts',
    description: 'Art prints, journals & bespoke gifts',
    accentGradient: 'from-[#F0FDF4] to-[#FFE8D6] dark:from-[#112419] dark:to-[#2B190E]',
  },
];

export const CategoriesView: React.FC = () => {
  const {
    products,
    selectedCategory,
    setSelectedCategory,
    setActiveView,
    searchQuery,
    setSearchQuery,
  } = useApp();

  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const activeCategoryProducts = React.useMemo(() => {
    const clean = searchQuery.trim().toLowerCase();
    return products.filter(p => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (clean) {
        return (
          p.title.toLowerCase().includes(clean) ||
          p.description.toLowerCase().includes(clean) ||
          p.sellerShopName.toLowerCase().includes(clean)
        );
      }
      return true;
    });
  }, [products, selectedCategory, searchQuery]);

  const handleOpenCategory = (catId: ProductCategory) => {
    setSelectedCategory(catId);
    setActiveView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="w-10 h-10 rounded-full bg-white dark:bg-[#15161C] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center text-[#111111] dark:text-white shadow-xs shrink-0 hover:border-[#FF6B00]"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#111111] dark:text-white tracking-tight truncate">
              Categories
            </h1>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">
              Explore handmade crafts by collection
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleOpenCategory('all')}
          className="px-4 py-2 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-bold shrink-0 flex items-center gap-1.5"
        >
          <Grid2X2 className="w-3.5 h-3.5" />
          <span>All ({products.length})</span>
        </button>
      </div>

      {/* Quick Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#A1A1AA] pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search inside categories..."
          className="w-full h-11 pl-11 pr-4 rounded-full bg-white dark:bg-[#15161C] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-white placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#FF6B00] shadow-2xs"
        />
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {CATEGORY_ITEMS.map(cat => {
          const isSelected = selectedCategory === cat.id;
          const count = categoryCounts[cat.id] || 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
              className={`group text-left rounded-3xl p-3.5 sm:p-4 bg-white dark:bg-[#15161C] border transition-all shadow-xs hover:shadow-md flex flex-col justify-between gap-3 h-full ${
                isSelected
                  ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/20'
                  : 'border-[#E4E4E7]/80 dark:border-[#27272A] hover:border-[#FF6B00]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-gradient-to-br ${cat.accentGradient} flex items-center justify-center shrink-0 shadow-xs`}
                >
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : cat.id === 'decor' ? (
                    <Lamp className="w-6 h-6 text-[#FF6B00]" />
                  ) : (
                    <Palette className="w-6 h-6 text-[#16A34A]" />
                  )}
                </div>

                <span className="text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] tabular-nums">
                  {count} {count === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-bold text-[#111111] dark:text-white truncate flex items-center justify-between gap-1">
                  <span className="truncate">{cat.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF6B00] opacity-70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
                <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] line-clamp-2 leading-snug">
                  {cat.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Preview of Selected Category Items */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111] dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#FF6B00]" />
              <span>
                {selectedCategory === 'all'
                  ? 'All Marketplace Items'
                  : CATEGORY_ITEMS.find(c => c.id === selectedCategory)?.name || 'Category Items'}
              </span>
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              {activeCategoryProducts.length} handmade item{activeCategoryProducts.length === 1 ? '' : 's'} available
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenCategory(selectedCategory)}
            className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Open in Home</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeCategoryProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {activeCategoryProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-[#15161C] border border-[#E4E4E7] dark:border-[#27272A] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#111111] dark:text-white">
              No items in this category yet
            </p>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Try selecting another category or viewing all available items.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="px-5 py-2.5 btn-brand-primary text-xs"
            >
              Show All Categories
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
