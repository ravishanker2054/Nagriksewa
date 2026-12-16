import { Calendar } from 'lucide-react';
import {
  BS_MONTHS_EN,
  BS_MONTHS_NE,
  BS_MONTH_DAYS,
  toNepaliDigits,
} from '../lib/nepaliDate';
import { useLanguage } from '../context/LanguageContext';

interface BsDatePickerProps {
  value: string; // YYYY-MM-DD in BS
  onChange: (bsDate: string) => void;
  required?: boolean;
  labelEn?: string;
  labelNe?: string;
  minYear?: number;
  maxYear?: number;
}

function getDaysInBsMonth(year: number, month: number): number {
  const yearMonths = BS_MONTH_DAYS[year];
  if (yearMonths && month >= 1 && month <= 12) {
    return yearMonths[month - 1];
  }
  // Safe fallback for BS years prior to 2000 (1980–1999)
  if (month >= 1 && month <= 5) return 31;
  if (month === 6 || month === 7 || month === 8) return 30;
  return 30;
}

export function BsDatePicker({
  value,
  onChange,
  required = false,
  labelEn = 'Date of Birth (B.S. Only)',
  labelNe = 'जन्म मिति (वि.सं. / BS मात्र)',
  minYear = 1985,
  maxYear = 2082,
}: BsDatePickerProps) {
  const { t } = useLanguage();

  const parts = String(value || '')
    .replace(/\s*BS$/i, '')
    .trim()
    .split('-');
  const parsedYear = parts[0] && /^\d{4}$/.test(parts[0]) ? Number(parts[0]) : 0;
  const parsedMonth = parts[1] && /^\d{1,2}$/.test(parts[1]) ? Number(parts[1]) : 0;
  const parsedDay = parts[2] && /^\d{1,2}$/.test(parts[2]) ? Number(parts[2]) : 0;

  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y--) {
    years.push(y);
  }

  const maxDay =
    parsedYear > 0 && parsedMonth >= 1 && parsedMonth <= 12
      ? getDaysInBsMonth(parsedYear, parsedMonth)
      : 32;

  const days: number[] = [];
  for (let d = 1; d <= maxDay; d++) {
    days.push(d);
  }

  const updatePart = (nextYear: number, nextMonth: number, nextDay: number) => {
    const y = nextYear || 2055;
    const m = nextMonth || 1;
    const clampedMax = getDaysInBsMonth(y, m);
    const d = Math.min(nextDay || 1, clampedMax);
    onChange(
      `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    );
  };

  const formattedPreview =
    parsedYear > 0 && parsedMonth >= 1 && parsedMonth <= 12 && parsedDay >= 1
      ? t(
          `${BS_MONTHS_EN[parsedMonth - 1]} ${parsedDay}, ${parsedYear} B.S.`,
          `${toNepaliDigits(parsedYear)} ${BS_MONTHS_NE[parsedMonth - 1]} ${toNepaliDigits(parsedDay)} वि.सं.`
        )
      : '';

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-sm font-extrabold text-[#102A43]">
        <Calendar className="w-4 h-4 text-[#DC143C] shrink-0" aria-hidden="true" />
        <span>{t(labelEn, labelNe)}</span>
        {required && <span className="text-[#DC143C]">*</span>}
      </label>

      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold text-[#475569] mb-1">
            {t('Year (B.S.)', 'वर्ष (वि.सं.)')}
          </label>
          <select
            aria-label={t('Birth Year BS', 'जन्म वर्ष वि.सं.')}
            required={required}
            value={parsedYear || ''}
            onChange={(e) => {
              const nextY = Number(e.target.value);
              if (!nextY) {
                onChange('');
                return;
              }
              updatePart(nextY, parsedMonth || 1, parsedDay || 1);
            }}
            className="w-full bg-white border-2 border-[#CBD5E1] focus:border-[#1877F2] rounded-xl px-3 py-2.5 text-sm font-bold text-[#102A43] font-mono-tabular focus:outline-none"
          >
            <option value="">{t('Year', 'वर्ष')}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y} ({toNepaliDigits(y)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#475569] mb-1">
            {t('Month (B.S.)', 'महिना (वि.सं.)')}
          </label>
          <select
            aria-label={t('Birth Month BS', 'जन्म महिना वि.सं.')}
            required={required}
            value={parsedMonth || ''}
            onChange={(e) => {
              const nextM = Number(e.target.value);
              if (!nextM) return;
              updatePart(parsedYear || 2055, nextM, parsedDay || 1);
            }}
            className="w-full bg-white border-2 border-[#CBD5E1] focus:border-[#1877F2] rounded-xl px-3 py-2.5 text-sm font-bold text-[#102A43] focus:outline-none"
          >
            <option value="">{t('Month', 'महिना')}</option>
            {BS_MONTHS_EN.map((mName, idx) => (
              <option key={mName} value={idx + 1}>
                {String(idx + 1).padStart(2, '0')} · {t(mName, BS_MONTHS_NE[idx])}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-[#475569] mb-1">
            {t('Day (B.S.)', 'गते (वि.सं.)')}
          </label>
          <select
            aria-label={t('Birth Day BS', 'जन्म गते वि.सं.')}
            required={required}
            value={parsedDay || ''}
            onChange={(e) => {
              const nextD = Number(e.target.value);
              if (!nextD) return;
              updatePart(parsedYear || 2055, parsedMonth || 1, nextD);
            }}
            className="w-full bg-white border-2 border-[#CBD5E1] focus:border-[#1877F2] rounded-xl px-3 py-2.5 text-sm font-bold text-[#102A43] font-mono-tabular focus:outline-none"
          >
            <option value="">{t('Day', 'गते')}</option>
            {days.map((d) => (
              <option key={d} value={d}>
                {String(d).padStart(2, '0')} ({toNepaliDigits(d)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {formattedPreview && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#065F46] font-mono-tabular">
          <span>✓ {formattedPreview}</span>
          <span>({value} BS)</span>
        </div>
      )}
    </div>
  );
}
