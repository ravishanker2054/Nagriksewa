import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';

interface PlacedOrderSummary {
  id: number;
  orderNo: string;
  totalNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
}

export function CartDrawer() {
  const { lang, t } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const { provinces, districts } = useData();
  const {
    items,
    totalCount,
    subtotalNpr,
    deliveryFeeNpr,
    totalNpr,
    isDrawerOpen,
    setIsDrawerOpen,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [province, setProvince] = useState('Bagmati Province');
  const [district, setDistrict] = useState('Kathmandu');
  const [shippingAddress, setShippingAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'esewa' | 'khalti' | 'bank_transfer'>('esewa');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderSummary | null>(null);
  const [verifyingEsewa, setVerifyingEsewa] = useState(false);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.fullName || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
      setCustomerEmail((prev) => prev || profile.email || '');
      setShippingAddress((prev) => prev || profile.address || '');
    }
  }, [profile]);

  useEffect(() => {
    if (isDrawerOpen && items.length > 0 && step === 'success') {
      setStep('cart');
    }
  }, [isDrawerOpen, items.length, step]);

  if (!isDrawerOpen) return null;

  const remainingForFreeDelivery = Math.max(0, 2500 - subtotalNpr);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const reqPayload = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          province,
          district,
          shippingAddress,
          customerNote,
          paymentMethod,
          items: items.map((it) => ({
            productId: it.productId,
            variant: it.variant,
            quantity: it.quantity,
          })),
        }),
      };
      const res = user
        ? await authFetch('/api/shop/orders', reqPayload)
        : await fetch('/api/shop/orders', reqPayload);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not place order.');
      }
      setPlacedOrder(data.order);
      clearCart();
      setStep('success');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Order placement failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteEsewaNow = async () => {
    if (!placedOrder || !user) return;
    setVerifyingEsewa(true);
    try {
      const res = await authFetch(`/api/shop/orders/${placedOrder.id}/esewa-pay`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'eSewa payment confirmation failed.');
      setPlacedOrder(data.order);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setVerifyingEsewa(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t('Shopping Bag', 'सपिङ ब्याग')}
    >
      <div
        className="flex-1"
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#102A43] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#68D391]" aria-hidden="true" />
            <div>
              <h2 className="font-display font-bold text-base leading-tight">
                {step === 'checkout'
                  ? t('Checkout & Delivery', 'चेकआउट र डेलिभरी')
                  : step === 'success'
                  ? t('Order Confirmed', 'अर्डर दर्ता भयो')
                  : t('Your Shopping Bag', 'तपाईंको सपिङ ब्याग')}
              </h2>
              {step !== 'success' && (
                <p className="text-xs text-slate-300 font-mono-tabular">
                  {totalCount} {t('item(s)', 'सामान')} · NPR {subtotalNpr.toLocaleString()}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={t('Close bag', 'बन्द गर्नुहोस्')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress Strip */}
        {step === 'cart' && items.length > 0 && (
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-100 text-xs text-emerald-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#159447] shrink-0" aria-hidden="true" />
            {remainingForFreeDelivery === 0 ? (
              <span className="font-medium">
                {t(
                  'Unlocked FREE nationwide delivery across Nepal!',
                  'नेपालभर निःशुल्क डेलिभरी सुविधा प्राप्त भयो!'
                )}
              </span>
            ) : (
              <span>
                {t(
                  `Add NPR ${remainingForFreeDelivery.toLocaleString()} more for FREE delivery across Nepal.`,
                  `निःशुल्क डेलिभरीको लागि थप रु. ${remainingForFreeDelivery.toLocaleString()} को सामान थप्नुहोस्।`
                )}
              </span>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'success' && placedOrder ? (
            <div className="py-6 space-y-5">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-11 h-11 text-[#159447] mx-auto" aria-hidden="true" />
                <h3 className="font-display font-bold text-lg text-[#102A43]">
                  {t('Order Placed Successfully!', 'तपाईंको अर्डर सफलतापूर्वक दर्ता भयो!')}
                </h3>
                <p className="text-xs text-slate-600">
                  {t('Order Reference Number:', 'अर्डर सन्दर्भ नम्बर:')}
                </p>
                <p className="text-lg font-mono font-bold text-[#102A43] tracking-wide">
                  {placedOrder.orderNo}
                </p>
                <p className="text-xs text-slate-700 font-mono-tabular">
                  {t('Total Payable:', 'कुल रकम:')} NPR {placedOrder.totalNpr.toLocaleString()} ·{' '}
                  {placedOrder.paymentMethod.toUpperCase()} ({placedOrder.paymentStatus.replace(/_/g, ' ')})
                </p>
                {placedOrder.paymentRef && (
                  <p className="text-[11px] font-mono text-emerald-800">
                    Ref: {placedOrder.paymentRef}
                  </p>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              {placedOrder.paymentMethod === 'esewa' && placedOrder.paymentStatus !== 'paid' && user && (
                <button
                  type="button"
                  onClick={handleCompleteEsewaNow}
                  disabled={verifyingEsewa}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#60BB46] hover:bg-[#52a63b] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <CreditCard className="w-4 h-4" />
                  {verifyingEsewa
                    ? t('Confirming eSewa...', 'eSewa पुष्टि हुँदैछ...')
                    : t('Complete eSewa Payment Now', 'अहिले नै eSewa बाट भुक्तानी पूरा गर्नुहोस्')}
                </button>
              )}

              <div className="grid grid-cols-1 gap-2.5 pt-2">
                {user && (
                  <Link
                    to="/dashboard/orders"
                    onClick={() => setIsDrawerOpen(false)}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#102A43] text-white font-medium text-sm text-center hover:bg-[#1a3e5e] transition-colors"
                  >
                    {t('View in My Dashboard Orders', 'मेरो ड्यासबोर्डमा अर्डर हेर्नुहोस्')}
                  </Link>
                )}
                <Link
                  to={`/track-request?ref=${encodeURIComponent(placedOrder.orderNo)}`}
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-[#102A43] font-medium text-sm text-center hover:bg-slate-50 transition-colors"
                >
                  {t('Track Order Status', 'अर्डर स्थिति ट्र्याक गर्नुहोस्')}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setStep('cart');
                    setIsDrawerOpen(false);
                  }}
                  className="w-full py-2 text-xs text-slate-600 hover:text-[#102A43] font-medium"
                >
                  {t('Continue Shopping', 'किनमेल जारी राख्नुहोस्')}
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <ShoppingBag className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900">
                  {t('Your shopping bag is empty', 'तपाईंको सपिङ ब्याग खाली छ')}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  {t(
                    'Explore Gift Items, Toys, Baby Care, Health Care, Fashion, Ladies Items, Home Appliances, Skincare & more.',
                    'उपहार, खेलौना, शिशु हेरचाह, स्वास्थ्य, फेसन, घरायसी उपकरण र स्किनकेयर सामग्री हेर्नुहोस्।'
                  )}
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#159447] text-white text-sm font-semibold hover:bg-[#117a3a] transition-colors"
              >
                {t('Browse NagrikSewa Shop', 'पसलमा जानुहोस्')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={`${item.productId}::${item.variant}`}
                  className="flex gap-3 pb-4 border-b border-slate-100"
                >
                  <img
                    src={item.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                    alt={lang === 'ne' ? item.titleNe : item.titleEn}
                    className="w-20 h-16 object-cover rounded-lg border border-slate-200 bg-slate-50 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/shop/product/${item.slug}`}
                      onClick={() => setIsDrawerOpen(false)}
                      className="text-sm font-semibold text-[#102A43] hover:text-[#159447] line-clamp-2 leading-snug"
                    >
                      {lang === 'ne' ? item.titleNe : item.titleEn}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.variant} · {item.sku}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#102A43] font-mono-tabular">
                        NPR {(item.priceNpr * item.quantity).toLocaleString()}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center border border-slate-200 rounded-md bg-slate-50">
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.variant, item.quantity - 1)}
                            className="p-1 text-slate-600 hover:text-[#102A43]"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-semibold font-mono-tabular">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.variant, item.quantity + 1)}
                            className="p-1 text-slate-600 hover:text-[#102A43]"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.variant)}
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                          aria-label={t('Remove item', 'हटाउनुहोस्')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="shop-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-3.5">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="text-xs font-medium text-[#2385D1] hover:underline"
              >
                ← {t('Back to Shopping Bag', 'ब्यागमा फर्कनुहोस्')}
              </button>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('Full Name *', 'पूरा नाम *')}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#159447]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Mobile Number *', 'मोबाइल नम्बर *')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+977-98..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#159447]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Email Address *', 'इमेल ठेगाना *')}
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#159447]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('Province', 'प्रदेश')}
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {provinces.length > 0 ? (
                      provinces.map((p) => (
                        <option key={p.id} value={p.nameEn}>
                          {lang === 'ne' ? p.nameNe : p.nameEn}
                        </option>
                      ))
                    ) : (
                      <option value="Bagmati Province">Bagmati Province</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t('District', 'जिल्ला')}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {districts.length > 0 ? (
                      districts.map((d) => (
                        <option key={d.id} value={d.nameEn}>
                          {lang === 'ne' ? d.nameNe : d.nameEn}
                        </option>
                      ))
                    ) : (
                      <option value="Kathmandu">Kathmandu</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('Full Delivery Address & Landmark *', 'डेलिभरी ठेगाना र नजिकको चिनारी *')}
                </label>
                <textarea
                  rows={2}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder={t('Tole / Ward / House No. / Nearby Chowk', 'टोल / वडा / घर नम्बर / नजिकको चोक')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#159447]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t('Payment Method', 'भुक्तानी माध्यम')}
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      { id: 'esewa', label: 'eSewa Wallet' },
                      { id: 'cod', label: 'Cash on Delivery' },
                      { id: 'khalti', label: 'Khalti Wallet' },
                      { id: 'bank_transfer', label: 'Bank / ConnectIPS' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`px-3 py-2 rounded-lg border text-left font-medium transition-colors ${
                        paymentMethod === opt.id
                          ? 'border-[#159447] bg-emerald-50 text-[#102A43]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('Gift Message / Delivery Note (Optional)', 'उपहार सन्देश वा डेलिभरी नोट (ऐच्छिक)')}
                </label>
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder={t('E.g. Gift wrap please / Call on arrival', 'जस्तै: गिफ्ट र्‍याप गरिदिनुहोला')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && step !== 'success' && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>{t('Subtotal', 'जम्मा सामान मूल्य')}</span>
                <span className="font-mono-tabular font-medium text-slate-900">
                  NPR {subtotalNpr.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t('Nationwide Delivery', 'देशव्यापी डेलिभरी')}</span>
                <span className="font-mono-tabular font-medium text-emerald-700">
                  {deliveryFeeNpr === 0 ? t('FREE', 'निःशुल्क') : `NPR ${deliveryFeeNpr}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-[#102A43]">
                <span>{t('Total Payable', 'तिर्नुपर्ने कुल रकम')}</span>
                <span className="font-mono-tabular">NPR {totalNpr.toLocaleString()}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-4 rounded-xl bg-[#159447] hover:bg-[#117a3a] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <PackageCheck className="w-4 h-4" />
                {t('Proceed to Checkout', 'चेकआउटमा जानुहोस्')}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="shop-checkout-form"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl bg-[#102A43] hover:bg-[#1a3e5e] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4 text-[#68D391]" />
                {submitting
                  ? t('Placing Order...', 'अर्डर दर्ता हुँदैछ...')
                  : t(`Confirm Order · NPR ${totalNpr.toLocaleString()}`, `अर्डर पुष्टि · रु. ${totalNpr.toLocaleString()}`)}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
