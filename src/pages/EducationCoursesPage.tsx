import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  PlayCircle,
  Search,
  Sparkles,
  Unlock,
  UserCheck,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import {
  useData,
  type CourseCategoryItem,
  type CourseItem,
  type CourseSubjectModule,
} from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { SafeImage } from '../components/SafeImage';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { getSafeUrl } from '../lib/media';

interface EnrollmentRecord {
  id: number;
  enrollmentNo: string;
  courseId: number;
  courseSlug: string;
  courseTitle: string;
  amountNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string;
  enrollmentStatus: string;
}

function parseSubjects(raw: string, fallbackVideo: string, fallbackPdf: string): CourseSubjectModule[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => ({
      title: String(item?.title || `Subject ${idx + 1}`),
      lessonsCount: Number(item?.lessonsCount || 8),
      duration: String(item?.duration || '5 hrs'),
      videoUrl: String(item?.videoUrl || fallbackVideo || ''),
      pdfUrl: String(item?.pdfUrl || fallbackPdf || ''),
      description: String(item?.description || ''),
      isFreePreview: item?.isFreePreview !== undefined ? Boolean(item.isFreePreview) : idx === 0,
    }));
  } catch {
    return [];
  }
}

function parseHighlights(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map((h) => String(h)) : [];
  } catch {
    return [];
  }
}

export function EducationCoursesPage() {
  const { categorySlug, courseSlug } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLanguage();
  const { user, profile, authFetch } = useAuth();
  const {
    courseCategories: bootstrapCats,
    courses: bootstrapCourses,
    loading: bootstrapLoading,
  } = useData();

  const [categories, setCategories] = useState<CourseCategoryItem[]>(bootstrapCats);
  const [courses, setCourses] = useState<CourseItem[]>(bootstrapCourses);
  const [selectedCategory, setSelectedCategory] = useState<string>(categorySlug || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');

  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);
  const [activeSubjectIdx, setActiveSubjectIdx] = useState(0);
  const [previewPdfOpen, setPreviewPdfOpen] = useState(false);

  const [myEnrollments, setMyEnrollments] = useState<EnrollmentRecord[]>([]);
  const [showEnrollCheckout, setShowEnrollCheckout] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentNote, setStudentNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'esewa' | 'khalti' | 'bank_transfer' | 'cash_office'>('esewa');
  const [submitting, setSubmitting] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [enrollSuccess, setEnrollSuccess] = useState<EnrollmentRecord | null>(null);

  useEffect(() => {
    setCategories(bootstrapCats);
    setCourses(bootstrapCourses);
  }, [bootstrapCats, bootstrapCourses]);

  useEffect(() => {
    if (categorySlug) {
      setSelectedCategory(categorySlug);
    } else if (!courseSlug) {
      setSelectedCategory('all');
    }
  }, [categorySlug, courseSlug]);

  useEffect(() => {
    if (profile) {
      setStudentName((prev) => prev || profile.fullName || '');
      setStudentPhone((prev) => prev || profile.phone || '');
      setStudentEmail((prev) => prev || profile.email || '');
    }
  }, [profile]);

  // Load current user's enrollments so purchased courses unlock automatically
  useEffect(() => {
    if (!user) {
      setMyEnrollments([]);
      return;
    }
    let mounted = true;
    authFetch('/api/dashboard/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (mounted && Array.isArray(d?.courseEnrollments)) {
          setMyEnrollments(d.courseEnrollments);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user, authFetch]);

  // Sync URL /courses/course/:courseSlug
  useEffect(() => {
    if (!courseSlug || courses.length === 0) return;
    const found = courses.find((c) => c.slug === courseSlug);
    if (found) {
      setActiveCourse(found);
      setActiveSubjectIdx(0);
      setPreviewPdfOpen(false);
      setShowEnrollCheckout(false);
      setEnrollSuccess(null);
    }
  }, [courseSlug, courses]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CourseCategoryItem>();
    categories.forEach((c) => map.set(c.slug, c));
    return map;
  }, [categories]);

  const courseCountsByCat = useMemo(() => {
    const counts = new Map<string, number>();
    courses.forEach((c) => {
      counts.set(c.categorySlug, (counts.get(c.categorySlug) || 0) + 1);
    });
    return counts;
  }, [courses]);

  const enrolledCourseSlugs = useMemo(() => {
    const set = new Set<string>();
    myEnrollments.forEach((e) => {
      if (e.enrollmentStatus === 'active' || e.enrollmentStatus === 'completed' || e.paymentStatus === 'paid') {
        set.add(e.courseSlug);
      }
    });
    if (enrollSuccess && (enrollSuccess.enrollmentStatus === 'active' || enrollSuccess.paymentStatus === 'paid')) {
      set.add(enrollSuccess.courseSlug);
    }
    return set;
  }, [myEnrollments, enrollSuccess]);

  const filteredCourses = useMemo(() => {
    let list = courses.filter((c) => c.isActive);
    if (selectedCategory !== 'all') {
      list = list.filter((c) => c.categorySlug === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((c) => {
        const hay = `${c.titleEn} ${c.titleNe} ${c.summaryEn} ${c.summaryNe} ${c.code} ${c.instructorName} ${c.subjectsJson} ${c.levelLabel}`.toLowerCase();
        return hay.includes(q);
      });
    }
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.priceNpr - b.priceNpr);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.priceNpr - a.priceNpr);
    if (sortBy === 'newest') return [...list].sort((a, b) => b.id - a.id);
    return [...list].sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || a.sortOrder - b.sortOrder);
  }, [courses, selectedCategory, searchQuery, sortBy]);

  const openCourseWorkspace = (course: CourseItem, startEnroll = false) => {
    setActiveCourse(course);
    setActiveSubjectIdx(0);
    setPreviewPdfOpen(false);
    setShowEnrollCheckout(startEnroll);
    setEnrollError(null);
    setEnrollSuccess(null);
  };

  const closeCourseWorkspace = () => {
    setActiveCourse(null);
    if (courseSlug) {
      navigate('/courses');
    }
  };

  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    setSubmitting(true);
    setEnrollError(null);
    try {
      const endpoint = '/api/academy/enroll';
      const bodyPayload = {
        courseId: activeCourse.id,
        courseSlug: activeCourse.slug,
        studentName,
        studentPhone,
        studentEmail,
        studentNote,
        paymentMethod,
        payNow: paymentMethod === 'esewa' || paymentMethod === 'khalti',
      };
      const res = user
        ? await authFetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload),
          })
        : await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to complete enrollment.');
      const created: EnrollmentRecord = data.enrollment;
      setEnrollSuccess(created);
      setMyEnrollments((prev) => [created, ...prev]);
      setShowEnrollCheckout(false);
    } catch (err: unknown) {
      setEnrollError(err instanceof Error ? err.message : 'Enrollment failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeSubjects = useMemo(() => {
    if (!activeCourse) return [];
    return parseSubjects(activeCourse.subjectsJson, activeCourse.videoUrl, activeCourse.pdfUrl);
  }, [activeCourse]);

  const activeHighlights = useMemo(() => {
    if (!activeCourse) return [];
    return parseHighlights(activeCourse.highlightsJson);
  }, [activeCourse]);

  const currentSubject = activeSubjects[activeSubjectIdx] || null;
  const isCourseUnlocked = activeCourse ? enrolledCourseSlugs.has(activeCourse.slug) || activeCourse.priceNpr === 0 : false;
  const isSubjectAccessible = Boolean(isCourseUnlocked || currentSubject?.isFreePreview);
  const currentPdfUrl = useMemo(() => {
    if (!activeCourse) return '';
    const candidate = currentSubject?.pdfUrl || activeCourse.pdfUrl || `/api/academy/syllabus-pdf/${activeCourse.slug}`;
    return getSafeUrl(candidate) || `/api/academy/syllabus-pdf/${activeCourse.slug}`;
  }, [activeCourse, currentSubject]);

  const currentVideoUrl = useMemo(() => {
    if (!activeCourse || !isSubjectAccessible) return '';
    return currentSubject?.videoUrl || activeCourse.videoUrl || '';
  }, [activeCourse, currentSubject, isSubjectAccessible]);

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      {/* Academy Hero Banner — Loksewa Computer Academy inspired clean academic stage */}
      <section className="bg-[#102A43] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#68D391] flex items-center gap-2">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>{t('NagrikSewa Digital Learning Academy · Nepal', 'नागरिक सेवा डिजिटल शिक्षा एकेडेमी · नेपाल')}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white">
              {t(
                'Lok Sewa, Play Group–12, AI Training & Computer Courses',
                'लोक सेवा, प्ले ग्रुप–कक्षा १२, AI तालिम र कम्प्युटर कोर्सहरू'
              )}
            </h1>

            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
              {t(
                'Structured Nepal CDC school curricula, Lok Sewa Aayog exam mastery, practical AI workflows, and computer diplomas with downloadable PDF notes, HD video lessons, and instant eSewa enrollment.',
                'नेपालको पाठ्यक्रम (CDC) अनुसार विद्यालय तह, लोक सेवा आयोग तयारी, व्यावहारिक एआई तालिम र कम्प्युटर डिप्लोमा — PDF नोट, भिडियो कक्षा र eSewa बाट तुरुन्तै खरिद सुविधा।'
              )}
            </p>

            {/* Quick Course Search */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'Search Lok Sewa, Class 10 SEE, Play Group, Python AI, MS Office, Tally...',
                    'लोक सेवा, कक्षा १० SEE, प्ले ग्रुप, AI, कम्प्युटर, ट्याली खोज्नुहोस्...'
                  )}
                  className="w-full pl-10 pr-4 py-3 rounded-lg bg-white text-[#102A43] text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2385D1]"
                />
              </div>
              {user && (
                <Link
                  to="/dashboard/courses"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#159447] hover:bg-[#19ad53] text-white text-sm font-semibold whitespace-nowrap transition-colors"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t('My Learning', 'मेरो सिकाइ')}
                    {myEnrollments.length > 0 ? ` (${myEnrollments.length})` : ''}
                  </span>
                </Link>
              )}
            </div>

            {/* Clean inline text stats (zero pill clutter) */}
            <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#68D391]" aria-hidden="true" />
                {t(`${courses.length} Structured Courses`, `${courses.length} व्यवस्थित कोर्सहरू`)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
                {t('PDF Syllabus & Study Books', 'PDF पाठ्यक्रम र नोटहरू')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
                {t('HD Video Lectures + Preview', 'HD भिडियो कक्षा + डेमो')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-white/15 bg-slate-900 shadow-lg">
              <SafeImage
                src={getSafeUrl('/src/assets/images/academy_hero_nepal_1796492623982.jpg')}
                alt={t('NagrikSewa Education Academy Classroom Nepal', 'नागरिक सेवा शिक्षा एकेडेमी कक्षा नेपाल')}
                fallbackTitle="NagrikSewa Academy"
                className="w-full h-60 sm:h-64 object-cover"
              />
              <div className="px-4 py-3 bg-[#0B1E30] flex items-center justify-between text-xs text-slate-200">
                <span className="font-semibold text-white">
                  {t('Instant PDF & Video Classroom Unlock', 'भुक्तानी पछि PDF र भिडियो तुरुन्तै अनलक')}
                </span>
                <span className="font-mono text-[#68D391]">eSewa · Khalti · Bank</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Category Cards Grid */}
        <section aria-label={t('Course Categories', 'कोर्स श्रेणीहरू')}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102A43]">
                {t('Browse by Academic & Skill Category', 'तह र सीप श्रेणी अनुसार कोर्स छान्नुहोस्')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {t(
                  'Select any track to view Nepal-aligned subjects, free sample video lessons, PDF study guides, and enrollment fees.',
                  'नेपालको पाठ्यक्रम अनुरूप विषयहरू, डेमो भिडियो, PDF गाइड र शुल्क हेर्न श्रेणी छान्नुहोस्।'
                )}
              </p>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  navigate('/courses');
                }}
                className="text-xs font-semibold text-[#2385D1] hover:underline"
              >
                {t('Show All Categories →', 'सबै श्रेणी हेर्नुहोस् →')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                if (categorySlug) navigate('/courses');
              }}
              className={`text-left p-4 rounded-xl border transition-all flex items-center gap-3.5 ${
                selectedCategory === 'all'
                  ? 'bg-[#102A43] text-white border-[#102A43] shadow-sm'
                  : 'bg-white text-[#102A43] border-slate-200 hover:border-[#2385D1]'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedCategory === 'all' ? 'bg-white/15 text-[#68D391]' : 'bg-[#F0F7FF] text-[#2385D1]'
                }`}
              >
                <Sparkles className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">
                  {t('All Course Tracks', 'सबै शिक्षा कोर्सहरू')}
                </div>
                <div className={`text-xs mt-0.5 ${selectedCategory === 'all' ? 'text-slate-300' : 'text-slate-500'}`}>
                  {courses.length} {t('courses available', 'कोर्स उपलब्ध')}
                </div>
              </div>
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.slug;
              const count = courseCountsByCat.get(cat.slug) || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    if (categorySlug || courseSlug) navigate(`/courses/category/${cat.slug}`);
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-all flex items-center gap-3.5 ${
                    isSelected
                      ? 'bg-[#102A43] text-white border-[#102A43] shadow-sm'
                      : 'bg-white text-[#102A43] border-slate-200 hover:border-[#159447]'
                  }`}
                >
                  <SafeImage
                    src={cat.imageUrl}
                    alt={t(cat.nameEn, cat.nameNe)}
                    fallbackTitle={cat.nameEn}
                    className="w-14 h-12 rounded-lg object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm leading-snug line-clamp-1">
                      {lang === 'ne' ? cat.nameNe : cat.nameEn}
                    </div>
                    <div className={`text-xs mt-0.5 ${isSelected ? 'text-[#68D391]' : 'text-slate-500'}`}>
                      {count} {t(count === 1 ? 'Course' : 'Courses', 'कोर्स')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Course Listings Section */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#102A43]">
                {selectedCategory === 'all'
                  ? t('Complete Course & Subject Catalog', 'सम्पूर्ण कोर्स तथा विषय सूची')
                  : lang === 'ne'
                  ? categoryMap.get(selectedCategory)?.nameNe || selectedCategory
                  : categoryMap.get(selectedCategory)?.nameEn || selectedCategory}
              </h2>
              {selectedCategory !== 'all' && categoryMap.get(selectedCategory) && (
                <p className="text-xs text-slate-600 mt-0.5">
                  {t(
                    categoryMap.get(selectedCategory)!.descriptionEn,
                    categoryMap.get(selectedCategory)!.descriptionNe
                  )}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="academy-sort" className="text-xs font-medium text-slate-600">
                {t('Sort:', 'क्रम:')}
              </label>
              <select
                id="academy-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium text-[#102A43]"
              >
                <option value="featured">{t('Featured & Popular', 'लोकप्रिय र सिफारिस')}</option>
                <option value="price_asc">{t('Fee: Low to High', 'शुल्क: कम देखि धेरै')}</option>
                <option value="price_desc">{t('Fee: High to Low', 'शुल्क: धेरै देखि कम')}</option>
                <option value="newest">{t('Recently Added', 'नयाँ थपिएको')}</option>
              </select>
            </div>
          </div>

          {bootstrapLoading && courses.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              {t('Loading Nepal education courses...', 'नेपालका शिक्षा कोर्सहरू लोड हुँदैछ...')}
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-slate-200 mt-6">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#102A43]">
                {t('No matching courses found.', 'खोजिएको कोर्स फेला परेन।')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-3 px-4 py-2 text-xs font-semibold bg-[#102A43] text-white rounded-lg"
              >
                {t('Reset Filters', 'फिल्टर रिसेट गर्नुहोस्')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
              {filteredCourses.map((course) => {
                const subjects = parseSubjects(course.subjectsJson, course.videoUrl, course.pdfUrl);
                const cat = categoryMap.get(course.categorySlug);
                const isEnrolled = enrolledCourseSlugs.has(course.slug) || course.priceNpr === 0;
                const totalLessons = subjects.reduce((sum, s) => sum + (s.lessonsCount || 0), 0);

                return (
                  <article
                    key={course.id}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-[#2385D1] hover:shadow-md transition-all"
                  >
                    <div className="relative bg-slate-100">
                      <SafeImage
                        src={
                          course.imageUrl ||
                          cat?.imageUrl ||
                          '/src/assets/images/academy_hero_nepal_1796492623982.jpg'
                        }
                        alt={t(course.titleEn, course.titleNe)}
                        fallbackTitle={course.titleEn}
                        className="w-full h-48 object-cover"
                      />
                      <div className="px-3 py-2 bg-[#102A43]/95 text-white text-[11px] flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold truncate">
                          {course.code || 'NS-EDU'} · {course.levelLabel}
                        </span>
                        {isEnrolled ? (
                          <span className="inline-flex items-center gap-1 text-[#68D391] font-semibold shrink-0">
                            <Unlock className="w-3 h-3" aria-hidden="true" />
                            {t('Unlocked', 'अनलक')}
                          </span>
                        ) : (
                          <span className="text-slate-200 shrink-0">{course.durationLabel}</span>
                        )}
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="text-xs font-semibold text-[#2385D1] mb-1">
                        {cat ? (lang === 'ne' ? cat.nameNe : cat.nameEn) : course.categorySlug}
                      </div>

                      <h3 className="font-display font-bold text-base text-[#102A43] leading-snug line-clamp-2">
                        {lang === 'ne' ? course.titleNe : course.titleEn}
                      </h3>

                      <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                        {lang === 'ne' ? course.summaryNe : course.summaryEn}
                      </p>

                      {/* Subjects preview snippet */}
                      {subjects.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t('Subjects Included', 'समावेश विषयहरू')} ({subjects.length}) · {totalLessons} {t('Lessons', 'पाठ')}
                          </div>
                          <ul className="space-y-1 text-xs text-slate-700">
                            {subjects.slice(0, 3).map((sub, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <ChevronRight className="w-3.5 h-3.5 text-[#159447] shrink-0 mt-0.5" aria-hidden="true" />
                                <span className="line-clamp-1">{sub.title}</span>
                              </li>
                            ))}
                            {subjects.length > 3 && (
                              <li className="text-[11px] font-medium text-[#2385D1] pl-5">
                                + {subjects.length - 3} {t('more subjects inside', 'थप विषयहरू भित्र')}
                              </li>
                            )}
                          </ul>
                        </div>
                      )}

                      <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-display font-bold text-lg text-[#102A43] tabular-nums">
                              {course.priceNpr === 0 ? t('Free', 'निःशुल्क') : `NPR ${course.priceNpr.toLocaleString()}`}
                            </span>
                            {course.originalPriceNpr > course.priceNpr && (
                              <span className="text-xs text-slate-400 line-through tabular-nums">
                                NPR {course.originalPriceNpr.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <FileText className="w-3 h-3 text-[#2385D1]" aria-hidden="true" />
                              PDF
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Video className="w-3 h-3 text-[#159447]" aria-hidden="true" />
                              Video
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openCourseWorkspace(course, false)}
                            className="px-3 py-2 text-xs font-semibold text-[#102A43] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                          >
                            {t('Curriculum & PDF', 'पाठ्यक्रम र PDF')}
                          </button>
                          <button
                            type="button"
                            onClick={() => openCourseWorkspace(course, !isEnrolled)}
                            className={`px-3.5 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                              isEnrolled
                                ? 'bg-[#2385D1] hover:bg-[#1b6fb1]'
                                : 'bg-[#159447] hover:bg-[#19ad53]'
                            }`}
                          >
                            {isEnrolled ? t('Open Class', 'कक्षा खोल्नुहोस्') : t('Buy Course', 'किन्नुहोस्')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Course Curriculum, Video Classroom, PDF Viewer & Buy/Enroll Modal */}
      {activeCourse && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={t(activeCourse.titleEn, activeCourse.titleNe)}
        >
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Top Header */}
            <div className="bg-[#102A43] text-white px-5 py-4 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="text-xs text-[#68D391] font-mono font-medium flex flex-wrap items-center gap-2">
                  <span>{activeCourse.code || 'NS-EDU'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCourse.levelLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCourse.durationLabel}</span>
                  {isCourseUnlocked && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-white font-semibold">
                        {t('Full Access Unlocked', 'पूर्ण पहुँच अनलक छ')}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold mt-1 truncate">
                  {lang === 'ne' ? activeCourse.titleNe : activeCourse.titleEn}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {t('Instructor:', 'प्रशिक्षक:')} {activeCourse.instructorName || 'NagrikSewa Faculty'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCourseWorkspace}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
                aria-label="Close course modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Two-Zone Education Sandbox Layout (60% Interactive Stage / 40% Curriculum & Checkout Deck) */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
              {/* Left Zone: Interactive Video Stage + Embedded PDF Syllabus Reader */}
              <div className="lg:col-span-7 p-5 space-y-5 border-b lg:border-b-0 lg:border-r border-slate-200 bg-[#F8FAFC]">
                {/* Active Subject Video Stage */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#2385D1] flex items-center gap-1.5">
                      <PlayCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {currentSubject
                          ? `${t('Subject', 'विषय')} ${activeSubjectIdx + 1}: ${currentSubject.title}`
                          : t('Course Overview', 'कोर्स परिचय')}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                      {isSubjectAccessible ? (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-[#159447]" aria-hidden="true" />
                          <span className="text-[#159447]">
                            {isCourseUnlocked ? t('Enrolled Lesson', 'पूर्ण पाठ') : t('Free Sample Preview', 'निःशुल्क डेमो')}
                          </span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                          <span className="text-amber-700">
                            {t('Enroll to Unlock Full Video', 'पूर्ण भिडियोको लागि कोर्स किन्नुहोस्')}
                          </span>
                        </>
                      )}
                    </span>
                  </div>

                  {isSubjectAccessible ? (
                    currentVideoUrl ? (
                      <RichMediaViewer
                        videoUrl={currentVideoUrl}
                        imageUrl={undefined}
                        alt={currentSubject?.title || activeCourse.titleEn}
                      />
                    ) : (
                      <RichMediaViewer
                        imageUrl={activeCourse.imageUrl}
                        alt={activeCourse.titleEn}
                      />
                    )
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                      <Lock className="w-9 h-9 text-amber-600 mx-auto" aria-hidden="true" />
                      <h3 className="font-bold text-sm text-[#102A43]">
                        {t(
                          'This Subject Video Lecture Requires Enrollment',
                          'यो विषयको भिडियो कक्षा हेर्न कोर्स नामाङ्कन आवश्यक छ'
                        )}
                      </h3>
                      <p className="text-xs text-slate-600 max-w-md mx-auto">
                        {t(
                          'Subject 1 is open as a free preview. Complete eSewa / Khalti enrollment on the right to unlock all subject videos and full PDF study books instantly.',
                          'विषय १ निःशुल्क डेमोको रूपमा खुला छ। सबै विषयका भिडियो र PDF पुस्तक अनलक गर्न दायाँतिरबाट eSewa / Khalti बाट खरिद गर्नुहोस्।'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowEnrollCheckout(true)}
                        className="px-4 py-2 bg-[#159447] hover:bg-[#19ad53] text-white text-xs font-semibold rounded-lg"
                      >
                        {t(
                          `Unlock Full Course — NPR ${activeCourse.priceNpr.toLocaleString()}`,
                          `पूर्ण कोर्स अनलक — रु. ${activeCourse.priceNpr.toLocaleString()}`
                        )}
                      </button>
                    </div>
                  )}

                  {currentSubject?.description && (
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">
                      {currentSubject.description}
                    </p>
                  )}
                </div>

                {/* PDF Study Guide & Syllabus Action Bar + Embedded Viewer */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2385D1] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-[#102A43]">
                          {t('Course Syllabus & Study Notes PDF', 'कोर्स पाठ्यक्रम र अध्ययन नोट (PDF)')}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {isCourseUnlocked
                            ? t('Full Course PDF Book & Notes Ready', 'पूर्ण कोर्स PDF पुस्तक र नोट तयार छ')
                            : t('Preview & Download Course Syllabus PDF', 'पाठ्यक्रम PDF हेर्नुहोस् र डाउनलोड गर्नुहोस्')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPdfOpen((v) => !v)}
                        className="px-3 py-1.5 text-xs font-semibold border border-[#2385D1] text-[#2385D1] rounded-lg hover:bg-[#EFF6FF]"
                      >
                        {previewPdfOpen
                          ? t('Hide PDF Reader', 'PDF लुकाउनुहोस्')
                          : t('Read PDF Inline', 'यहीँ PDF पढ्नुहोस्')}
                      </button>
                      <a
                        href={currentPdfUrl}
                        download={`${activeCourse.slug}-syllabus.pdf`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#102A43] text-white rounded-lg hover:bg-[#1B3B5A]"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('Download PDF', 'PDF डाउनलोड')}</span>
                      </a>
                      <a
                        href={currentPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-500 hover:text-[#102A43] border border-slate-200 rounded-lg"
                        title={t('Open PDF in browser tab', 'नयाँ ट्याबमा PDF खोल्नुहोस्')}
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  {previewPdfOpen && (
                    <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-100 h-80">
                      <iframe
                        src={currentPdfUrl}
                        title={`${activeCourse.titleEn} PDF`}
                        className="w-full h-full"
                      />
                    </div>
                  )}
                </div>

                {/* Course Overview & Highlights */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-bold text-sm text-[#102A43]">
                    {t('About This Course', 'यो कोर्सको विवरण')}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {lang === 'ne' ? activeCourse.descriptionNe : activeCourse.descriptionEn}
                  </p>
                  {activeHighlights.length > 0 && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {activeHighlights.map((hl, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-[#102A43]">
                          <CheckCircle2 className="w-4 h-4 text-[#159447] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right Zone: Subjects Deck + Enroll / Buy Checkout */}
              <div className="lg:col-span-5 p-5 space-y-5 bg-white">
                {/* Price & Enrollment Card */}
                <div className="rounded-xl border border-slate-200 bg-[#F5F8FC] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-medium text-slate-500 block">
                        {t('Course Enrollment Fee', 'कोर्स नामाङ्कन शुल्क')}
                      </span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-display text-2xl font-bold text-[#102A43] tabular-nums">
                          {activeCourse.priceNpr === 0
                            ? t('Free', 'निःशुल्क')
                            : `NPR ${activeCourse.priceNpr.toLocaleString()}`}
                        </span>
                        {activeCourse.originalPriceNpr > activeCourse.priceNpr && (
                          <span className="text-xs text-slate-400 line-through tabular-nums">
                            NPR {activeCourse.originalPriceNpr.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    {isCourseUnlocked ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6F4EA] text-[#159447] text-xs font-bold">
                        <Award className="w-4 h-4" aria-hidden="true" />
                        <span>{t('Enrolled', 'नामाङ्कित')}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowEnrollCheckout((v) => !v)}
                        className="px-4 py-2.5 rounded-lg bg-[#159447] hover:bg-[#19ad53] text-white text-xs sm:text-sm font-semibold transition-colors"
                      >
                        {showEnrollCheckout
                          ? t('View Curriculum', 'पाठ्यक्रम हेर्नुहोस्')
                          : t('Buy & Pay Now', 'अहिले किन्नुहोस्')}
                      </button>
                    )}
                  </div>

                  {enrollSuccess && (
                    <div className="p-3.5 rounded-xl bg-[#E6F4EA] border border-[#159447]/30 space-y-2 text-xs text-[#102A43]">
                      <div className="font-bold text-[#159447] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {enrollSuccess.enrollmentStatus === 'active'
                            ? t('Course Unlocked Successfully!', 'कोर्स सफलतापूर्वक अनलक भयो!')
                            : t('Enrollment Registered!', 'कोर्स नामाङ्कन दर्ता भयो!')}
                        </span>
                      </div>
                      <p>
                        {t('Enrollment No:', 'दर्ता नं:')}{' '}
                        <span className="font-mono font-bold">{enrollSuccess.enrollmentNo}</span>
                        {enrollSuccess.paymentRef ? ` · Ref: ${enrollSuccess.paymentRef}` : ''}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to="/dashboard/courses"
                          className="inline-flex items-center gap-1 font-semibold text-[#2385D1] hover:underline"
                        >
                          <span>{t('Go to My Dashboard Courses', 'मेरो ड्यासबोर्ड कोर्समा जानुहोस्')}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {showEnrollCheckout && !enrollSuccess && (
                    <form onSubmit={handleEnrollSubmit} className="space-y-3 pt-2 border-t border-slate-200">
                      <div className="text-xs font-bold text-[#102A43] flex items-center gap-1.5">
                        <Wallet className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                        <span>{t('Complete Course Purchase', 'कोर्स भुक्तानी र नामाङ्कन पूरा गर्नुहोस्')}</span>
                      </div>

                      {enrollError && (
                        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                          {enrollError}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {t('Student Full Name *', 'विद्यार्थीको पूरा नाम *')}
                        </label>
                        <input
                          type="text"
                          required
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder={t('e.g. Aayush Sharma', 'जस्तै: आयुष शर्मा')}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            {t('Mobile Number *', 'मोबाइल नम्बर *')}
                          </label>
                          <input
                            type="tel"
                            required
                            value={studentPhone}
                            onChange={(e) => setStudentPhone(e.target.value)}
                            placeholder="+977-98..."
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            {t('Email Address *', 'इमेल ठेगाना *')}
                          </label>
                          <input
                            type="email"
                            required
                            value={studentEmail}
                            onChange={(e) => setStudentEmail(e.target.value)}
                            placeholder="student@email.com"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {t('Payment Method', 'भुक्तानी माध्यम')}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'esewa', label: t('eSewa (Instant Unlock)', 'eSewa (तुरुन्त अनलक)') },
                            { id: 'khalti', label: t('Khalti (Instant Unlock)', 'Khalti (तुरुन्त अनलक)') },
                            { id: 'bank_transfer', label: t('Bank / ConnectIPS', 'बैंक / ConnectIPS') },
                            { id: 'cash_office', label: t('Cash at Academy Desk', 'कार्यालयमा नगद') },
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPaymentMethod(m.id as typeof paymentMethod)}
                              className={`p-2 text-left rounded-lg border text-[11px] font-semibold transition-colors ${
                                paymentMethod === m.id
                                  ? 'bg-[#102A43] text-white border-[#102A43]'
                                  : 'bg-white text-[#102A43] border-slate-300 hover:border-[#2385D1]'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {t('Note / Preferred Batch (Optional)', 'नोट / ब्याच (ऐच्छिक)')}
                        </label>
                        <input
                          type="text"
                          value={studentNote}
                          onChange={(e) => setStudentNote(e.target.value)}
                          placeholder={t('Morning / Evening / Printed Notes request', 'बिहान / बेलुका / प्रिन्टेड नोट')}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 px-4 bg-[#159447] hover:bg-[#19ad53] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
                      >
                        {submitting
                          ? t('Processing Enrollment...', 'प्रक्रिया हुँदैछ...')
                          : paymentMethod === 'esewa' || paymentMethod === 'khalti'
                          ? t(
                              `Pay NPR ${activeCourse.priceNpr.toLocaleString()} & Unlock Now`,
                              `रु. ${activeCourse.priceNpr.toLocaleString()} भुक्तानी र अनलक गर्नुहोस्`
                            )
                          : t(
                              `Confirm Enrollment — NPR ${activeCourse.priceNpr.toLocaleString()}`,
                              `नामाङ्कन पुष्टि गर्नुहोस् — रु. ${activeCourse.priceNpr.toLocaleString()}`
                            )}
                      </button>
                    </form>
                  )}
                </div>

                {/* Subject-wise Syllabus Accordion / Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-[#102A43]">
                      {t('Subjects & Syllabus Modules', 'विषय र पाठ्यक्रम मोड्युलहरू')} ({activeSubjects.length})
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      {t('Click any subject to open', 'हेर्न विषयमा क्लिक गर्नुहोस्')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {activeSubjects.map((sub, idx) => {
                      const active = activeSubjectIdx === idx;
                      const unlocked = isCourseUnlocked || sub.isFreePreview;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveSubjectIdx(idx)}
                          className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                            active
                              ? 'bg-[#F0F7FF] border-[#2385D1] shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                              active ? 'bg-[#2385D1] text-white' : 'bg-slate-100 text-[#102A43]'
                            }`}
                          >
                            {idx + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-xs text-[#102A43] leading-snug">
                              {sub.title}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Video className="w-3 h-3" aria-hidden="true" />
                                {sub.lessonsCount} {t('lessons', 'पाठ')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" aria-hidden="true" />
                                {sub.duration}
                              </span>
                              <span aria-hidden="true">·</span>
                              {unlocked ? (
                                <span className="text-[#159447] font-semibold">
                                  {isCourseUnlocked ? t('Unlocked', 'अनलक') : t('Free Demo', 'निःशुल्क डेमो')}
                                </span>
                              ) : (
                                <span className="text-amber-700 font-medium inline-flex items-center gap-0.5">
                                  <Lock className="w-3 h-3" aria-hidden="true" />
                                  {t('Enrolled Only', 'नामाङ्कन पछि')}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {user && (
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#159447]" aria-hidden="true" />
                      {t('Signed in as', 'लगइन:')} {profile?.fullName || profile?.email}
                    </span>
                    <Link to="/dashboard/courses" className="font-semibold text-[#2385D1] hover:underline">
                      {t('My Courses →', 'मेरो कोर्स →')}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
