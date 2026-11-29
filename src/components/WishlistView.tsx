import React from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from './ProductCard';
import { Heart, ArrowLeft, ShoppingBag } from 'lucide-react';

export const WishlistView: React.FC = () => {
  const { wishlist, products, setActiveView } = useApp();

  const savedProducts = products.filter(p => wishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6 pb-24 md:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setActiveView('catalog')}
          className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#FF6B00] fill-[#FF6B00]" />
          <span>Saved Crafts ({savedProducts.length})</span>
        </h1>
      </div>

      {savedProducts.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {savedProducts.map((p, idx) => (
            <ProductCard key={p.id} product={p} index={idx} />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-[#EFEFF2] dark:border-[#27272A] shadow-sm p-10 text-center max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7 text-[#FF6B00]" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Your wishlist is empty</h2>
          <p className="text-xs text-slate-500 dark:text-[#A1A1AA] leading-relaxed">
            Tap the heart icon on any handmade waist beads, scent oil, or crochet bag to save it here.
          </p>
          <button
            onClick={() => setActiveView('catalog')}
            className="min-h-[44px] px-6 py-2.5 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] text-white text-xs font-bold rounded-full shadow-md shadow-[#FF6B00]/20 hover:opacity-95 transition-all"
          >
            Explore Campus Crafts
          </button>
        </div>
      )}
    </div>
  );
};
