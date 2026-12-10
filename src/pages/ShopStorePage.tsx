import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Baby,
  Check,
  Gift,
  HeartPulse,
  Laptop,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sprout,
  Tag,
  ToyBrick,
  Truck,
  Tv,
  X,
} from 'lucide-react';
import { useData, type ShopProductItem } from '../context/DataContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { getSafeUrl } from '../lib/media';
import { RichMediaViewer } from '../components/RichMediaViewer';

function getCategoryIcon(slug: string) {
  switch (slug) {
    case 'gift-items':
      return Gift;
    case 'toys-games':
      return ToyBrick;
    case 'baby-care':
      return Baby;
    case 'health-care':
      return HeartPulse;
    case 'fashion':
    case 'ladies-items':
      return Shirt;
    case 'home-appliances':
      return Tv;
    case 'skincare-beauty':
      return Sparkles;
    case 'electronics-gadgets':
      return Laptop;
    case 'organic-pantry':
      return Sprout;
    default:
      return Package;
  }
}

function safeParseArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function ShopStorePage() {
  const { categorySlug, productSlug } = useParams<{
    categorySlug?: string;
    productSlug?: string;
  }>();
  const navigate = useNavigate();
  const { lang, t } = useLanguage();
  const { shopCategories, shopProducts, loading } = useData();
  const { addItem, totalCount, subtotalNpr, setIsDrawerOpen } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>(categorySlug || 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [addedId, setAddedId] = useState<number | null>(null);

  // Quick-view / Detail modal product
  const [activeProduct, setActiveProduct] = useState<ShopProductItem | null>(null);
  const [modalVariant, setModalVariant] = useState('');
  const [modalQty, setModalQty] = useState(1);

  useEffect(() => {
    setSelectedCategory(categorySlug || 'all');
  }, [categorySlug]);

  useEffect(() => {
    if (productSlug && shopProducts.length > 0) {
      const matched = shopProducts.find((p) => p.slug === productSlug);
      if (matched) {
        setActiveProduct(matched);
        const vars = safeParseArray(matched.variantsJson);
        setModalVariant(vars[0] || 'Standard');
        setModalQty(1);
      }
    }
  }, [productSlug, shopProducts]);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, { en: string; ne: string }>();
    shopCategories.forEach((c) => map.set(c.slug, { en: c.nameEn, ne: c.nameNe }));
    return map;
  }, [shopCategories]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = shopProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (!q) return true;
      const hay = `${p.titleEn} ${p.titleNe} ${p.summaryEn} ${p.summaryNe} ${p.brand} ${p.sku} ${p.categorySlug}`.toLowerCase();
      return hay.includes(q);
    });
    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => a.priceNpr - b.priceNpr);
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => b.priceNpr - a.priceNpr);
    } else if (sortBy === 'newest') {
      list = [...list].sort((a, b) => b.id - a.id);
    }
    return list;
  }, [shopProducts, selectedCategory, searchTerm, sortBy]);

  const openProductModal = (prod: ShopProductItem) => {
    setActiveProduct(prod);
    const vars = safeParseArray(prod.variantsJson);
    setModalVariant(vars[0] || 'Standard');
    setModalQty(1);
  };

  const closeProductModal = () => {
    setActiveProduct(null);
    if (productSlug) {
      navigate('/shop', { replace: true });
    }
  };

  const handleQuickAdd = (prod: ShopProductItem) => {
    addItem(prod, 1);
    setAddedId(prod.id);
    window.setTimeout(() => {
      setAddedId((cur) => (cur === prod.id ? null : cur));
    }, 1400);
  };

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return shopProducts
      .filter((p) => p.categorySlug === activeProduct.categorySlug && p.id !== activeProduct.id)
      .slice(0, 3);
  }, [activeProduct, shopProducts]);

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Slim Store Value Strip */}
      <div className="bg-[#159447] text-white text-xs py-2 px-4 text-center font-medium">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            {t(
              'Free Nationwide Delivery across Nepal on orders NPR 2,500+',
              'रु. २,५०० माथिको अर्डरमा नेपालभर निःशुल्क डेलिभरी'
            )}
          </span>
          <span className="hidden sm:inline text-white/50">·</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {t('eSewa Wallet, Khalti & Cash on Delivery Accepted', 'eSewa, खल्ती र क्यास अन डेलिभरी उपलब्ध')}
          </span>
        </div>
      </div>

      {/* Storefront Editorial Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#159447]">
              {t('NagrikSewa Online Store · Direct Retail Marketplace', 'नागरिक सेवा अनलाइन स्टोर · प्रत्यक्ष बजार')}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102A43] leading-tight">
              {t(
                'Gifts, Baby Care, Skincare, Fashion & Home Appliances Delivered Across Nepal.',
                'उपहार, शिशु हेरचाह, स्किनकेयर, फेसन र घरायसी सामग्री — देशभर डेलिभरी।'
              )}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              {t(
                'Browse curated categories including Gift Items, Toys, Baby Care Products, Health Care Devices, Fashion, Ladies Items, Skincare, and Home Appliances with transparent NPR pricing.',
                'उपहार सामग्री, खेलौना, शिशु हेरचाह, स्वास्थ्य उपकरण, फेसन, लेडिज सामान, स्किनकेयर र घरायसी उपकरणहरू एउटै भरपर्दो अनलाइन पसलबाट अर्डर गर्नुहोस्।'
              )}
            </p>

            {/* Search & Bag Bar */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t(
                    'Search gift hampers, baby care, skincare, kettle, tote...',
                    'उपहार, बेबी केयर, स्किनकेयर, एयर फ्रायर वा ब्याग खोज्नुहोस्...'
                  )}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#159447]"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1a3e5e] text-white text-sm font-semibold transition-colors shrink-0 whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4 text-[#68D391]" aria-hidden="true" />
                <span>{t('Shopping Bag', 'मेरो ब्याग')}</span>
                <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-white/15 text-xs">
                  {totalCount}
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/9] shadow-sm">
              <img
                src={getSafeUrl('/src/assets/images/shop_hero_lifestyle_1796490723046.jpg')}
                alt={t('NagrikSewa Curated Shop Showcase', 'नागरिक सेवा सपिङ प्रदर्शनी')}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Category Strip */}
        <section aria-label={t('Shop Categories', 'पसल वर्गहरू')}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-[#102A43]">
              {t('Browse by Category', 'वर्ग अनुसार छान्नुहोस्')}
            </h2>
            <Link
              to="/dashboard/orders"
              className="text-xs font-semibold text-[#2385D1] hover:underline inline-flex items-center gap-1"
            >
              {t('My Orders & Bag', 'मेरो अर्डरहरू')}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                navigate('/shop');
              }}
              className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                selectedCategory === 'all'
                  ? 'border-[#159447] bg-emerald-50/70 text-[#102A43] shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <ShoppingBag className="w-5 h-5 text-[#159447] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{t('All Products', 'सबै सामान')}</div>
                <div className="text-[11px] text-slate-500 font-mono-tabular">
                  {shopProducts.length} {t('items', 'वस्तु')}
                </div>
              </div>
            </button>

            {shopCategories.map((cat) => {
              const Icon = getCategoryIcon(cat.slug);
              const count = shopProducts.filter((p) => p.categorySlug === cat.slug).length;
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    navigate(`/shop/category/${cat.slug}`);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                    active
                      ? 'border-[#159447] bg-emerald-50/70 text-[#102A43] shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon
                    className="w-5 h-5 shrink-0"
                    style={{ color: cat.accentColor || '#159447' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {lang === 'ne' ? cat.nameNe : cat.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-tabular">
                      {count} {t('items', 'वस्तु')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Sort + Active Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <div className="text-sm text-slate-600">
            {t('Showing', 'देखाइएको:')}{' '}
            <span className="font-semibold text-[#102A43] font-mono-tabular">
              {filteredProducts.length}
            </span>{' '}
            {selectedCategory !== 'all' && categoryNameMap.has(selectedCategory) ? (
              <>
                {t('products in', 'सामान —')}{' '}
                <strong className="text-[#102A43]">
                  {lang === 'ne'
                    ? categoryNameMap.get(selectedCategory)!.ne
                    : categoryNameMap.get(selectedCategory)!.en}
                </strong>
              </>
            ) : (
              t('products across all categories', 'सबै वर्गका सामानहरू')
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="shop-sort" className="text-xs font-semibold text-slate-600">
              {t('Sort:', 'क्रमबद्ध:')}
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#102A43]"
            >
              <option value="featured">{t('Featured First', 'विशेष प्राथमिकता')}</option>
              <option value="price_asc">{t('Price: Low to High', 'मूल्य: कमदेखि बढी')}</option>
              <option value="price_desc">{t('Price: High to Low', 'मूल्य: बढीदेखि कम')}</option>
              <option value="newest">{t('Newest Arrivals', 'नयाँ आगमन')}</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <Package className="w-10 h-10 text-slate-300 mx-auto" aria-hidden="true" />
            <h3 className="font-display font-bold text-[#102A43]">
              {t('No matching products found', 'कुनै मिल्दो सामान फेला परेन')}
            </h3>
            <p className="text-sm text-slate-500">
              {t('Try clearing your search filter or choosing another category.', 'खोज शब्द हटाउनुहोस् वा अर्को वर्ग छान्नुहोस्।')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                navigate('/shop');
              }}
              className="px-4 py-2 rounded-lg bg-[#102A43] text-white text-xs font-semibold"
            >
              {t('Reset Filters', 'फिल्टर रिसेट गर्नुहोस्')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((prod) => {
              const catInfo = categoryNameMap.get(prod.categorySlug);
              const catLabel = catInfo ? (lang === 'ne' ? catInfo.ne : catInfo.en) : prod.categorySlug;
              const discountPct =
                prod.originalPriceNpr > prod.priceNpr
                  ? Math.round(((prod.originalPriceNpr - prod.priceNpr) / prod.originalPriceNpr) * 100)
                  : 0;
              const isJustAdded = addedId === prod.id;

              return (
                <article
                  key={prod.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                >
                  <button
                    type="button"
                    onClick={() => openProductModal(prod)}
                    className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left group"
                  >
                    <img
                      src={prod.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                      alt={lang === 'ne' ? prod.titleNe : prod.titleEn}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        {catLabel}
                        {prod.brand ? ` · ${prod.brand}` : ''}
                        {discountPct > 0 ? ` · Save ${discountPct}%` : ''}
                      </div>

                      <button
                        type="button"
                        onClick={() => openProductModal(prod)}
                        className="text-left block w-full"
                      >
                        <h3 className="font-display font-semibold text-sm text-[#102A43] hover:text-[#159447] line-clamp-2 leading-snug">
                          {lang === 'ne' ? prod.titleNe : prod.titleEn}
                        </h3>
                      </button>

                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {lang === 'ne' ? prod.summaryNe : prod.summaryEn}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-bold text-[#102A43] font-mono-tabular">
                            NPR {prod.priceNpr.toLocaleString()}
                          </span>
                          {prod.originalPriceNpr > prod.priceNpr && (
                            <span className="text-xs text-slate-400 line-through font-mono-tabular">
                              NPR {prod.originalPriceNpr.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[11px] font-medium font-mono-tabular ${
                            prod.stockQty > 0 ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {prod.stockQty > 0
                            ? t('In Stock', 'स्टकमा छ')
                            : t('Out of Stock', 'स्टक सकियो')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={prod.stockQty <= 0}
                          onClick={() => handleQuickAdd(prod)}
                          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
                            isJustAdded
                              ? 'bg-[#102A43] text-white'
                              : 'bg-[#159447] hover:bg-[#117a3a] text-white'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              {t('Added to Bag', 'थपियो')}
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              {t('Add to Cart', 'कार्टमा थप्नुहोस्')}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openProductModal(prod)}
                          className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#102A43] hover:bg-slate-50 transition-colors"
                        >
                          {t('View', 'हेर्नुहोस्')}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Sticky Bottom Bag Summary when Cart Has Items */}
        {totalCount > 0 && (
          <div className="bg-[#102A43] text-white rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-[#68D391]" aria-hidden="true" />
              </div>
              <div>
                <div className="text-sm font-bold font-mono-tabular">
                  {totalCount} {t('item(s) in your Shopping Bag', 'वस्तु तपाईंको ब्यागमा छ')} · NPR{' '}
                  {subtotalNpr.toLocaleString()}
                </div>
                <div className="text-xs text-slate-300">
                  {subtotalNpr >= 2500
                    ? t('Free nationwide delivery unlocked!', 'नेपालभर निःशुल्क डेलिभरी लागू भयो!')
                    : t('Fast delivery across all 77 districts with eSewa or COD.', '७७ जिल्लामै छिटो डेलिभरी — eSewa वा COD।')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-[#159447] hover:bg-[#117a3a] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              {t('View Bag & Checkout', 'चेकआउट गर्नुहोस्')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Contiguous Product Detail Modal */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ne' ? activeProduct.titleNe : activeProduct.titleEn}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-5 py-3.5 flex items-center justify-between">
              <div className="text-xs font-medium text-slate-500">
                {activeProduct.brand || 'NagrikSewa Select'} · SKU {activeProduct.sku}
              </div>
              <button
                type="button"
                onClick={closeProductModal}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                aria-label={t('Close product detail', 'बन्द गर्नुहोस्')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-7">
              <div className="md:col-span-6 space-y-3">
                <RichMediaViewer
                  imageUrl={activeProduct.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                  videoUrl={activeProduct.videoUrl}
                  alt={lang === 'ne' ? activeProduct.titleNe : activeProduct.titleEn}
                />
              </div>

              <div className="md:col-span-6 space-y-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#159447]">
                    {categoryNameMap.get(activeProduct.categorySlug)?.[lang === 'ne' ? 'ne' : 'en'] ||
                      activeProduct.categorySlug}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102A43] mt-1">
                    {lang === 'ne' ? activeProduct.titleNe : activeProduct.titleEn}
                  </h2>
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold text-[#102A43] font-mono-tabular">
                    NPR {activeProduct.priceNpr.toLocaleString()}
                  </span>
                  {activeProduct.originalPriceNpr > activeProduct.priceNpr && (
                    <span className="text-sm text-slate-400 line-through font-mono-tabular">
                      NPR {activeProduct.originalPriceNpr.toLocaleString()}
                    </span>
                  )}
                  <span
                    className={`text-xs font-semibold ${
                      activeProduct.stockQty > 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    ·{' '}
                    {activeProduct.stockQty > 0
                      ? t(`In Stock (${activeProduct.stockQty})`, `स्टकमा (${activeProduct.stockQty})`)
                      : t('Out of Stock', 'स्टक सकियो')}
                  </span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'ne' ? activeProduct.descriptionNe : activeProduct.descriptionEn}
                </p>

                {safeParseArray(activeProduct.highlightsJson).length > 0 && (
                  <ul className="space-y-1.5 text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    {safeParseArray(activeProduct.highlightsJson).map((hl, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Tag className="w-3.5 h-3.5 text-[#159447] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {safeParseArray(activeProduct.variantsJson).length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-1.5">
                      {t('Select Option / Variant:', 'विकल्प / रंग छान्नुहोस्:')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {safeParseArray(activeProduct.variantsJson).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setModalVariant(v)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                            modalVariant === v
                              ? 'border-[#159447] bg-emerald-50 text-[#102A43]'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      className="p-2.5 text-slate-600 hover:text-[#102A43]"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-bold font-mono-tabular">{modalQty}</span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                      className="p-2.5 text-slate-600 hover:text-[#102A43]"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={activeProduct.stockQty <= 0}
                    onClick={() => {
                      addItem(activeProduct, modalQty, modalVariant);
                      closeProductModal();
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl border border-[#159447] text-[#159447] hover:bg-emerald-50 text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    {t('Add to Bag', 'ब्यागमा थप्नुहोस्')}
                  </button>

                  <button
                    type="button"
                    disabled={activeProduct.stockQty <= 0}
                    onClick={() => {
                      addItem(activeProduct, modalQty, modalVariant);
                      closeProductModal();
                      setIsDrawerOpen(true);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#159447] hover:bg-[#117a3a] text-white text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    {t('Buy Now', 'अहिले किन्नुहोस्')}
                  </button>
                </div>
              </div>
            </div>

            {relatedProducts.length > 0 && (
              <div className="px-5 sm:px-7 py-5 border-t border-slate-200 bg-slate-50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  {t('More from this Category', 'यस वर्गका थप सामानहरू')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {relatedProducts.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => openProductModal(rel)}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#159447] text-left transition-colors"
                    >
                      <img
                        src={rel.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                        alt={lang === 'ne' ? rel.titleNe : rel.titleEn}
                        className="w-14 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#102A43] truncate">
                          {lang === 'ne' ? rel.titleNe : rel.titleEn}
                        </div>
                        <div className="text-xs font-bold text-[#159447] font-mono-tabular">
                          NPR {rel.priceNpr.toLocaleString()}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
