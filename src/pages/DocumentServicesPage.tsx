import { Link } from 'react-router-dom';
import { FileEdit } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { SeoHead } from '../components/SeoHead';

const DOC_SERVICES = [
  {
    code: 'unicode-typing',
    en: 'Nepali Unicode Typing (Per Page)',
    ne: 'नेपाली युनिकोड टाइपिङ (प्रति पृष्ठ)',
    fee: 50,
    turnaroundEn: '1–3 hours',
    turnaroundNe: '१–३ घण्टा',
  },
  {
    code: 'english-typing',
    en: 'English Formal Typing & Formatting',
    ne: 'अंग्रेजी औपचारिक टाइपिङ र फर्म्याटिङ',
    fee: 40,
    turnaroundEn: '1–3 hours',
    turnaroundNe: '१–३ घण्टा',
  },
  {
    code: 'application-letter',
    en: 'Formal Application / Ward Petition Letter',
    ne: 'औपचारिक निवेदन / वडा सिफारिस निवेदन लेखन',
    fee: 100,
    turnaroundEn: '2 hours',
    turnaroundNe: '२ घण्टा',
  },
  {
    code: 'cv-resume',
    en: 'Professional CV / Resume & Cover Letter',
    ne: 'व्यावसायिक सीभी / बायोडाटा र कभर लेटर',
    fee: 250,
    turnaroundEn: 'Same day',
    turnaroundNe: 'सोही दिन',
  },
  {
    code: 'pdf-tools',
    en: 'PDF Editing, Merging, Compression & Scan Cleanup',
    ne: 'पीडीएफ सम्पादन, मर्ज, कम्प्रेसन र स्क्यान सफाइ',
    fee: 80,
    turnaroundEn: '1 hour',
    turnaroundNe: '१ घण्टा',
  },
  {
    code: 'translation',
    en: 'Nepali ↔ English Document Translation (Draft)',
    ne: 'नेपाली ↔ अंग्रेजी कागजात अनुवाद (मस्यौदा)',
    fee: 350,
    turnaroundEn: '24 hours',
    turnaroundNe: '२४ घण्टा',
  },
  {
    code: 'project-proposal',
    en: 'Business Proposal / Project Report / Tender Formatting',
    ne: 'व्यावसायिक प्रस्ताव / परियोजना प्रतिवेदन / बोलपत्र तयारी',
    fee: 1500,
    turnaroundEn: '2–3 days',
    turnaroundNe: '२–३ दिन',
  },
  {
    code: 'online-form-help',
    en: 'Online Form Preparation Guidance (Passport, PAN, PSC, NOC)',
    ne: 'अनलाइन फारम तयारी सहायता (राहदानी, प्यान, लोक सेवा, एनओसी)',
    fee: 250,
    turnaroundEn: '2–4 hours',
    turnaroundNe: '२–४ घण्टा',
  },
];

export function DocumentServicesPage() {
  const { t } = useLanguage();

  return (
    <div className="bg-[#EEF2F7] min-h-screen">
      <SeoHead
        title={t('Document & Online Assistance Centre', 'कागजात तयारी तथा अनलाइन सहायता केन्द्र')}
        description="Transparent service charges for Nepali Unicode typing, CVs, formal applications, PDF compression, translation, business proposals, and online form guidance."
      />

      <section className="bg-gradient-to-br from-[#0B2D6B] via-[#102A43] to-[#159447] text-white border-b-4 border-[#FACC15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs text-[#FACC15] font-extrabold uppercase tracking-wider mb-2">
              <FileEdit className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
              <span>{t('Private NagrikSewa Document Desk', 'नागरिक सेवा निजी कागजात सहायता डेस्क')}</span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
              {t('Document & Online Assistance Centre', 'कागजात तथा अनलाइन सहायता केन्द्र')}
            </h1>
            <p className="text-sm sm:text-base text-white/90 mt-2 max-w-2xl">
              {t(
                'Transparent private service charges for typing, formatting, PDF preparation, translation, and guided form preparation. Official government revenue fees remain completely separate.',
                'टाइपिङ, फर्म्याटिङ, पीडीएफ तयारी, अनुवाद र अनलाइन फारम सहायताका लागि पारदर्शी सेवा शुल्क सूची। सरकारी राजस्व शुल्क छुट्टै रहन्छ।'
              )}
            </p>
          </div>

          <Link
            to="/request-service"
            className="inline-flex items-center px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-extrabold shadow-md whitespace-nowrap shrink-0 transition-colors"
          >
            {t('Submit Document Request →', 'कागजात अनुरोध पठाउनुहोस् →')}
          </Link>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B2D6B] text-white border-b-4 border-[#FACC15] text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-5 font-extrabold">{t('Service', 'सेवा विवरण')}</th>
                  <th className="py-3.5 px-5 font-extrabold">{t('Turnaround', 'तयारी समय')}</th>
                  <th className="py-3.5 px-5 font-extrabold text-right">{t('Service Charge (NPR)', 'सेवा शुल्क (रु.)')}</th>
                  <th className="py-3.5 px-5 font-extrabold text-right">{t('Action', 'कार्य')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {DOC_SERVICES.map((item) => (
                  <tr key={item.code} className="hover:bg-[#F5F8FC] transition-colors">
                    <td className="py-3.5 px-5 font-bold text-[#0B2D6B]">
                      {t(item.en, item.ne)}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 font-medium">
                      {t(item.turnaroundEn, item.turnaroundNe)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-tabular font-black text-[#159447]">
                      NPR {item.fee}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        to={`/request-service?docType=${item.code}`}
                        className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#0B2D6B] hover:bg-[#134E9B] text-white text-xs font-extrabold whitespace-nowrap transition-colors"
                      >
                        {t('Order Assistance →', 'अनुरोध गर्नुहोस् →')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
