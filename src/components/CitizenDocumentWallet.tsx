import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderLock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getNagarikCategory,
  NAGARIK_DOCUMENT_CATEGORIES,
} from '../lib/nagarikDocuments';

export interface CitizenVaultDoc {
  id: number;
  categoryCode: string;
  title: string;
  documentNumber: string;
  issuedDate: string;
  expiryDate: string;
  issuingAuthority: string;
  side: string;
  notes: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  updatedAt: string;
}

interface CitizenDocumentWalletProps {
  documents: CitizenVaultDoc[];
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const SIDE_OPTIONS = [
  { value: 'full', en: 'Full Document', ne: 'पूर्ण कागजात' },
  { value: 'front', en: 'Front Side', ne: 'अगाडिको भाग' },
  { value: 'back', en: 'Back Side', ne: 'पछाडिको भाग' },
  { value: 'transcript', en: 'Transcript / Marksheet', ne: 'ट्रान्सक्रिप्ट / मार्कसिट' },
  { value: 'other', en: 'Other / Supporting', ne: 'अन्य / सहायक' },
] as const;

export function CitizenDocumentWallet({
  documents,
  authFetch,
  onRefresh,
  onNotify,
}: CitizenDocumentWalletProps) {
  const { t } = useLanguage();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState<CitizenVaultDoc | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<{
    doc: CitizenVaultDoc;
    url: string;
  } | null>(null);

  const [formState, setFormState] = useState({
    categoryCode: 'citizenship',
    title: '',
    documentNumber: '',
    issuedDate: '',
    expiryDate: '',
    issuingAuthority: '',
    side: 'full',
    notes: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of documents) {
      map[d.categoryCode] = (map[d.categoryCode] || 0) + 1;
    }
    return map;
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (selectedCategory !== 'all' && doc.categoryCode !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const cat = getNagarikCategory(doc.categoryCode);
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.documentNumber.toLowerCase().includes(q) ||
        doc.issuingAuthority.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        cat.nameEn.toLowerCase().includes(q) ||
        cat.nameNe.toLowerCase().includes(q)
      );
    });
  }, [documents, selectedCategory, searchQuery]);

  const openCreateForCategory = (catCode: string) => {
    const cat = getNagarikCategory(catCode);
    setEditingDoc(null);
    setErrorMsg(null);
    setSelectedFile(null);
    setFormState({
      categoryCode: cat.code,
      title: t(cat.nameEn, cat.nameNe),
      documentNumber: '',
      issuedDate: '',
      expiryDate: '',
      issuingAuthority: '',
      side: 'full',
      notes: '',
    });
    setShowUploadForm(true);
  };

  const openEditForm = (doc: CitizenVaultDoc) => {
    setEditingDoc(doc);
    setErrorMsg(null);
    setSelectedFile(null);
    setFormState({
      categoryCode: doc.categoryCode,
      title: doc.title,
      documentNumber: doc.documentNumber || '',
      issuedDate: doc.issuedDate || '',
      expiryDate: doc.expiryDate || '',
      issuingAuthority: doc.issuingAuthority || '',
      side: doc.side || 'full',
      notes: doc.notes || '',
    });
    setShowUploadForm(true);
  };

  const closeForm = () => {
    setShowUploadForm(false);
    setEditingDoc(null);
    setSelectedFile(null);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formState.title.trim()) {
      setErrorMsg(t('Please enter a document title.', 'कृपया कागजातको शीर्षक लेख्नुहोस्।'));
      return;
    }
    if (!editingDoc && !selectedFile) {
      setErrorMsg(t('Please select a file to upload.', 'कृपया अपलोड गर्ने फाइल छान्नुहोस्।'));
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('categoryCode', formState.categoryCode);
      fd.append('title', formState.title.trim());
      fd.append('documentNumber', formState.documentNumber.trim());
      fd.append('issuedDate', formState.issuedDate.trim());
      fd.append('expiryDate', formState.expiryDate.trim());
      fd.append('issuingAuthority', formState.issuingAuthority.trim());
      fd.append('side', formState.side);
      fd.append('notes', formState.notes.trim());
      if (selectedFile) {
        fd.append('file', selectedFile);
      }

      const url = editingDoc
        ? `/api/citizen-documents/${editingDoc.id}`
        : '/api/citizen-documents';
      const method = editingDoc ? 'PATCH' : 'POST';

      const res = await authFetch(url, { method, body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || t('Operation failed.', 'कार्य असफल भयो।'));
        return;
      }

      await onRefresh();
      onNotify(
        editingDoc
          ? t('Document updated in your Citizen Wallet.', 'तपाईंको नागरिक वालेटमा कागजात अद्यावधिक भयो।')
          : t('Document uploaded to your Citizen Wallet.', 'तपाईंको नागरिक वालेटमा कागजात अपलोड भयो।')
      );
      closeForm();
    } catch {
      setErrorMsg(t('Network error. Please try again.', 'नेटवर्क त्रुटि। पुनः प्रयास गर्नुहोस्।'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/citizen-documents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setConfirmDeleteId(null);
        await onRefresh();
        onNotify(t('Document permanently deleted from your wallet.', 'तपाईंको वालेटबाट कागजात हटाइयो।'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (doc: CitizenVaultDoc) => {
    const res = await authFetch(`/api/citizen-documents/${doc.id}/download`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePreview = async (doc: CitizenVaultDoc) => {
    const res = await authFetch(`/api/citizen-documents/${doc.id}/download?preview=1`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc({ doc, url });
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#159447]">
            <FolderLock className="w-4 h-4" aria-hidden="true" />
            <span>{t('Nagarik App–Style Personal Document Vault', 'नागरिक एप जस्तै व्यक्तिगत कागजात वालेट')}</span>
          </div>
          <h2 className="font-display font-bold text-xl text-[#102A43]">
            {t('My Citizen Document Wallet', 'मेरो नागरिक कागजात वालेट')}
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl">
            {t(
              'Store, preview, update, replace, or delete your personal Citizenship, NID, Passport, PAN, Driving License, Academic Transcripts, Lalpurja, Bluebook, and Police Report securely in one place.',
              'नागरिकता, राष्ट्रिय परिचयपत्र, राहदानी, प्यान, लाइसेन्स, शैक्षिक प्रमाणपत्र, लालपुर्जा, ब्लुबुक र पुलिस रिपोर्ट सुरक्षित रूपमा अपलोड, अद्यावधिक र मेटाउन सक्नुहुन्छ।'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateForCategory(selectedCategory === 'all' ? 'citizenship' : selectedCategory)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#159447] hover:bg-[#117A3B] text-white text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t('Upload New Document', 'नयाँ कागजात अपलोड गर्नुहोस्')}</span>
        </button>
      </div>

      {/* Nagarik App Document Categories Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display font-bold text-sm text-[#102A43]">
            {t('All Nagarik Document Types (Click to Filter or Upload)', 'नागरिक कागजातका सम्पूर्ण प्रकारहरू')}
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search title, number, office...', 'शीर्षक, नम्बर वा कार्यालय खोज्नुहोस्...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#102A43]"
              />
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="px-2.5 py-1.5 text-xs font-semibold text-[#2385D1] bg-[#F5F8FC] border border-slate-200 rounded-lg whitespace-nowrap"
              >
                {t('Show All', 'सबै हेर्नुहोस्')} ({documents.length})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {NAGARIK_DOCUMENT_CATEGORIES.map((cat) => {
            const count = countsByCategory[cat.code] || 0;
            const active = selectedCategory === cat.code;
            return (
              <div
                key={cat.code}
                className={`rounded-lg border p-3 transition-colors flex flex-col justify-between gap-2 ${
                  active
                    ? 'border-[#102A43] bg-[#F5F8FC]'
                    : 'border-slate-200 bg-white hover:border-[#2385D1]/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'all' : cat.code)}
                  className="text-left space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#102A43] line-clamp-1">
                      {t(cat.nameEn, cat.nameNe)}
                    </span>
                    {count > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-mono-tabular font-semibold text-[#159447] shrink-0">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        {count}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{t(cat.hintEn, cat.hintNe)}</p>
                </button>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500 font-mono-tabular">
                    {count === 0
                      ? t('Not uploaded', 'अपलोड छैन')
                      : `${count} ${t('saved', 'सुरक्षित')}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => openCreateForCategory(cat.code)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2385D1] hover:underline"
                  >
                    <Upload className="w-3 h-3" aria-hidden="true" />
                    <span>{t('Upload', 'अपलोड')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upload / Edit Form */}
      {showUploadForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border-2 border-[#102A43]/20 rounded-xl p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-display font-bold text-lg text-[#102A43]">
              {editingDoc
                ? t('Update Document & Details', 'कागजात र विवरण अद्यावधिक गर्नुहोस्')
                : t('Upload Citizen Document to Wallet', 'वालेटमा नागरिक कागजात अपलोड गर्नुहोस्')}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Document Category *', 'कागजातको प्रकार *')}
              </label>
              <select
                value={formState.categoryCode}
                onChange={(e) => {
                  const cat = getNagarikCategory(e.target.value);
                  setFormState((prev) => ({
                    ...prev,
                    categoryCode: e.target.value,
                    title: prev.title || t(cat.nameEn, cat.nameNe),
                  }));
                }}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                required
              >
                {NAGARIK_DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat.code} value={cat.code}>
                    {t(cat.nameEn, cat.nameNe)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Document Title *', 'कागजातको शीर्षक *')}
              </label>
              <input
                type="text"
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder={t('e.g. Ram Citizenship Front', 'जस्तै: नागरिकता अगाडिको भाग')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Document / Card Number', 'कागजात / परिचयपत्र नम्बर')}
              </label>
              <input
                type="text"
                value={formState.documentNumber}
                onChange={(e) => setFormState({ ...formState, documentNumber: e.target.value })}
                placeholder="e.g. 27-01-76-04512"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Page / Side', 'भाग / पृष्ठ')}
              </label>
              <select
                value={formState.side}
                onChange={(e) => setFormState({ ...formState, side: e.target.value })}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                {SIDE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.en, opt.ne)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Issued Date (B.S. or A.D.)', 'जारी मिति (वि.सं. वा ई.सं.)')}
              </label>
              <input
                type="text"
                value={formState.issuedDate}
                onChange={(e) => setFormState({ ...formState, issuedDate: e.target.value })}
                placeholder="e.g. 2076-04-12 BS"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Expiry Date (Optional)', 'म्याद सकिने मिति (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={formState.expiryDate}
                onChange={(e) => setFormState({ ...formState, expiryDate: e.target.value })}
                placeholder="e.g. 2034-05-10 AD"
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Issuing Office / Authority', 'जारी गर्ने कार्यालय / निकाय')}
              </label>
              <input
                type="text"
                value={formState.issuingAuthority}
                onChange={(e) => setFormState({ ...formState, issuingAuthority: e.target.value })}
                placeholder={t('e.g. District Administration Office, Kathmandu', 'जस्तै: जिल्ला प्रशासन कार्यालय, काठमाडौं')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {editingDoc
                  ? t('Replace File (Optional · Max 5MB)', 'फाइल बदल्नुहोस् (ऐच्छिक · अधिकतम 5MB)')
                  : t('Attach File * (PDF, JPG, PNG, WEBP, DOC · Max 5MB)', 'फाइल संलग्न गर्नुहोस् * (अधिकतम 5MB)')}
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.txt"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                required={!editingDoc}
              />
              {editingDoc && !selectedFile && (
                <div className="text-[11px] text-slate-500 mt-1 truncate">
                  {t('Current:', 'हालको:')} {editingDoc.fileName}
                </div>
              )}
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Personal Notes (Optional)', 'निजी टिपोट (ऐच्छिक)')}
              </label>
              <input
                type="text"
                value={formState.notes}
                onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                placeholder={t('Any reminder or verification reference...', 'कुनै सम्झना वा प्रमाणिकरण विवरण...')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
            >
              {t('Cancel', 'रद्द गर्नुहोस्')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#159447] hover:bg-[#117A3B] disabled:opacity-60 text-white text-xs font-semibold rounded-lg"
            >
              {submitting
                ? t('Saving...', 'सुरक्षित हुँदैछ...')
                : editingDoc
                  ? t('Save Changes', 'परिवर्तन सुरक्षित गर्नुहोस्')
                  : t('Upload Document', 'कागजात अपलोड गर्नुहोस्')}
            </button>
          </div>
        </form>
      )}

      {/* Uploaded Documents List */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display font-bold text-lg text-[#102A43]">
            {selectedCategory === 'all'
              ? t(`Saved Wallet Documents (${filteredDocs.length})`, `सुरक्षित वालेट कागजात (${filteredDocs.length})`)
              : `${t(getNagarikCategory(selectedCategory).nameEn, getNagarikCategory(selectedCategory).nameNe)} (${filteredDocs.length})`}
          </h3>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-300 rounded-xl bg-[#F5F8FC] space-y-2">
            <FileText className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-[#102A43]">
              {t('No citizen documents found in this view.', 'यस खण्डमा कुनै कागजात अपलोड गरिएको छैन।')}
            </p>
            <button
              type="button"
              onClick={() => openCreateForCategory(selectedCategory === 'all' ? 'citizenship' : selectedCategory)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('Upload Document Now', 'अहिले कागजात अपलोड गर्नुहोस्')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => {
              const cat = getNagarikCategory(doc.categoryCode);
              const canPreview =
                doc.mimeType === 'application/pdf' ||
                doc.mimeType === 'image/jpeg' ||
                doc.mimeType === 'image/png' ||
                doc.mimeType === 'image/webp';
              return (
                <div
                  key={doc.id}
                  className="border border-slate-200 rounded-xl p-4 bg-[#F5F8FC]/60 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2385D1]">
                          {t(cat.nameEn, cat.nameNe)}
                        </span>
                        <h4 className="font-display font-bold text-base text-[#102A43]">{doc.title}</h4>
                      </div>
                      <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                        {(doc.fileSize / 1024).toFixed(1)} KB
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-0.5">
                      {doc.documentNumber && (
                        <div>
                          <span className="font-semibold">{t('Doc No:', 'नम्बर:')}</span>{' '}
                          <span className="font-mono-tabular">{doc.documentNumber}</span>
                        </div>
                      )}
                      {doc.issuingAuthority && (
                        <div>
                          <span className="font-semibold">{t('Issued By:', 'कार्यालय:')}</span> {doc.issuingAuthority}
                        </div>
                      )}
                      {(doc.issuedDate || doc.expiryDate) && (
                        <div className="flex flex-wrap gap-3">
                          {doc.issuedDate && (
                            <span>
                              <span className="font-semibold">{t('Issued:', 'जारी:')}</span> {doc.issuedDate}
                            </span>
                          )}
                          {doc.expiryDate && (
                            <span>
                              <span className="font-semibold">{t('Expires:', 'म्याद:')}</span> {doc.expiryDate}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 truncate">
                        {t('File:', 'फाइल:')} {doc.fileName} · {doc.side}
                      </div>
                      {doc.notes && <div className="text-[11px] text-slate-500 italic">{doc.notes}</div>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {canPreview && (
                        <button
                          type="button"
                          onClick={() => handlePreview(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-300 hover:border-[#2385D1] text-[#102A43] text-xs font-semibold rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
                          <span>{t('View', 'हेर्नुहोस्')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownload(doc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold rounded-lg"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Download', 'डाउनलोड')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(doc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-300 hover:border-[#159447] text-[#102A43] text-xs font-semibold rounded-lg"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                        <span>{t('Update', 'अद्यावधिक')}</span>
                      </button>
                    </div>

                    {confirmDeleteId === doc.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(doc.id)}
                          disabled={submitting}
                          className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
                        >
                          {t('Confirm Delete', 'हटाउने पुष्टि')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-600 hover:text-[#102A43]"
                        >
                          {t('Cancel', 'रद्द')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(doc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Delete', 'हटाउनुहोस्')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Safe In-App Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={previewDoc.doc.title}
        >
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="font-display font-bold text-base text-[#102A43]">{previewDoc.doc.title}</div>
                <div className="text-xs text-slate-500">{previewDoc.doc.fileName}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(previewDoc.doc)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('Download', 'डाउनलोड')}</span>
                </button>
                <button
                  type="button"
                  onClick={closePreview}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#102A43]"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 overflow-auto p-4 flex items-center justify-center min-h-[360px]">
              {previewDoc.doc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.doc.title}
                  className="w-full h-[70vh] rounded border border-slate-300 bg-white"
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.doc.title}
                  className="max-w-full max-h-[72vh] object-contain rounded shadow"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
