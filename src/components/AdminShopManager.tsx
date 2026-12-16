import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  useData,
  type ShopCategoryItem,
  type ShopProductItem,
} from '../context/DataContext';

interface AdminShopOrderItem {
  productId: number;
  slug: string;
  sku: string;
  titleEn: string;
  titleNe: string;
  imageUrl: string;
  variant: string;
  quantity: number;
  unitPriceNpr: number;
  lineTotalNpr: number;
}

interface AdminShopOrder {
  id: number;
  orderNo: string;
  userUid: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  province: string;
  district: string;
  shippingAddress: string;
  itemsJson: string;
  subtotalNpr: number;
  deliveryFeeNpr: number;
  totalNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  orderStatus: string;
  customerNote: string;
  adminNotes: string;
  createdAt: string;
}

interface Props {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

const EMPTY_CAT_FORM = {
  slug: '',
  nameEn: '',
  nameNe: '',
  descriptionEn: '',
  descriptionNe: '',
  imageUrl: '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg',
  accentColor: '#159447',
  sortOrder: '10',
  isActive: true,
};

const EMPTY_PROD_FORM = {
  slug: '',
  categorySlug: 'gift-items',
  sku: '',
  brand: 'NagrikSewa Select',
  titleEn: '',
  titleNe: '',
  summaryEn: '',
  summaryNe: '',
  descriptionEn: '',
  descriptionNe: '',
  priceNpr: '1500',
  originalPriceNpr: '1900',
  stockQty: '25',
  imageUrl: '/src/assets/images/shop_cat_gifts_toys_1796490723612.jpg',
  videoUrl: '',
  flipkartUrl: '',
  variantsCsv: 'Standard',
  highlightsCsv: 'Nationwide Nepal Delivery, Verified Quality',
  isFeatured: true,
  showOnHome: true,
  isActive: true,
  sortOrder: '10',
};

function safeParseOrderItems(raw: string): AdminShopOrderItem[] {
  try {
    const p = JSON.parse(raw || '[]');
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

export function AdminShopManager({ onSuccess, onError }: Props) {
  const { authFetch } = useAuth();
  const { refreshData } = useData();

  const [subTab, setSubTab] = useState<'orders' | 'products' | 'categories'>('orders');
  const [categories, setCategories] = useState<ShopCategoryItem[]>([]);
  const [products, setProducts] = useState<ShopProductItem[]>([]);
  const [orders, setOrders] = useState<AdminShopOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catForm, setCatForm] = useState(EMPTY_CAT_FORM);

  const [editingProdId, setEditingProdId] = useState<number | null>(null);
  const [prodForm, setProdForm] = useState(EMPTY_PROD_FORM);
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('all');
  const [uploadingMedia, setUploadingMedia] = useState<'cat' | 'prod' | null>(null);

  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [orderEditForm, setOrderEditForm] = useState({
    orderStatus: 'placed',
    paymentStatus: 'unpaid',
    paymentRef: '',
    shippingAddress: '',
    adminNotes: '',
  });
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const loadShopAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, pRes, oRes] = await Promise.all([
        authFetch('/api/admin/shop/categories'),
        authFetch('/api/admin/shop/products'),
        authFetch('/api/admin/shop/orders'),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setCategories(d.categories || []);
      }
      if (pRes.ok) {
        const d = await pRes.json();
        setProducts(d.products || []);
      }
      if (oRes.ok) {
        const d = await oRes.json();
        setOrders(d.orders || []);
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadShopAdmin();
  }, [loadShopAdmin]);

  const handleUploadImage = async (target: 'cat' | 'prod', file: File | undefined) => {
    if (!file) return;
    setUploadingMedia(target);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/community/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (target === 'cat') {
        setCatForm((p) => ({ ...p, imageUrl: data.url }));
      } else {
        setProdForm((p) => ({ ...p, imageUrl: data.url }));
      }
      onSuccess('Image uploaded and attached.');
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploadingMedia(null);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingCatId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/shop/categories/${editingCatId}` : '/api/admin/shop/categories',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...catForm,
          sortOrder: Number(catForm.sortOrder || 10),
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      onSuccess(
        isEditing
          ? `Category "${data.category.nameEn}" updated.`
          : `Category "${data.category.nameEn}" created.`
      );
      setEditingCatId(null);
      setCatForm(EMPTY_CAT_FORM);
      await refreshData();
      loadShopAdmin();
    } else {
      onError(data.error || 'Unable to save category.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    const res = await authFetch(`/api/admin/shop/categories/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingCatId === id) {
        setEditingCatId(null);
        setCatForm(EMPTY_CAT_FORM);
      }
      onSuccess('Shop category deleted.');
      await refreshData();
      loadShopAdmin();
    } else {
      onError('Unable to delete category.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingProdId !== null;
    const variants = prodForm.variantsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const highlights = prodForm.highlightsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await authFetch(
      isEditing ? `/api/admin/shop/products/${editingProdId}` : '/api/admin/shop/products',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: prodForm.slug,
          categorySlug: prodForm.categorySlug,
          sku: prodForm.sku,
          brand: prodForm.brand,
          titleEn: prodForm.titleEn,
          titleNe: prodForm.titleNe || prodForm.titleEn,
          summaryEn: prodForm.summaryEn,
          summaryNe: prodForm.summaryNe || prodForm.summaryEn,
          descriptionEn: prodForm.descriptionEn || prodForm.summaryEn,
          descriptionNe: prodForm.descriptionNe || prodForm.descriptionEn || prodForm.summaryEn,
          priceNpr: Number(prodForm.priceNpr || 0),
          originalPriceNpr: Number(prodForm.originalPriceNpr || 0),
          stockQty: Number(prodForm.stockQty || 0),
          imageUrl: prodForm.imageUrl,
          videoUrl: prodForm.videoUrl,
          flipkartUrl: prodForm.flipkartUrl,
          variants,
          highlights,
          isFeatured: prodForm.isFeatured,
          showOnHome: prodForm.showOnHome,
          isActive: prodForm.isActive,
          sortOrder: Number(prodForm.sortOrder || 20),
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      onSuccess(
        isEditing
          ? `Product "${data.product.titleEn}" updated.`
          : `Product "${data.product.titleEn}" created.`
      );
      setEditingProdId(null);
      setProdForm(EMPTY_PROD_FORM);
      await refreshData();
      loadShopAdmin();
    } else {
      onError(data.error || 'Unable to save product.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    const res = await authFetch(`/api/admin/shop/products/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingProdId === id) {
        setEditingProdId(null);
        setProdForm(EMPTY_PROD_FORM);
      }
      onSuccess('Product deleted from catalog.');
      await refreshData();
      loadShopAdmin();
    } else {
      onError('Unable to delete product.');
    }
  };

  const handleSaveOrderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingOrderId === null) return;
    const res = await authFetch(`/api/admin/shop/orders/${editingOrderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderEditForm),
    });
    const data = await res.json();
    if (res.ok) {
      onSuccess(`Shop order ${data.order.orderNo} updated.`);
      setEditingOrderId(null);
      loadShopAdmin();
    } else {
      onError(data.error || 'Unable to update shop order.');
    }
  };

  const handleDeleteOrder = async (id: number) => {
    const res = await authFetch(`/api/admin/shop/orders/${id}`, { method: 'DELETE' });
    setConfirmDeleteKey(null);
    if (res.ok) {
      if (editingOrderId === id) setEditingOrderId(null);
      onSuccess('Shop order deleted.');
      loadShopAdmin();
    } else {
      onError('Unable to delete shop order.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[#102A43]">
            NagrikSewa E-Commerce Store & Orders Control
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Add or edit store categories, products, prices, photos, videos, Home showcase placement, and customer orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#2385D1] hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Live Storefront</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'orders', label: `Customer Orders (${orders.length})`, icon: ShoppingBag },
            { key: 'products', label: `Products Catalog (${products.length})`, icon: Package },
            { key: 'categories', label: `Shop Categories (${categories.length})`, icon: Tag },
          ] as const
        ).map((tItem) => {
          const Icon = tItem.icon;
          return (
            <button
              key={tItem.key}
              type="button"
              onClick={() => setSubTab(tItem.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                subTab === tItem.key
                  ? 'bg-[#159447] text-white'
                  : 'bg-white border border-slate-200 text-[#102A43] hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tItem.label}</span>
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
      )}

      {/* SUB-TAB 1: CUSTOMER ORDERS */}
      {!loading && subTab === 'orders' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base text-[#102A43]">
            All Customer Shop Orders ({orders.length})
          </h3>

          {editingOrderId !== null && (
            <form
              onSubmit={handleSaveOrderEdit}
              className="p-4 rounded-xl bg-[#F5F8FC] border border-[#2385D1]/40 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-[#102A43]">
                  Update Order #{editingOrderId}
                </div>
                <button
                  type="button"
                  onClick={() => setEditingOrderId(null)}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Order Status</label>
                  <select
                    value={orderEditForm.orderStatus}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, orderStatus: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                  >
                    <option value="placed">Placed</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="packed">Packed</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Payment Status</label>
                  <select
                    value={orderEditForm.paymentStatus}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, paymentStatus: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="esewa_initiated">eSewa Initiated</option>
                    <option value="paid">Paid</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Payment / eSewa Ref</label>
                  <input
                    value={orderEditForm.paymentRef}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, paymentRef: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono-tabular"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Shipping Address</label>
                  <input
                    value={orderEditForm.shippingAddress}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, shippingAddress: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Admin Tracking Notes</label>
                  <input
                    value={orderEditForm.adminNotes}
                    onChange={(e) => setOrderEditForm({ ...orderEditForm, adminNotes: e.target.value })}
                    placeholder="Courier name, dispatch note, etc."
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold"
              >
                Save Order Update
              </button>
            </form>
          )}

          {orders.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No shop orders placed yet.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {orders.map((ord) => {
                const lineItems = safeParseOrderItems(ord.itemsJson);
                return (
                  <div key={ord.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-xs text-[#102A43]">{ord.orderNo}</span>
                        <span className="text-xs text-slate-500 ml-2">
                          · {ord.customerName} ({ord.customerPhone} · {ord.customerEmail})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold font-mono-tabular text-[#102A43]">
                          NPR {ord.totalNpr.toLocaleString()}
                        </span>
                        <span className="text-xs font-semibold text-[#159447]">
                          · {ord.orderStatus} / {ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOrderId(ord.id);
                            setOrderEditForm({
                              orderStatus: ord.orderStatus,
                              paymentStatus: ord.paymentStatus,
                              paymentRef: ord.paymentRef || '',
                              shippingAddress: ord.shippingAddress,
                              adminNotes: ord.adminNotes || '',
                            });
                          }}
                          className="p-1.5 rounded border border-slate-200 text-slate-600 hover:text-[#102A43]"
                          title="Edit order"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteKey === `ord-${ord.id}` ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(ord.id)}
                            className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`ord-${ord.id}`)}
                            className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50"
                            title="Delete order"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-600">
                      Ship to: {ord.shippingAddress}
                      {ord.district ? `, ${ord.district}` : ''}
                      {ord.province ? `, ${ord.province}` : ''}
                      {ord.customerNote ? ` · Note: "${ord.customerNote}"` : ''}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {lineItems.map((it, idx) => (
                        <div
                          key={idx}
                          className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-[11px] text-[#102A43]"
                        >
                          {it.titleEn} ({it.variant}) × {it.quantity} — NPR {it.lineTotalNpr.toLocaleString()}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: PRODUCTS CRUD */}
      {!loading && subTab === 'products' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveProduct} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#102A43]">
                {editingProdId ? `Edit Product #${editingProdId}` : 'Add New E-Commerce Product'}
              </h3>
              {editingProdId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProdId(null);
                    setProdForm(EMPTY_PROD_FORM);
                  }}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  required
                  value={prodForm.categorySlug}
                  onChange={(e) => setProdForm({ ...prodForm, categorySlug: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Product Title (EN) *</label>
                <input
                  required
                  value={prodForm.titleEn}
                  onChange={(e) => setProdForm({ ...prodForm, titleEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Product Title (NE)</label>
                <input
                  value={prodForm.titleNe}
                  onChange={(e) => setProdForm({ ...prodForm, titleNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Slug</label>
                <input
                  value={prodForm.slug}
                  onChange={(e) => setProdForm({ ...prodForm, slug: e.target.value })}
                  placeholder="auto-generated"
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Brand</label>
                <input
                  value={prodForm.brand}
                  onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (NPR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={prodForm.priceNpr}
                  onChange={(e) => setProdForm({ ...prodForm, priceNpr: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Original Price (NPR)</label>
                <input
                  type="number"
                  min={0}
                  value={prodForm.originalPriceNpr}
                  onChange={(e) => setProdForm({ ...prodForm, originalPriceNpr: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Qty</label>
                <input
                  type="number"
                  min={0}
                  value={prodForm.stockQty}
                  onChange={(e) => setProdForm({ ...prodForm, stockQty: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Summary (EN)</label>
                <input
                  value={prodForm.summaryEn}
                  onChange={(e) => setProdForm({ ...prodForm, summaryEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description (EN)</label>
                <input
                  value={prodForm.descriptionEn}
                  onChange={(e) => setProdForm({ ...prodForm, descriptionEn: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Product Photo URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    value={prodForm.imageUrl}
                    onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                    className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#102A43] text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia === 'prod' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage('prod', e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Optional Video URL (YouTube / MP4)</label>
                <input
                  value={prodForm.videoUrl}
                  onChange={(e) => setProdForm({ ...prodForm, videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/..."
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Variants (comma-separated)</label>
                <input
                  value={prodForm.variantsCsv}
                  onChange={(e) => setProdForm({ ...prodForm, variantsCsv: e.target.value })}
                  placeholder="Classic Black, Warm Tan, Olive"
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Highlights (comma-separated)</label>
                <input
                  value={prodForm.highlightsCsv}
                  onChange={(e) => setProdForm({ ...prodForm, highlightsCsv: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold text-[#102A43]">
                  Admin-Only Flipkart Reference Link (Private Procurement Row)
                </label>
                <span className="text-[11px] font-semibold text-amber-800">
                  Hidden from customers & public APIs
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={prodForm.flipkartUrl}
                  onChange={(e) => setProdForm({ ...prodForm, flipkartUrl: e.target.value })}
                  placeholder="https://www.flipkart.com/search?q=..."
                  className="flex-1 bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-mono"
                />
                {prodForm.flipkartUrl && (
                  <a
                    href={prodForm.flipkartUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Ref</span>
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#102A43]">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.showOnHome}
                  onChange={(e) => setProdForm({ ...prodForm, showOnHome: e.target.checked })}
                />
                Show on Home Page
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.isFeatured}
                  onChange={(e) => setProdForm({ ...prodForm, isFeatured: e.target.checked })}
                />
                Featured Product
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.isActive}
                  onChange={(e) => setProdForm({ ...prodForm, isActive: e.target.checked })}
                />
                Active in Store
              </label>
              <button
                type="submit"
                className="ml-auto inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#159447] text-white font-semibold"
              >
                <Check className="w-4 h-4" />
                <span>{editingProdId ? 'Update Product' : 'Create Product'}</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-[#F5F8FC] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold text-[#102A43]">
                Admin Product Catalog ({products.length} total) — Includes Private Flipkart Reference Row
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search SKU, title, brand..."
                  className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-48"
                />
                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="all">All Categories ({products.length})</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {products
                .filter((prod) => {
                  if (prodCatFilter !== 'all' && prod.categorySlug !== prodCatFilter) return false;
                  const q = prodSearch.trim().toLowerCase();
                  if (!q) return true;
                  return `${prod.titleEn} ${prod.sku} ${prod.brand} ${prod.categorySlug}`
                    .toLowerCase()
                    .includes(q);
                })
                .map((prod) => {
                  let vars: string[] = [];
                  let hls: string[] = [];
                  try {
                    vars = JSON.parse(prod.variantsJson || '[]');
                    hls = JSON.parse(prod.highlightsJson || '[]');
                  } catch {
                    // ignore
                  }
                  return (
                    <div key={prod.id} className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={prod.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                            alt={prod.titleEn}
                            className="w-14 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#102A43] truncate">
                              {prod.titleEn}
                            </div>
                            <div className="text-xs text-slate-500 font-mono-tabular">
                              {prod.sku} · {prod.categorySlug} · NPR {prod.priceNpr.toLocaleString()} · Stock: {prod.stockQty} · {prod.showOnHome ? 'Home ✓' : 'Store Only'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {prod.flipkartUrl && (
                            <a
                              href={prod.flipkartUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                              title="Admin-only Flipkart source link (never shown to customers)"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Flipkart Ref</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProdId(prod.id);
                              setProdForm({
                                slug: prod.slug,
                                categorySlug: prod.categorySlug,
                                sku: prod.sku,
                                brand: prod.brand,
                                titleEn: prod.titleEn,
                                titleNe: prod.titleNe,
                                summaryEn: prod.summaryEn,
                                summaryNe: prod.summaryNe,
                                descriptionEn: prod.descriptionEn,
                                descriptionNe: prod.descriptionNe,
                                priceNpr: String(prod.priceNpr),
                                originalPriceNpr: String(prod.originalPriceNpr),
                                stockQty: String(prod.stockQty),
                                imageUrl: prod.imageUrl,
                                videoUrl: prod.videoUrl,
                                flipkartUrl: prod.flipkartUrl || '',
                                variantsCsv: Array.isArray(vars) ? vars.join(', ') : '',
                                highlightsCsv: Array.isArray(hls) ? hls.join(', ') : '',
                                isFeatured: prod.isFeatured,
                                showOnHome: prod.showOnHome,
                                isActive: prod.isActive,
                                sortOrder: String(prod.sortOrder),
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43]"
                          >
                            Edit
                          </button>
                          {confirmDeleteKey === `prod-${prod.id}` ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(`prod-${prod.id}`)}
                              className="px-2.5 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Admin-Only Flipkart Link Row */}
                      <div className="pl-[68px] text-[11px] text-amber-800 flex flex-wrap items-center gap-2">
                        <span className="font-semibold">Admin Flipkart Source Row:</span>
                        {prod.flipkartUrl ? (
                          <a
                            href={prod.flipkartUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-[#2385D1] hover:underline truncate max-w-xl"
                          >
                            {prod.flipkartUrl}
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">Not saved yet (click Edit to add Flipkart link)</span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CATEGORIES CRUD */}
      {!loading && subTab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveCategory} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#102A43]">
                {editingCatId ? `Edit Category #${editingCatId}` : 'Add New Shop Category'}
              </h3>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatForm(EMPTY_CAT_FORM);
                  }}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Category Name (EN) *</label>
                <input
                  required
                  value={catForm.nameEn}
                  onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                  placeholder="e.g. Gift Items, Skincare"
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category Name (NE)</label>
                <input
                  value={catForm.nameNe}
                  onChange={(e) => setCatForm({ ...catForm, nameNe: e.target.value })}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Slug</label>
                <input
                  value={catForm.slug}
                  onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                  placeholder="gift-items"
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Category Thumbnail Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    value={catForm.imageUrl}
                    onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
                    className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#102A43] text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia === 'cat' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage('cat', e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Accent Color & Sort</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={catForm.accentColor}
                    onChange={(e) => setCatForm({ ...catForm, accentColor: e.target.value })}
                    className="h-9 w-12 rounded border border-slate-200"
                  />
                  <input
                    type="number"
                    value={catForm.sortOrder}
                    onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })}
                    className="flex-1 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono-tabular"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                />
                Category Active in Storefront
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#159447] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingCatId ? 'Update Category' : 'Add Category'}</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={cat.imageUrl || '/src/assets/images/shop_hero_lifestyle_1796490723046.jpg'}
                    alt={cat.nameEn}
                    className="w-11 h-11 rounded-lg object-cover border border-slate-200"
                  />
                  <div>
                    <div className="text-sm font-bold text-[#102A43]">
                      {cat.nameEn} <span className="text-xs font-normal text-slate-500">({cat.nameNe})</span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      /{cat.slug} · Order #{cat.sortOrder} · {cat.isActive ? 'Active' : 'Hidden'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setCatForm({
                        slug: cat.slug,
                        nameEn: cat.nameEn,
                        nameNe: cat.nameNe,
                        descriptionEn: cat.descriptionEn,
                        descriptionNe: cat.descriptionNe,
                        imageUrl: cat.imageUrl,
                        accentColor: cat.accentColor || '#159447',
                        sortOrder: String(cat.sortOrder),
                        isActive: cat.isActive,
                      });
                    }}
                    className="px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-[#102A43]"
                  >
                    Edit
                  </button>
                  {confirmDeleteKey === `cat-${cat.id}` ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="px-2.5 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                    >
                      Confirm Delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(`cat-${cat.id}`)}
                      className="px-2.5 py-1.5 rounded border border-red-200 text-xs font-semibold text-red-700"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
