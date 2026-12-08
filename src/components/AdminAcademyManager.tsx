import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  ExternalLink,
  FileText,
  GraduationCap,
  Pencil,
  Plus,
  Tag,
  Trash2,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  useData,
  type CourseCategoryItem,
  type CourseItem,
  type CourseSubjectModule,
} from '../context/DataContext';

interface AdminCourseEnrollment {
  id: number;
  enrollmentNo: string;
  userUid: string;
  courseId: number;
  courseSlug: string;
  courseTitle: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  amountNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  enrollmentStatus: string;
  studentNote: string;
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
  imageUrl: '/src/assets/images/course_loksewa_psc_1796492623619.jpg',
  accentColor: '#102A43',
  sortOrder: '10',
  isActive: true,
};

const DEFAULT_SUBJECT_ROW: CourseSubjectModule = {
  title: 'Module 1: Core Concepts & Syllabus Guide',
  lessonsCount: 12,
  duration: '6 hrs',
  videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  pdfUrl: '',
  description: 'Comprehensive video class and downloadable PDF notes.',
  isFreePreview: true,
};

const EMPTY_COURSE_FORM = {
  slug: '',
  categorySlug: 'loksewa-psc',
  code: '',
  instructorName: 'NagrikSewa Faculty Mentor',
  levelLabel: 'All Levels',
  durationLabel: '12 Weeks · Video + PDF',
  titleEn: '',
  titleNe: '',
  summaryEn: '',
  summaryNe: '',
  descriptionEn: '',
  descriptionNe: '',
  priceNpr: '1499',
  originalPriceNpr: '2500',
  imageUrl: '/src/assets/images/course_loksewa_psc_1796492623619.jpg',
  videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  pdfUrl: '',
  highlightsCsv: 'Downloadable PDF Study Notes, HD Recorded Lectures, Dashboard Access',
  isFeatured: true,
  showOnHome: true,
  isActive: true,
  sortOrder: '10',
};

function safeParseSubjects(raw: string): CourseSubjectModule[] {
  try {
    const p = JSON.parse(raw || '[]');
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

function safeParseHighlights(raw: string): string {
  try {
    const p = JSON.parse(raw || '[]');
    return Array.isArray(p) ? p.join(', ') : '';
  } catch {
    return '';
  }
}

export function AdminAcademyManager({ onSuccess, onError }: Props) {
  const { authFetch } = useAuth();
  const { refreshData } = useData();

  const [subTab, setSubTab] = useState<'enrollments' | 'courses' | 'categories'>('enrollments');
  const [categories, setCategories] = useState<CourseCategoryItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [enrollments, setEnrollments] = useState<AdminCourseEnrollment[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catForm, setCatForm] = useState(EMPTY_CAT_FORM);

  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE_FORM);
  const [subjectsList, setSubjectsList] = useState<CourseSubjectModule[]>([DEFAULT_SUBJECT_ROW]);
  const [uploadingKind, setUploadingKind] = useState<'pdf' | 'image' | 'video' | 'cat_img' | null>(null);

  const [enrollEdits, setEnrollEdits] = useState<
    Record<number, { enrollmentStatus: string; paymentStatus: string; paymentRef: string; adminNotes: string }>
  >({});

  const loadAcademyAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, coRes, eRes] = await Promise.all([
        authFetch('/api/admin/academy/categories'),
        authFetch('/api/admin/academy/courses'),
        authFetch('/api/admin/academy/enrollments'),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setCategories(d.categories || []);
      }
      if (coRes.ok) {
        const d = await coRes.json();
        setCourses(d.courses || []);
      }
      if (eRes.ok) {
        const d = await eRes.json();
        const list: AdminCourseEnrollment[] = d.enrollments || [];
        setEnrollments(list);
        const map: Record<number, { enrollmentStatus: string; paymentStatus: string; paymentRef: string; adminNotes: string }> = {};
        list.forEach((en) => {
          map[en.id] = {
            enrollmentStatus: en.enrollmentStatus,
            paymentStatus: en.paymentStatus,
            paymentRef: en.paymentRef || '',
            adminNotes: en.adminNotes || '',
          };
        });
        setEnrollEdits(map);
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadAcademyAdmin();
  }, [loadAcademyAdmin]);

  const handleUploadAsset = async (
    kind: 'pdf' | 'image' | 'video' | 'cat_img',
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingKind(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/admin/academy/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      if (kind === 'cat_img') {
        setCatForm((p) => ({ ...p, imageUrl: data.fileUrl }));
      } else if (kind === 'pdf') {
        setCourseForm((p) => ({ ...p, pdfUrl: data.fileUrl }));
      } else if (kind === 'video') {
        setCourseForm((p) => ({ ...p, videoUrl: data.fileUrl }));
      } else {
        setCourseForm((p) => ({ ...p, imageUrl: data.fileUrl }));
      }
      onSuccess(`Uploaded "${file.name}" -> ${data.fileUrl}`);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to upload academy file.');
    } finally {
      setUploadingKind(null);
    }
  };

  // Category CRUD
  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingCatId !== null;
    const res = await authFetch(
      isEditing ? `/api/admin/academy/categories/${editingCatId}` : '/api/admin/academy/categories',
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
          ? `Course category "${data.category.nameEn}" updated.`
          : `Course category "${data.category.nameEn}" created.`
      );
      setEditingCatId(null);
      setCatForm(EMPTY_CAT_FORM);
      await loadAcademyAdmin();
      await refreshData();
    } else {
      onError(data.error || 'Unable to save course category.');
    }
  };

  const startEditCategory = (c: CourseCategoryItem) => {
    setEditingCatId(c.id);
    setCatForm({
      slug: c.slug,
      nameEn: c.nameEn,
      nameNe: c.nameNe,
      descriptionEn: c.descriptionEn,
      descriptionNe: c.descriptionNe,
      imageUrl: c.imageUrl,
      accentColor: c.accentColor || '#102A43',
      sortOrder: String(c.sortOrder ?? 10),
      isActive: c.isActive,
    });
    setSubTab('categories');
  };

  const deleteCategory = async (id: number) => {
    const res = await authFetch(`/api/admin/academy/categories/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onSuccess('Course category deleted.');
      await loadAcademyAdmin();
      await refreshData();
    } else {
      const data = await res.json();
      onError(data.error || 'Unable to delete category.');
    }
  };

  // Course CRUD
  const startEditCourse = (c: CourseItem) => {
    setEditingCourseId(c.id);
    setCourseForm({
      slug: c.slug,
      categorySlug: c.categorySlug,
      code: c.code,
      instructorName: c.instructorName,
      levelLabel: c.levelLabel,
      durationLabel: c.durationLabel,
      titleEn: c.titleEn,
      titleNe: c.titleNe,
      summaryEn: c.summaryEn,
      summaryNe: c.summaryNe,
      descriptionEn: c.descriptionEn,
      descriptionNe: c.descriptionNe,
      priceNpr: String(c.priceNpr),
      originalPriceNpr: String(c.originalPriceNpr),
      imageUrl: c.imageUrl,
      videoUrl: c.videoUrl,
      pdfUrl: c.pdfUrl,
      highlightsCsv: safeParseHighlights(c.highlightsJson),
      isFeatured: c.isFeatured,
      showOnHome: c.showOnHome,
      isActive: c.isActive,
      sortOrder: String(c.sortOrder ?? 10),
    });
    const parsedSubs = safeParseSubjects(c.subjectsJson);
    setSubjectsList(parsedSubs.length > 0 ? parsedSubs : [DEFAULT_SUBJECT_ROW]);
    setSubTab('courses');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseForm(EMPTY_COURSE_FORM);
    setSubjectsList([DEFAULT_SUBJECT_ROW]);
  };

  const addSubjectRow = () => {
    setSubjectsList((prev) => [
      ...prev,
      {
        title: `Subject ${prev.length + 1}: New Topic`,
        lessonsCount: 10,
        duration: '5 hrs',
        videoUrl: courseForm.videoUrl || '',
        pdfUrl: courseForm.pdfUrl || '',
        description: '',
        isFreePreview: false,
      },
    ]);
  };

  const updateSubjectRow = (idx: number, patch: Partial<CourseSubjectModule>) => {
    setSubjectsList((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const removeSubjectRow = (idx: number) => {
    setSubjectsList((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEditing = editingCourseId !== null;
    const highlights = courseForm.highlightsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      ...courseForm,
      priceNpr: Number(courseForm.priceNpr || 0),
      originalPriceNpr: Number(courseForm.originalPriceNpr || 0),
      sortOrder: Number(courseForm.sortOrder || 10),
      subjects: subjectsList,
      highlights,
    };

    const res = await authFetch(
      isEditing ? `/api/admin/academy/courses/${editingCourseId}` : '/api/admin/academy/courses',
      {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (res.ok) {
      onSuccess(
        isEditing
          ? `Course "${data.course.titleEn}" updated.`
          : `New course "${data.course.titleEn}" published.`
      );
      resetCourseForm();
      await loadAcademyAdmin();
      await refreshData();
    } else {
      onError(data.error || 'Unable to save course.');
    }
  };

  const deleteCourse = async (id: number) => {
    const res = await authFetch(`/api/admin/academy/courses/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingCourseId === id) resetCourseForm();
      onSuccess('Course deleted.');
      await loadAcademyAdmin();
      await refreshData();
    } else {
      const data = await res.json();
      onError(data.error || 'Unable to delete course.');
    }
  };

  // Enrollment CRUD
  const saveEnrollmentUpdate = async (id: number) => {
    const draft = enrollEdits[id];
    if (!draft) return;
    const res = await authFetch(`/api/admin/academy/enrollments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const data = await res.json();
    if (res.ok) {
      onSuccess(`Enrollment ${data.enrollment.enrollmentNo} updated (${data.enrollment.enrollmentStatus}).`);
      await loadAcademyAdmin();
    } else {
      onError(data.error || 'Unable to update enrollment.');
    }
  };

  const deleteEnrollment = async (id: number) => {
    const res = await authFetch(`/api/admin/academy/enrollments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onSuccess('Enrollment record deleted.');
      await loadAcademyAdmin();
    } else {
      const data = await res.json();
      onError(data.error || 'Unable to delete enrollment.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="w-5 h-5 text-[#2385D1]" aria-hidden="true" />
          <div>
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              Education Course Academy & PDF/Video Manager
            </h2>
            <p className="text-xs text-slate-500">
              Manage categories (Lok Sewa, Play Group–12, AI, Computer), upload PDFs/videos, edit subjects, and approve enrollments.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('enrollments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              subTab === 'enrollments' ? 'bg-[#102A43] text-white' : 'bg-[#F5F8FC] text-[#102A43] border border-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Enrollments ({enrollments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('courses')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              subTab === 'courses' ? 'bg-[#102A43] text-white' : 'bg-[#F5F8FC] text-[#102A43] border border-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Courses & Subjects ({courses.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              subTab === 'categories' ? 'bg-[#102A43] text-white' : 'bg-[#F5F8FC] text-[#102A43] border border-slate-200'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Categories ({categories.length})</span>
          </button>
          <Link
            to="/courses"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2385D1] text-white inline-flex items-center gap-1"
          >
            <span>View Public Academy</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading Education Academy controls...
        </div>
      ) : null}

      {/* SUBTAB 1: STUDENT ENROLLMENTS */}
      {!loading && subTab === 'enrollments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 bg-[#F5F8FC] border-b border-slate-200 font-display font-bold text-sm text-[#102A43]">
            Student Course Purchases & Enrollments ({enrollments.length})
          </div>
          {enrollments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No students have enrolled in courses yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {enrollments.map((en) => {
                const draft = enrollEdits[en.id] || {
                  enrollmentStatus: en.enrollmentStatus,
                  paymentStatus: en.paymentStatus,
                  paymentRef: en.paymentRef,
                  adminNotes: en.adminNotes,
                };
                return (
                  <div key={en.id} className="p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold text-sm text-[#102A43]">
                          {en.enrollmentNo} · {en.courseTitle}
                        </div>
                        <div className="text-slate-600 mt-0.5">
                          Student: <strong>{en.studentName}</strong> · {en.studentPhone} · {en.studentEmail}
                        </div>
                        {en.studentNote && (
                          <div className="text-slate-500 mt-0.5">Note: {en.studentNote}</div>
                        )}
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-bold text-sm text-[#159447]">NPR {en.amountNpr.toLocaleString()}</div>
                        <div className="text-slate-500">{en.paymentMethod.toUpperCase()}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end bg-[#F5F8FC] p-3 rounded-lg">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Enrollment Status</label>
                        <select
                          value={draft.enrollmentStatus}
                          onChange={(e) =>
                            setEnrollEdits((p) => ({
                              ...p,
                              [en.id]: { ...draft, enrollmentStatus: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                        >
                          <option value="pending">pending (Locked)</option>
                          <option value="active">active (Unlocked)</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Status</label>
                        <select
                          value={draft.paymentStatus}
                          onChange={(e) =>
                            setEnrollEdits((p) => ({
                              ...p,
                              [en.id]: { ...draft, paymentStatus: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                        >
                          <option value="unpaid">unpaid</option>
                          <option value="esewa_initiated">esewa_initiated</option>
                          <option value="paid">paid</option>
                          <option value="refunded">refunded</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Ref</label>
                        <input
                          value={draft.paymentRef}
                          onChange={(e) =>
                            setEnrollEdits((p) => ({
                              ...p,
                              [en.id]: { ...draft, paymentRef: e.target.value },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Admin Notes</label>
                        <input
                          value={draft.adminNotes}
                          onChange={(e) =>
                            setEnrollEdits((p) => ({
                              ...p,
                              [en.id]: { ...draft, adminNotes: e.target.value },
                            }))
                          }
                          placeholder="Batch timing / certificate info"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveEnrollmentUpdate(en.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-[#159447] text-white font-semibold rounded"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEnrollment(en.id)}
                          className="p-1.5 bg-white border border-red-200 text-red-600 rounded hover:bg-red-50"
                          title="Delete enrollment"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: COURSES & SUBJECTS CRUD */}
      {!loading && subTab === 'courses' && (
        <div className="space-y-6">
          <form onSubmit={saveCourse} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="font-display font-bold text-base text-[#102A43]">
                {editingCourseId !== null
                  ? `Edit Course #${editingCourseId}`
                  : 'Create New Education Course & Subjects'}
              </h3>
              {editingCourseId !== null && (
                <button
                  type="button"
                  onClick={resetCourseForm}
                  className="text-xs font-semibold text-slate-600 hover:text-[#102A43]"
                >
                  Cancel Edit / Add New
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Category *</label>
                <select
                  required
                  value={courseForm.categorySlug}
                  onChange={(e) => setCourseForm((p) => ({ ...p, categorySlug: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Course Code</label>
                <input
                  value={courseForm.code}
                  onChange={(e) => setCourseForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="PSC-101 / SEE-100"
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Level / Class Label</label>
                <input
                  value={courseForm.levelLabel}
                  onChange={(e) => setCourseForm((p) => ({ ...p, levelLabel: e.target.value }))}
                  placeholder="Class 10 SEE / Kharidar"
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Duration Label</label>
                <input
                  value={courseForm.durationLabel}
                  onChange={(e) => setCourseForm((p) => ({ ...p, durationLabel: e.target.value }))}
                  placeholder="12 Weeks · Video + PDF"
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Course Title (English) *</label>
                <input
                  required
                  value={courseForm.titleEn}
                  onChange={(e) => setCourseForm((p) => ({ ...p, titleEn: e.target.value }))}
                  placeholder="e.g. Lok Sewa Nayab Subba Complete Pack"
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Course Title (Nepali)</label>
                <input
                  value={courseForm.titleNe}
                  onChange={(e) => setCourseForm((p) => ({ ...p, titleNe: e.target.value }))}
                  placeholder="नेपाली शीर्षक"
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Slug (URL key)</label>
                <input
                  value={courseForm.slug}
                  onChange={(e) => setCourseForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-generated-from-title"
                  disabled={editingCourseId !== null}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Instructor Name</label>
                <input
                  value={courseForm.instructorName}
                  onChange={(e) => setCourseForm((p) => ({ ...p, instructorName: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Summary (EN)</label>
                <textarea
                  rows={2}
                  value={courseForm.summaryEn}
                  onChange={(e) => setCourseForm((p) => ({ ...p, summaryEn: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Summary (NE)</label>
                <textarea
                  rows={2}
                  value={courseForm.summaryNe}
                  onChange={(e) => setCourseForm((p) => ({ ...p, summaryNe: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Full Description (EN)</label>
                <textarea
                  rows={2}
                  value={courseForm.descriptionEn}
                  onChange={(e) => setCourseForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Full Description (NE)</label>
                <textarea
                  rows={2}
                  value={courseForm.descriptionNe}
                  onChange={(e) => setCourseForm((p) => ({ ...p, descriptionNe: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            {/* Pricing & Flags */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs items-end">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Price (NPR)</label>
                <input
                  type="number"
                  min={0}
                  value={courseForm.priceNpr}
                  onChange={(e) => setCourseForm((p) => ({ ...p, priceNpr: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Original Price (NPR)</label>
                <input
                  type="number"
                  min={0}
                  value={courseForm.originalPriceNpr}
                  onChange={(e) => setCourseForm((p) => ({ ...p, originalPriceNpr: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Sort Order</label>
                <input
                  type="number"
                  value={courseForm.sortOrder}
                  onChange={(e) => setCourseForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <label className="inline-flex items-center gap-2 font-semibold text-[#102A43] pb-2">
                <input
                  type="checkbox"
                  checked={courseForm.showOnHome}
                  onChange={(e) => setCourseForm((p) => ({ ...p, showOnHome: e.target.checked }))}
                />
                <span>Show on Home Page</span>
              </label>
              <label className="inline-flex items-center gap-2 font-semibold text-[#102A43] pb-2">
                <input
                  type="checkbox"
                  checked={courseForm.isFeatured}
                  onChange={(e) => setCourseForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                />
                <span>Featured · Active</span>
              </label>
            </div>

            {/* Cover Image, Video & PDF Uploader */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-[#F5F8FC] p-3.5 rounded-xl border border-slate-200">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#102A43]">Cover Image URL / Upload</span>
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 cursor-pointer hover:bg-slate-50 font-semibold">
                    <Upload className="w-3 h-3" />
                    <span>{uploadingKind === 'image' ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleUploadAsset('image', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <input
                  value={courseForm.imageUrl}
                  onChange={(e) => setCourseForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#102A43] inline-flex items-center gap-1">
                    <Video className="w-3.5 h-3.5 text-[#159447]" />
                    Intro Video (YouTube/MP4)
                  </span>
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 cursor-pointer hover:bg-slate-50 font-semibold">
                    <Upload className="w-3 h-3" />
                    <span>{uploadingKind === 'video' ? 'Uploading...' : 'Upload MP4'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) => handleUploadAsset('video', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <input
                  value={courseForm.videoUrl}
                  onChange={(e) => setCourseForm((p) => ({ ...p, videoUrl: e.target.value }))}
                  placeholder="https://youtube.com/watch?v=... or /api/academy/files/..."
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#102A43] inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-[#2385D1]" />
                    Course PDF / Syllabus Upload
                  </span>
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 cursor-pointer hover:bg-slate-50 font-semibold">
                    <Upload className="w-3 h-3" />
                    <span>{uploadingKind === 'pdf' ? 'Uploading...' : 'Upload PDF'}</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => handleUploadAsset('pdf', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <input
                  value={courseForm.pdfUrl}
                  onChange={(e) => setCourseForm((p) => ({ ...p, pdfUrl: e.target.value }))}
                  placeholder="Leave blank for auto-generated Syllabus PDF"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono"
                />
              </div>
            </div>

            {/* Highlights CSV */}
            <div className="text-xs">
              <label className="block font-semibold text-slate-600 mb-1">Key Highlights (Comma Separated)</label>
              <input
                value={courseForm.highlightsCsv}
                onChange={(e) => setCourseForm((p) => ({ ...p, highlightsCsv: e.target.value }))}
                className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
              />
            </div>

            {/* Subject Modules Builder */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-[#102A43]">
                  Subjects / Curriculum Modules Inside This Course ({subjectsList.length})
                </span>
                <button
                  type="button"
                  onClick={addSubjectRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Subject</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {subjectsList.map((sub, idx) => (
                  <div key={idx} className="p-3 bg-[#F5F8FC] border border-slate-200 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#2385D1]">SUBJECT {idx + 1}</span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(sub.isFreePreview)}
                            onChange={(e) => updateSubjectRow(idx, { isFreePreview: e.target.checked })}
                          />
                          <span>Free Demo Preview</span>
                        </label>
                        {subjectsList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSubjectRow(idx)}
                            className="text-red-600 hover:underline font-semibold"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        placeholder="Subject Title (e.g. Compulsory Maths)"
                        value={sub.title}
                        onChange={(e) => updateSubjectRow(idx, { title: e.target.value })}
                        className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded"
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="Lessons"
                        value={sub.lessonsCount}
                        onChange={(e) => updateSubjectRow(idx, { lessonsCount: Number(e.target.value || 1) })}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono"
                      />
                      <input
                        placeholder="Duration (e.g. 10 hrs)"
                        value={sub.duration}
                        onChange={(e) => updateSubjectRow(idx, { duration: e.target.value })}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        placeholder="Subject Video URL (YouTube/MP4)"
                        value={sub.videoUrl}
                        onChange={(e) => updateSubjectRow(idx, { videoUrl: e.target.value })}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono"
                      />
                      <input
                        placeholder="Subject PDF URL (optional)"
                        value={sub.pdfUrl}
                        onChange={(e) => updateSubjectRow(idx, { pdfUrl: e.target.value })}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded font-mono"
                      />
                      <input
                        placeholder="Short syllabus notes"
                        value={sub.description}
                        onChange={(e) => updateSubjectRow(idx, { description: e.target.value })}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#159447] hover:bg-[#117a3a] text-white text-xs sm:text-sm font-semibold rounded-lg"
              >
                {editingCourseId !== null ? 'Save Course Changes' : 'Publish Course to Academy'}
              </button>
            </div>
          </form>

          {/* Existing Courses Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 bg-[#F5F8FC] border-b border-slate-200 font-display font-bold text-sm text-[#102A43]">
              All Published Education Courses ({courses.length})
            </div>
            <div className="divide-y divide-slate-200">
              {courses.map((c) => (
                <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={c.imageUrl || '/src/assets/images/course_loksewa_psc_1796492623619.jpg'}
                      alt={c.titleEn}
                      className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-[#2385D1] font-semibold">
                        {c.code} · {c.categorySlug} · {c.levelLabel} · {c.showOnHome ? 'Shown on Home' : 'Catalog Only'}
                      </div>
                      <div className="font-bold text-sm text-[#102A43] truncate">{c.titleEn}</div>
                      <div className="text-slate-500 mt-0.5">
                        NPR {c.priceNpr.toLocaleString()} · {safeParseSubjects(c.subjectsJson).length} Subjects · {c.instructorName}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={c.pdfUrl || `/api/academy/syllabus-pdf/${c.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-[#102A43] hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#2385D1]" />
                      <span>PDF</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => startEditCourse(c)}
                      className="px-3 py-1.5 bg-[#102A43] text-white rounded-lg font-semibold inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCourse(c.id)}
                      className="p-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                      title="Delete course"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: CATEGORIES CRUD */}
      {!loading && subTab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={saveCategory} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display font-bold text-base text-[#102A43]">
                {editingCatId !== null ? `Edit Category #${editingCatId}` : 'Add Course Category'}
              </h3>
              {editingCatId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatForm(EMPTY_CAT_FORM);
                  }}
                  className="text-xs font-semibold text-slate-600"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Name (English) *</label>
                <input
                  required
                  value={catForm.nameEn}
                  onChange={(e) => setCatForm((p) => ({ ...p, nameEn: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Name (Nepali)</label>
                <input
                  value={catForm.nameNe}
                  onChange={(e) => setCatForm((p) => ({ ...p, nameNe: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Slug</label>
                <input
                  value={catForm.slug}
                  disabled={editingCatId !== null}
                  onChange={(e) => setCatForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="loksewa-psc"
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Description (EN)</label>
                <input
                  value={catForm.descriptionEn}
                  onChange={(e) => setCatForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Description (NE)</label>
                <input
                  value={catForm.descriptionNe}
                  onChange={(e) => setCatForm((p) => ({ ...p, descriptionNe: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-600">Cover Image</label>
                  <label className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F5F8FC] border border-slate-300 rounded cursor-pointer font-semibold">
                    <Upload className="w-3 h-3" />
                    <span>{uploadingKind === 'cat_img' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleUploadAsset('cat_img', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <input
                  value={catForm.imageUrl}
                  onChange={(e) => setCatForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F5F8FC] border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-[#102A43]">
                  <span>Sort:</span>
                  <input
                    type="number"
                    value={catForm.sortOrder}
                    onChange={(e) => setCatForm((p) => ({ ...p, sortOrder: e.target.value }))}
                    className="w-16 px-2 py-1 bg-[#F5F8FC] border border-slate-200 rounded font-mono"
                  />
                </label>
                <label className="inline-flex items-center gap-2 font-semibold text-[#102A43]">
                  <input
                    type="checkbox"
                    checked={catForm.isActive}
                    onChange={(e) => setCatForm((p) => ({ ...p, isActive: e.target.checked }))}
                  />
                  <span>Active Category</span>
                </label>
              </div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
              >
                {editingCatId !== null ? 'Update Category' : 'Add Category'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {categories.map((cat) => (
              <div key={cat.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={cat.imageUrl || '/src/assets/images/course_loksewa_psc_1796492623619.jpg'}
                    alt={cat.nameEn}
                    className="w-12 h-10 rounded object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#102A43] truncate">
                      {cat.nameEn} <span className="font-normal text-slate-500">({cat.nameNe})</span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      slug: {cat.slug} · sort: {cat.sortOrder} · {cat.isActive ? 'Active' : 'Hidden'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditCategory(cat)}
                    className="px-3 py-1.5 bg-[#102A43] text-white rounded-lg font-semibold inline-flex items-center gap-1"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="p-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                    title="Delete category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
