import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUp,
  ArrowDown,
  Calendar,
  Download,
  FileArchive,
  FileImage,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Scissors,
  Trash2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { useLanguage } from '../context/LanguageContext';
import { SeoHead } from '../components/SeoHead';
import {
  AD_MONTHS_EN,
  adToBs,
  BS_MONTH_DAYS,
  BS_MONTHS_EN,
  BS_MONTHS_NE,
  bsToAd,
  getNepalDateParts,
  toNepaliDigits,
  WEEKDAYS_EN,
  WEEKDAYS_NE,
} from '../lib/nepaliDate';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

type ToolTab = 'date' | 'pdf_to_img' | 'img_to_pdf' | 'img_convert' | 'pdf_merge_split' | 'text_to_pdf';

interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  sizeKb: number;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function fileToImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unable to decode image: ${file.name}`));
    };
    img.src = url;
  });
}

function parsePageSelection(input: string, totalPages: number): number[] {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>();
  for (const part of trimmed.split(',')) {
    const seg = part.trim();
    if (!seg) continue;
    if (seg.includes('-')) {
      const [rawStart, rawEnd] = seg.split('-');
      const start = Math.max(1, Math.min(totalPages, Number(rawStart)));
      const end = Math.max(1, Math.min(totalPages, Number(rawEnd)));
      if (Number.isInteger(start) && Number.isInteger(end)) {
        const lo = Math.min(start, end);
        const hi = Math.max(start, end);
        for (let p = lo; p <= hi; p++) pages.add(p);
      }
    } else {
      const num = Number(seg);
      if (Number.isInteger(num) && num >= 1 && num <= totalPages) {
        pages.add(num);
      }
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export function ToolsConverterPage() {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<ToolTab>('date');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const npt = getNepalDateParts(now);
  const bsToday = adToBs(npt.year, npt.month, npt.day);

  // --- 1. Nepali Date Converter & Age Calculator State ---
  const [adInput, setAdInput] = useState(() => {
    const mm = String(npt.month).padStart(2, '0');
    const dd = String(npt.day).padStart(2, '0');
    return `${npt.year}-${mm}-${dd}`;
  });
  const [bsYearInput, setBsYearInput] = useState(() => bsToday?.year || 2083);
  const [bsMonthInput, setBsMonthInput] = useState(() => bsToday?.month || 8);
  const [bsDayInput, setBsDayInput] = useState(() => bsToday?.day || 19);
  const [dobAd, setDobAd] = useState('1998-05-15');

  const adParts = adInput.split('-').map(Number);
  const convertedBs =
    adParts.length === 3 && adParts.every((n) => Number.isInteger(n))
      ? adToBs(adParts[0], adParts[1], adParts[2])
      : null;

  const maxBsDays = BS_MONTH_DAYS[bsYearInput]?.[bsMonthInput - 1] || 30;
  const clampedBsDay = Math.min(bsDayInput, maxBsDays);
  const convertedAd = bsToAd(bsYearInput, bsMonthInput, clampedBsDay);

  const ageCalc = (() => {
    const p = dobAd.split('-').map(Number);
    if (p.length !== 3 || p.some((n) => !Number.isInteger(n))) return null;
    const birth = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    const todayUtc = new Date(Date.UTC(npt.year, npt.month - 1, npt.day));
    if (birth > todayUtc) return null;
    let years = todayUtc.getUTCFullYear() - birth.getUTCFullYear();
    let months = todayUtc.getUTCMonth() - birth.getUTCMonth();
    let days = todayUtc.getUTCDate() - birth.getUTCDate();
    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(
        Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 0)
      ).getUTCDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return { years, months, days, dobBs: adToBs(p[0], p[1], p[2]) };
  })();

  // --- 2. PDF to JPG / PNG State ---
  const [pdfToImgFile, setPdfToImgFile] = useState<File | null>(null);
  const [pdfImgFormat, setPdfImgFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [pdfImgScale, setPdfImgScale] = useState(2);
  const [pdfPages, setPdfPages] = useState<RenderedPdfPage[]>([]);
  const [pdfImgLoading, setPdfImgLoading] = useState(false);
  const [pdfImgError, setPdfImgError] = useState<string | null>(null);

  const handleConvertPdfToImages = async () => {
    if (!pdfToImgFile) return;
    setPdfImgLoading(true);
    setPdfImgError(null);
    setPdfPages([]);
    try {
      const buffer = await pdfToImgFile.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
      const rendered: RenderedPdfPage[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: pdfImgScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context unavailable');
        if (pdfImgFormat === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const dataUrl = canvas.toDataURL(pdfImgFormat, 0.92);
        const approxBytes = Math.round(((dataUrl.split(',')[1] || '').length * 3) / 4);
        rendered.push({
          pageNumber: i,
          dataUrl,
          sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
        });
      }
      setPdfPages(rendered);
    } catch (err) {
      setPdfImgError(
        err instanceof Error
          ? err.message
          : t('Unable to render PDF pages.', 'पीडीएफ पृष्ठ रूपान्तरण गर्न सकिएन।')
      );
    } finally {
      setPdfImgLoading(false);
    }
  };

  const handleDownloadAllPagesZip = async () => {
    if (pdfPages.length === 0) return;
    const zip = new JSZip();
    const ext = pdfImgFormat === 'image/png' ? 'png' : 'jpg';
    const baseName = (pdfToImgFile?.name || 'document').replace(/\.pdf$/i, '');
    for (const p of pdfPages) {
      const base64 = p.dataUrl.split(',')[1] || '';
      zip.file(`${baseName}-page-${p.pageNumber}.${ext}`, base64, { base64: true });
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${baseName}-pages.zip`);
  };

  // --- 3. JPG / PNG / WEBP to PDF State ---
  const [imgToPdfFiles, setImgToPdfFiles] = useState<File[]>([]);
  const [imgPdfSize, setImgPdfSize] = useState<'a4' | 'fit'>('a4');
  const [imgPdfMargin, setImgPdfMargin] = useState<number>(24);
  const [imgPdfLoading, setImgPdfLoading] = useState(false);
  const [imgPdfError, setImgPdfError] = useState<string | null>(null);

  const moveImgFile = (idx: number, dir: -1 | 1) => {
    setImgToPdfFiles((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleBuildPdfFromImages = async () => {
    if (imgToPdfFiles.length === 0) return;
    setImgPdfLoading(true);
    setImgPdfError(null);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const file of imgToPdfFiles) {
        const img = await fileToImageElement(file);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0);

        const isPng = file.type === 'image/png';
        const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92);
        const bytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
        const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

        if (imgPdfSize === 'fit') {
          const w = embedded.width + imgPdfMargin * 2;
          const h = embedded.height + imgPdfMargin * 2;
          const page = pdfDoc.addPage([w, h]);
          page.drawImage(embedded, {
            x: imgPdfMargin,
            y: imgPdfMargin,
            width: embedded.width,
            height: embedded.height,
          });
        } else {
          // A4 Portrait (595.28 x 841.89 pt) or Landscape if wide image
          const isLandscape = embedded.width > embedded.height;
          const pageW = isLandscape ? 841.89 : 595.28;
          const pageH = isLandscape ? 595.28 : 841.89;
          const page = pdfDoc.addPage([pageW, pageH]);
          const availW = pageW - imgPdfMargin * 2;
          const availH = pageH - imgPdfMargin * 2;
          const scale = Math.min(availW / embedded.width, availH / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          page.drawImage(embedded, {
            x: (pageW - drawW) / 2,
            y: (pageH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }
      const pdfBytes = await pdfDoc.save();
      downloadBlob(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), 'nagriksewa-images.pdf');
    } catch (err) {
      setImgPdfError(err instanceof Error ? err.message : 'Unable to convert images to PDF.');
    } finally {
      setImgPdfLoading(false);
    }
  };

  // --- 4. Image Format & Size Converter State ---
  const [srcImageFile, setSrcImageFile] = useState<File | null>(null);
  const [targetImgFormat, setTargetImgFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [imgPreset, setImgPreset] = useState<'original' | 'psc_photo' | 'psc_sign' | 'max1200'>('original');
  const [imgQuality, setImgQuality] = useState(85);
  const [convertedImgResult, setConvertedImgResult] = useState<{
    dataUrl: string;
    sizeKb: number;
    width: number;
    height: number;
    ext: string;
  } | null>(null);

  const handleConvertImageFormat = async () => {
    if (!srcImageFile) return;
    const img = await fileToImageElement(srcImageFile);
    let outW = img.naturalWidth;
    let outH = img.naturalHeight;

    if (imgPreset === 'psc_photo') {
      outW = 350;
      outH = 450;
    } else if (imgPreset === 'psc_sign') {
      outW = 300;
      outH = 120;
    } else if (imgPreset === 'max1200' && outW > 1200) {
      const ratio = 1200 / outW;
      outW = 1200;
      outH = Math.round(outH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (targetImgFormat === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.drawImage(img, 0, 0, outW, outH);
    const dataUrl = canvas.toDataURL(targetImgFormat, imgQuality / 100);
    const approxBytes = Math.round(((dataUrl.split(',')[1] || '').length * 3) / 4);
    const ext = targetImgFormat === 'image/png' ? 'png' : targetImgFormat === 'image/webp' ? 'webp' : 'jpg';
    setConvertedImgResult({
      dataUrl,
      sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
      width: outW,
      height: outH,
      ext,
    });
  };

  // --- 5. PDF Merge & Split State ---
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitTotalPages, setSplitTotalPages] = useState(0);
  const [splitRange, setSplitRange] = useState('1');
  const [pdfToolError, setPdfToolError] = useState<string | null>(null);
  const [pdfToolBusy, setPdfToolBusy] = useState(false);

  const handleMergePdfs = async () => {
    if (mergeFiles.length < 2) return;
    setPdfToolBusy(true);
    setPdfToolError(null);
    try {
      const merged = await PDFDocument.create();
      for (const file of mergeFiles) {
        const bytes = await file.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), 'nagriksewa-merged.pdf');
    } catch (err) {
      setPdfToolError(err instanceof Error ? err.message : 'Unable to merge PDFs.');
    } finally {
      setPdfToolBusy(false);
    }
  };

  const handleSelectSplitPdf = async (file: File | null) => {
    setSplitFile(file);
    setPdfToolError(null);
    if (!file) {
      setSplitTotalPages(0);
      return;
    }
    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      setSplitTotalPages(doc.getPageCount());
      setSplitRange(`1-${doc.getPageCount()}`);
    } catch {
      setPdfToolError(t('Invalid or encrypted PDF file.', 'अमान्य वा पासवर्ड भएको पीडीएफ फाइल।'));
      setSplitTotalPages(0);
    }
  };

  const handleExtractPdfPages = async () => {
    if (!splitFile || splitTotalPages === 0) return;
    const selected = parsePageSelection(splitRange, splitTotalPages);
    if (selected.length === 0) {
      setPdfToolError(t('Enter valid page numbers (e.g. 1-3, 5).', 'मान्य पृष्ठ संख्या लेख्नुहोस् (जस्तै: 1-3, 5)।'));
      return;
    }
    setPdfToolBusy(true);
    setPdfToolError(null);
    try {
      const bytes = await splitFile.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(
        src,
        selected.map((p) => p - 1)
      );
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save();
      const base = splitFile.name.replace(/\.pdf$/i, '');
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-extracted.pdf`);
    } catch (err) {
      setPdfToolError(err instanceof Error ? err.message : 'Unable to extract PDF pages.');
    } finally {
      setPdfToolBusy(false);
    }
  };

  // --- 6. Text / Application Draft to PDF State ---
  const [textDocTitle, setTextDocTitle] = useState('Formal Citizen Application / निवेदन');
  const [textDocBody, setTextDocBody] = useState(
    'To,\nThe Concerned Authority,\n\nSubject: Request for Certificate Verification\n\nRespected Sir/Madam,\nI kindly request assistance regarding my document verification.\n\nSincerely,\nCitizen Name'
  );
  const [textBusy, setTextBusy] = useState(false);

  const handleExportTextToPdf = async () => {
    if (!textDocBody.trim()) return;
    setTextBusy(true);
    try {
      const hasNonAscii = /[^\x20-\x7E\r\n\t]/.test(`${textDocTitle}\n${textDocBody}`);
      const pdfDoc = await PDFDocument.create();

      if (!hasNonAscii) {
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        let page = pdfDoc.addPage([595.28, 841.89]);
        let y = 785;
        const margin = 52;
        const maxW = 595.28 - margin * 2;

        if (textDocTitle.trim()) {
          page.drawText(textDocTitle.trim(), { x: margin, y, size: 15, font: boldFont, color: rgb(0.06, 0.16, 0.26) });
          y -= 28;
        }

        const paragraphs = textDocBody.split(/\r?\n/);
        for (const para of paragraphs) {
          const words = para.split(' ');
          let line = '';
          for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (font.widthOfTextAtSize(candidate, 11) > maxW && line) {
              if (y < 60) {
                page = pdfDoc.addPage([595.28, 841.89]);
                y = 785;
              }
              page.drawText(line, { x: margin, y, size: 11, font, color: rgb(0.12, 0.16, 0.22) });
              y -= 17;
              line = word;
            } else {
              line = candidate;
            }
          }
          if (y < 60) {
            page = pdfDoc.addPage([595.28, 841.89]);
            y = 785;
          }
          page.drawText(line, { x: margin, y, size: 11, font, color: rgb(0.12, 0.16, 0.22) });
          y -= 17;
        }
      } else {
        // Unicode / Nepali Devanagari safe rendering via Canvas -> PNG -> PDF
        const pageW = 1240;
        const pageH = 1754;
        const margin = 100;
        const lineHeight = 42;
        const canvas = document.createElement('canvas');
        canvas.width = pageW;
        canvas.height = pageH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');

        const flushPage = async () => {
          const dataUrl = canvas.toDataURL('image/png');
          const bytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
          const png = await pdfDoc.embedPng(bytes);
          const p = pdfDoc.addPage([595.28, 841.89]);
          p.drawImage(png, { x: 0, y: 0, width: 595.28, height: 841.89 });
        };

        const initPage = () => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, pageW, pageH);
          ctx.fillStyle = '#102A43';
          ctx.font = '28px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
        };

        initPage();
        let y = 130;
        if (textDocTitle.trim()) {
          ctx.font = 'bold 34px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
          ctx.fillText(textDocTitle.trim(), margin, y);
          y += 64;
          ctx.font = '28px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
        }

        const paragraphs = textDocBody.split(/\r?\n/);
        for (const para of paragraphs) {
          const words = para.split(' ');
          let line = '';
          for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (ctx.measureText(candidate).width > pageW - margin * 2 && line) {
              if (y > pageH - 110) {
                await flushPage();
                initPage();
                y = 130;
              }
              ctx.fillText(line, margin, y);
              y += lineHeight;
              line = word;
            } else {
              line = candidate;
            }
          }
          if (y > pageH - 110) {
            await flushPage();
            initPage();
            y = 130;
          }
          ctx.fillText(line, margin, y);
          y += lineHeight;
        }
        await flushPage();
      }

      const out = await pdfDoc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), 'nagriksewa-document.pdf');
    } finally {
      setTextBusy(false);
    }
  };

  const tabs: Array<{ id: ToolTab; en: string; ne: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'date', en: 'Nepali Date Converter (B.S. ↔ A.D.)', ne: 'नेपाली मिति कन्भर्टर (वि.सं. ↔ ई.सं.)', icon: Calendar },
    { id: 'pdf_to_img', en: 'PDF to JPG / PNG', ne: 'PDF बाट JPG / PNG', icon: FileImage },
    { id: 'img_to_pdf', en: 'JPG / PNG to PDF', ne: 'JPG / PNG बाट PDF', icon: ImageIcon },
    { id: 'img_convert', en: 'Image Converter & KB Resize', ne: 'फोटो कन्भर्टर र साइज घटाउने', icon: ArrowLeftRight },
    { id: 'pdf_merge_split', en: 'PDF Merge & Split', ne: 'PDF जोड्ने र छुट्टयाउने', icon: Scissors },
    { id: 'text_to_pdf', en: 'Text / Application to PDF', ne: 'निवेदन / टेक्स्ट बाट PDF', icon: FileText },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <SeoHead
        title={t('Nepali Date & File Converter Suite', 'नेपाली मिति र फाइल कन्भर्टर उपकरण')}
        description="Convert Bikram Sambat (B.S.) and Gregorian (A.D.) dates, convert PDF to JPG, JPG to PDF, merge or split PDFs, and resize PSC documents privately in your browser."
      />

      {/* Live Nepal Date, Day & Time Banner */}
      <div className="bg-[#102A43] text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#68D391]">
            {t('Citizen Utility Suite · 100% Private Browser Processing', 'नागरिक डिजिटल उपकरण · गोप्य र सुरक्षित')}
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl">
            {t('Nepali Date Converter & Document File Tools', 'नेपाली मिति तथा कागजात फाइल कन्भर्टर')}
          </h1>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
            {t(
              'Convert B.S. ↔ A.D. dates, calculate exact age for Lok Sewa, convert PDF ↔ JPG/PNG/WebP, merge/split PDFs, and compress photos without uploading sensitive citizen files to external servers.',
              'वि.सं. र ई.सं. मिति रूपान्तरण, लोक सेवा उमेर गणना, PDF ↔ JPG/PNG/WebP कन्भर्ट, PDF जोड्ने/छुट्टयाउने तथा फोटो साइज घटाउने सम्पूर्ण कार्यहरू।'
            )}
          </p>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-xl px-5 py-3.5 shrink-0 space-y-1">
          <div className="text-[11px] text-white/70 uppercase tracking-wide">
            {t('Today in Nepal (NPT)', 'आजको नेपाली मिति र समय')}
          </div>
          <div className="font-display font-bold text-lg text-[#68D391] font-mono-tabular">
            {lang === 'ne'
              ? `${bsToday ? bsToday.formattedNe : ''} · ${WEEKDAYS_NE[npt.weekdayIndex]}`
              : `${bsToday ? bsToday.formattedEn : ''} · ${WEEKDAYS_EN[npt.weekdayIndex]}`}
          </div>
          <div className="text-xs text-white/90 font-mono-tabular">
            {AD_MONTHS_EN[npt.month - 1]} {npt.day}, {npt.year} A.D. · {lang === 'ne' ? `${toNepaliDigits(npt.timeNe)}` : npt.timeEn}
          </div>
        </div>
      </div>

      {/* Tool Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#102A43] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-[#102A43] hover:border-[#2385D1]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(tab.en, tab.ne)}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Date Converter Tab */}
      {activeTab === 'date' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* AD to BS */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('English (A.D.) to Nepali (B.S.) Converter', 'ई.सं. (A.D.) बाट वि.सं. (B.S.) कन्भर्टर')}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t('Select English Date (A.D.)', 'ई.सं. मिति छान्नुहोस्')}
              </label>
              <input
                type="date"
                min="1943-04-14"
                max="2043-04-13"
                value={adInput}
                onChange={(e) => setAdInput(e.target.value)}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono-tabular"
              />
            </div>

            {convertedBs ? (
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#159447]/30 space-y-1.5">
                <div className="text-xs text-slate-500">{t('Converted Bikram Sambat Date', 'रूपान्तरित वि.सं. मिति')}</div>
                <div className="font-display font-bold text-2xl text-[#159447]">
                  {convertedBs.formattedNe} ({convertedBs.weekdayNe})
                </div>
                <div className="text-sm font-semibold text-[#102A43]">
                  {convertedBs.formattedEn} · {convertedBs.weekdayEn}
                </div>
                <div className="text-xs text-slate-500 font-mono-tabular">ISO B.S.: {convertedBs.isoBs}</div>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                {t('Please choose an A.D. date between 1943-04-14 and 2043-04-13.', 'कृपया १९४३-०४-१४ देखि २०४३-०४-१३ बीचको मिति छान्नुहोस्।')}
              </div>
            )}
          </div>

          {/* BS to AD */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Nepali (B.S.) to English (A.D.) Converter', 'वि.सं. (B.S.) बाट ई.सं. (A.D.) कन्भर्टर')}
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('B.S. Year', 'साल')}</label>
                <select
                  value={bsYearInput}
                  onChange={(e) => setBsYearInput(Number(e.target.value))}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono-tabular"
                >
                  {Object.keys(BS_MONTH_DAYS).map((y) => (
                    <option key={y} value={Number(y)}>
                      {y} ({toNepaliDigits(y)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('B.S. Month', 'महिना')}</label>
                <select
                  value={bsMonthInput}
                  onChange={(e) => setBsMonthInput(Number(e.target.value))}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                >
                  {BS_MONTHS_EN.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {idx + 1}. {m} / {BS_MONTHS_NE[idx]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{t('Day (Gate)', 'गते')}</label>
                <select
                  value={clampedBsDay}
                  onChange={(e) => setBsDayInput(Number(e.target.value))}
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono-tabular"
                >
                  {Array.from({ length: maxBsDays }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d} ({toNepaliDigits(d)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {convertedAd && (
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#2385D1]/30 space-y-1.5">
                <div className="text-xs text-slate-500">{t('Converted English (Gregorian) Date', 'रूपान्तरित ई.सं. मिति')}</div>
                <div className="font-display font-bold text-2xl text-[#102A43]">
                  {convertedAd.formattedEn}
                </div>
                <div className="text-sm font-semibold text-[#2385D1]">
                  {convertedAd.weekdayEn} · {convertedAd.weekdayNe}
                </div>
                <div className="text-xs text-slate-500 font-mono-tabular">ISO A.D.: {convertedAd.isoAd}</div>
              </div>
            )}
          </div>

          {/* Age & PSC Eligibility Calculator */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-[#102A43]">
                  {t('Exact Age & Lok Sewa Date Calculator', 'सही उमेर तथा लोक सेवा योग्यता गणना')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('Check your exact age as of today along with corresponding B.S. birth date.', 'आजको मितिसम्मको सही उमेर र जन्म मितिको वि.सं. रूपान्तरण हेर्नुहोस्।')}
                </p>
              </div>
              <input
                type="date"
                value={dobAd}
                onChange={(e) => setDobAd(e.target.value)}
                className="bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
              />
            </div>

            {ageCalc && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200">
                  <div className="text-xs text-slate-500">{t('Exact Age Today', 'आजको सही उमेर')}</div>
                  <div className="font-display font-bold text-xl text-[#102A43] mt-1">
                    {ageCalc.years} {t('Years', 'वर्ष')} · {ageCalc.months} {t('Months', 'महिना')} · {ageCalc.days} {t('Days', 'दिन')}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200">
                  <div className="text-xs text-slate-500">{t('Birth Date in B.S.', 'जन्म मिति (वि.सं.)')}</div>
                  <div className="font-display font-bold text-lg text-[#159447] mt-1">
                    {ageCalc.dobBs ? `${ageCalc.dobBs.formattedNe} (${ageCalc.dobBs.weekdayNe})` : '—'}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200">
                  <div className="text-xs text-slate-500">{t('Birth Date ISO (B.S.)', 'वि.सं. मिति कोड')}</div>
                  <div className="font-mono-tabular font-bold text-lg text-[#102A43] mt-1">
                    {ageCalc.dobBs?.isoBs || '—'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PDF to JPG / PNG */}
      {activeTab === 'pdf_to_img' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-lg text-[#102A43]">
                {t('Convert PDF Pages to JPG or PNG Images', 'PDF फाइललाई JPG वा PNG फोटोमा बदल्नुहोस्')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('Extracts every PDF page in high clarity. Download single pages or all pages as a ZIP archive.', 'प्रत्येक PDF पृष्ठलाई उच्च गुणस्तरको फोटोमा बदलेर डाउनलोड गर्नुहोस्।')}
              </p>
            </div>
            {pdfPages.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAllPagesZip}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
              >
                <FileArchive className="w-4 h-4" aria-hidden="true" />
                <span>{t(`Download All (${pdfPages.length}) as ZIP`, `सबै (${pdfPages.length} पृष्ठ) ZIP डाउनलोड`)}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Select PDF File', 'PDF फाइल छान्नुहोस्')}
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => {
                  setPdfToImgFile(e.target.files?.[0] || null);
                  setPdfPages([]);
                  setPdfImgError(null);
                }}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Output Format', 'फर्म्याट')}
              </label>
              <select
                value={pdfImgFormat}
                onChange={(e) => setPdfImgFormat(e.target.value as 'image/jpeg' | 'image/png')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="image/jpeg">JPG (.jpg)</option>
                <option value="image/png">PNG (.png)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Quality / DPI Scale', 'गुणस्तर')}
              </label>
              <select
                value={pdfImgScale}
                onChange={(e) => setPdfImgScale(Number(e.target.value))}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value={1.5}>1.5x Standard</option>
                <option value={2}>2x Crisp (Recommended)</option>
                <option value={3}>3x High Print</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConvertPdfToImages}
            disabled={!pdfToImgFile || pdfImgLoading}
            className="px-5 py-2.5 bg-[#102A43] hover:bg-[#1B3B5A] disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
          >
            {pdfImgLoading
              ? t('Converting Pages...', 'पृष्ठ रूपान्तरण हुँदैछ...')
              : t('Convert PDF to Images', 'PDF लाई फोटोमा बदल्नुहोस्')}
          </button>

          {pdfImgError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{pdfImgError}</div>
          )}

          {pdfPages.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {pdfPages.map((p) => {
                const ext = pdfImgFormat === 'image/png' ? 'png' : 'jpg';
                const base = (pdfToImgFile?.name || 'document').replace(/\.pdf$/i, '');
                return (
                  <div key={p.pageNumber} className="border border-slate-200 rounded-xl p-3 bg-[#F5F8FC] space-y-2">
                    <img
                      src={p.dataUrl}
                      alt={`Page ${p.pageNumber}`}
                      className="w-full h-56 object-contain bg-white rounded border border-slate-200"
                    />
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#102A43]">
                        {t(`Page ${p.pageNumber}`, `पृष्ठ ${p.pageNumber}`)} · {p.sizeKb} KB
                      </span>
                      <a
                        href={p.dataUrl}
                        download={`${base}-page-${p.pageNumber}.${ext}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#102A43] text-white rounded font-semibold"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>.{ext.toUpperCase()}</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. JPG / PNG / WEBP to PDF */}
      {activeTab === 'img_to_pdf' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Convert JPG / PNG / WebP Images into a Single PDF', 'JPG / PNG / WebP फोटोहरूलाई PDF बनाउनुहोस्')}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t('Upload multiple citizenship/academic scans, reorder pages, and combine into a crisp PDF.', 'नागरिकता वा शैक्षिक प्रमाणपत्रका फोटोहरू छानेर क्रमबद्ध PDF बनाउनुहोस्।')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Add Images (Multiple)', 'फोटोहरू छान्नुहोस् (एक वा बढी)')}
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                multiple
                onChange={(e) => {
                  const chosen = Array.from(e.target.files || []);
                  if (chosen.length > 0) setImgToPdfFiles((prev) => [...prev, ...chosen]);
                }}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Page Sizing', 'पृष्ठ आकार')}
              </label>
              <select
                value={imgPdfSize}
                onChange={(e) => setImgPdfSize(e.target.value as 'a4' | 'fit')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="a4">{t('Standard A4 (Auto Portrait/Landscape)', 'मानक A4 साइज')}</option>
                <option value="fit">{t('Fit Exact Image Dimensions', 'फोटो साइज अनुसार')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Page Margin', 'पृष्ठ किनारा (Margin)')}
              </label>
              <select
                value={imgPdfMargin}
                onChange={(e) => setImgPdfMargin(Number(e.target.value))}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value={0}>0 pt (Full Bleed)</option>
                <option value={16}>16 pt (Narrow)</option>
                <option value={24}>24 pt (Standard)</option>
              </select>
            </div>
          </div>

          {imgToPdfFiles.length > 0 && (
            <div className="space-y-2 border border-slate-200 rounded-xl p-4 bg-[#F5F8FC]">
              <div className="text-xs font-semibold text-[#102A43]">
                {t(`Selected Images (${imgToPdfFiles.length})`, `छानिएका फोटोहरू (${imgToPdfFiles.length})`)}
              </div>
              <div className="divide-y divide-slate-200">
                {imgToPdfFiles.map((f, idx) => (
                  <div key={`${f.name}-${idx}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#102A43] truncate">
                      {idx + 1}. {f.name} ({Math.round(f.size / 1024)} KB)
                    </span>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveImgFile(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 bg-white border border-slate-200 rounded disabled:opacity-40"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImgFile(idx, 1)}
                        disabled={idx === imgToPdfFiles.length - 1}
                        className="p-1 bg-white border border-slate-200 rounded disabled:opacity-40"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setImgToPdfFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 bg-white border border-red-200 text-red-600 rounded"
                        aria-label="Remove image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {imgPdfError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{imgPdfError}</div>
          )}

          <button
            type="button"
            onClick={handleBuildPdfFromImages}
            disabled={imgToPdfFiles.length === 0 || imgPdfLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#159447] hover:bg-[#117A3B] disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>
              {imgPdfLoading
                ? t('Creating PDF...', 'PDF बन्दैछ...')
                : t('Create & Download PDF', 'PDF बनाउनुहोस् र डाउनलोड गर्नुहोस्')}
            </span>
          </button>
        </div>
      )}

      {/* 4. Image Format Converter & Size Compressor */}
      {activeTab === 'img_convert' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Image Format Converter (JPG ↔ PNG ↔ WebP) & Lok Sewa Size Optimizer', 'फोटो फर्म्याट कन्भर्टर र लोक सेवा साइज घटाउने उपकरण')}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t('Convert formats or resize passport photos & signatures to meet Nepal government portal KB limits.', 'नेपाल सरकार तथा लोक सेवा पोर्टलको KB सीमा अनुसार फोटो र हस्ताक्षर तयार गर्नुहोस्।')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Select Image File', 'फोटो फाइल छान्नुहोस्')}
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={(e) => {
                  setSrcImageFile(e.target.files?.[0] || null);
                  setConvertedImgResult(null);
                }}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Convert To Format', 'कुन फर्म्याटमा बदल्ने')}
              </label>
              <select
                value={targetImgFormat}
                onChange={(e) => setTargetImgFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="image/jpeg">JPG (.jpg)</option>
                <option value="image/png">PNG (.png)</option>
                <option value="image/webp">WebP (.webp)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t('Dimension Preset', 'आकार सेटिङ')}
              </label>
              <select
                value={imgPreset}
                onChange={(e) => setImgPreset(e.target.value as 'original' | 'psc_photo' | 'psc_sign' | 'max1200')}
                className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="original">{t('Keep Original Size', 'मूल साइज राख्नुहोस्')}</option>
                <option value="max1200">{t('Document Scan (Max Width 1200px)', 'कागजात स्क्यान (1200px)')}</option>
                <option value="psc_photo">{t('Lok Sewa Passport Photo (350×450px)', 'लोक सेवा फोटो (350×450px)')}</option>
                <option value="psc_sign">{t('Lok Sewa Signature (300×120px)', 'लोक सेवा हस्ताक्षर (300×120px)')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">
                {t(`Compression Quality (${imgQuality}%)`, `गुणस्तर (${imgQuality}%)`)}
              </label>
              <input
                type="range"
                min={20}
                max={100}
                value={imgQuality}
                onChange={(e) => setImgQuality(Number(e.target.value))}
                className="w-full accent-[#159447]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleConvertImageFormat}
            disabled={!srcImageFile}
            className="px-5 py-2.5 bg-[#102A43] hover:bg-[#1B3B5A] disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
          >
            {t('Convert & Optimize Image', 'फोटो कन्भर्ट र अप्टिमाइज गर्नुहोस्')}
          </button>

          {convertedImgResult && srcImageFile && (
            <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={convertedImgResult.dataUrl}
                  alt="Converted preview"
                  className="w-24 h-24 object-contain bg-white rounded border border-slate-200"
                />
                <div className="text-xs space-y-1">
                  <div className="font-bold text-sm text-[#102A43]">
                    {t('Ready for Download', 'डाउनलोडका लागि तयार')}
                  </div>
                  <div className="text-slate-600 font-mono-tabular">
                    {t('Original:', 'पहिलो:')} {Math.round(srcImageFile.size / 1024)} KB →{' '}
                    <span className="font-bold text-[#159447]">{convertedImgResult.sizeKb} KB</span>
                  </div>
                  <div className="text-slate-500 font-mono-tabular">
                    {convertedImgResult.width} × {convertedImgResult.height} px · .{convertedImgResult.ext.toUpperCase()}
                  </div>
                </div>
              </div>
              <a
                href={convertedImgResult.dataUrl}
                download={`${srcImageFile.name.replace(/\.[^.]+$/, '')}-converted.${convertedImgResult.ext}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#159447] text-white text-xs font-semibold rounded-lg"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{t('Download Image', 'फोटो डाउनलोड')}</span>
              </a>
            </div>
          )}
        </div>
      )}

      {/* 5. PDF Merge & Split */}
      {activeTab === 'pdf_merge_split' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Merge Multiple PDFs', 'धेरै PDF फाइलहरू जोड्नुहोस्')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('Combine Citizenship, Transcripts, and Certificates into one unified PDF.', 'नागरिकता, ट्रान्सक्रिप्ट र प्रमाणपत्रहरू एउटै PDF बनाउनुहोस्।')}
            </p>
            <input
              type="file"
              accept="application/pdf,.pdf"
              multiple
              onChange={(e) => {
                const chosen = Array.from(e.target.files || []);
                if (chosen.length > 0) setMergeFiles((prev) => [...prev, ...chosen]);
              }}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
            {mergeFiles.length > 0 && (
              <div className="space-y-1.5 border border-slate-200 rounded-lg p-3 bg-[#F5F8FC] text-xs">
                {mergeFiles.map((f, i) => (
                  <div key={`${f.name}-${i}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {i + 1}. {f.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMergeFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-600 hover:underline"
                    >
                      {t('Remove', 'हटाउनुहोस्')}
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={handleMergePdfs}
              disabled={mergeFiles.length < 2 || pdfToolBusy}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#102A43] disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('Merge & Download PDF', 'PDF जोडेर डाउनलोड गर्नुहोस्')}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Split / Extract PDF Pages', 'PDF पृष्ठ छुट्टयाउनुहोस्')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('Extract specific pages (e.g. 1-2, 4) from a multi-page PDF.', 'धेरै पृष्ठको PDF बाट आवश्यक पृष्ठ मात्र निकाल्नुहोस् (जस्तै: 1-2, 4)।')}
            </p>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => handleSelectSplitPdf(e.target.files?.[0] || null)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-xs"
            />
            {splitTotalPages > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#159447]">
                  {t(`Total Pages Detected: ${splitTotalPages}`, `जम्मा पृष्ठ संख्या: ${splitTotalPages}`)}
                </div>
                <input
                  type="text"
                  value={splitRange}
                  onChange={(e) => setSplitRange(e.target.value)}
                  placeholder="e.g. 1-3, 5"
                  className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            )}
            <button
              type="button"
              onClick={handleExtractPdfPages}
              disabled={!splitFile || splitTotalPages === 0 || pdfToolBusy}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#159447] disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
            >
              <Scissors className="w-4 h-4" aria-hidden="true" />
              <span>{t('Extract Pages to PDF', 'छानिएका पृष्ठ PDF बनाउनुहोस्')}</span>
            </button>
          </div>

          {pdfToolError && (
            <div className="lg:col-span-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {pdfToolError}
            </div>
          )}
        </div>
      )}

      {/* 6. Text / Application Draft to PDF */}
      {activeTab === 'text_to_pdf' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-[#102A43]">
              {t('Application Letter / Text to PDF Converter', 'निवेदन वा टेक्स्टलाई PDF बनाउनुहोस्')}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t('Supports both English and Nepali Unicode (Devanagari) applications cleanly exported to A4 PDF.', 'अंग्रेजी र नेपाली युनिकोड दुवै भाषाका निवेदन वा टिपोट सिधै A4 PDF मा डाउनलोड गर्नुहोस्।')}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">
              {t('Document Heading / Title', 'कागजात शीर्षक')}
            </label>
            <input
              type="text"
              value={textDocTitle}
              onChange={(e) => setTextDocTitle(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">
              {t('Document Body Content', 'कागजात सामग्री')}
            </label>
            <textarea
              rows={9}
              value={textDocBody}
              onChange={(e) => setTextDocBody(e.target.value)}
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleExportTextToPdf}
            disabled={textBusy || !textDocBody.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#102A43] hover:bg-[#1B3B5A] disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{textBusy ? t('Generating PDF...', 'PDF बन्दैछ...') : t('Export A4 PDF', 'A4 PDF डाउनलोड गर्नुहोस्')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
