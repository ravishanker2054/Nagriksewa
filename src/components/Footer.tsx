import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { SocialAppLinks } from './SocialAppLinks';
import { useLanguage } from '../context/LanguageContext';
import { useData } from '../context/DataContext';

export function Footer() {
  const { t } = useLanguage();
  const { siteSettings } = useData();

  return (
    <footer
      className="mt-16 border-t border-slate-800"
      style={{ backgroundColor: siteSettings.footerBgColor, color: siteSettings.footerTextColor }}
    >
      {/* Visible Private-Platform Disclaimer */}
      <div
        className="border-b border-white/10"
        style={{ backgroundColor: siteSettings.footerBottomBgColor }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 text-xs sm:text-sm opacity-90 leading-relaxed">
          <strong className="font-semibold">
            {t('Independent Platform Notice: ', 'स्वतन्त्र प्लेटफर्म सूचना: ')}
          </strong>
          {t(siteSettings.disclaimerBannerEn, siteSettings.disclaimerBannerNe)}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <Logo
              className="w-9 h-9"
              bgColor={siteSettings.logoBgColor}
              accentColor={siteSettings.logoAccentColor}
              highlightColor={siteSettings.logoHighlightColor}
            />
            <div>
              <div className="font-display font-bold text-lg">
                {t(siteSettings.brandNameEn, siteSettings.brandNameNe)}
              </div>
              <div className="text-xs opacity-75">{siteSettings.domainName}</div>
            </div>
          </div>
          <p className="text-sm opacity-85 leading-relaxed mb-4">
            {t(siteSettings.taglineEn, siteSettings.taglineNe)}{' '}
            {t(siteSettings.footerDescriptionEn, siteSettings.footerDescriptionNe)}
          </p>
          <div className="text-xs opacity-75 space-y-1">
            <div>{t(siteSettings.officeAddressEn, siteSettings.officeAddressNe)}</div>
            <div>{siteSettings.email}</div>
            <div className="tabular-nums">{siteSettings.phone}</div>
          </div>
          <div className="pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider opacity-75 mb-2">
              {t('Follow & Download App', 'आधिकारिक च्यानल र एप')}
            </div>
            <SocialAppLinks variant="footer" />
          </div>
        </div>

        <div>
          <h3 className="font-display font-semibold text-sm mb-3">
            {t('Service Directories', 'सेवा निर्देशिकाहरू')}
          </h3>
          <ul className="space-y-2 text-sm opacity-80">
            <li><Link to="/government-services" className="hover:opacity-100">{t('Government Services', 'सरकारी सेवाहरू')}</Link></li>
            <li><Link to="/shop" className="hover:opacity-100">{t('Shop Now Marketplace', 'ई-कमर्स पसल (Shop Now)')}</Link></li>
            <li><Link to="/business-near-me" className="hover:opacity-100">{t('Business Near Me Directory', 'नजिकैको व्यवसाय निर्देशिका')}</Link></li>
            <li><Link to="/courses" className="hover:opacity-100">{t('Education Course Academy', 'शिक्षा कोर्स एकेडेमी')}</Link></li>
            <li><Link to="/wecare4love" className="hover:opacity-100">{t('Wecare4love Healthcare', 'Wecare4love स्वास्थ्य सेवा')}</Link></li>
            <li><Link to="/vacancies" className="hover:opacity-100">{t('Job Vacancy Marketplace', 'रोजगारी विज्ञापन पोर्टल')}</Link></li>
            <li><Link to="/office-directory" className="hover:opacity-100">{t('Office Directory', 'कार्यालय निर्देशिका')}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-sm mb-3">
            {t('Citizen Tools & Portals', 'नागरिक उपकरणहरू')}
          </h3>
          <ul className="space-y-2 text-sm opacity-80">
            <li><Link to="/partners" className="hover:opacity-100">{t('Our Partner & Q&A', 'हाम्रो साझेदार र प्रश्नोत्तर')}</Link></li>
            <li><Link to="/provinces" className="hover:opacity-100">{t('7 Provinces & 77 Districts', '७ प्रदेश र ७७ जिल्ला')}</Link></li>
            <li><Link to="/request-service" className="hover:opacity-100">{t('Request Assistance', 'सेवा सहायता अनुरोध')}</Link></li>
            <li><Link to="/track-request" className="hover:opacity-100">{t('Track Reference No.', 'सन्दर्भ नम्बर ट्र्याक')}</Link></li>
            <li><Link to="/reports" className="hover:opacity-100">{t('Public Reporting Portal', 'सार्वजनिक रिपोर्टिङ')}</Link></li>
            <li><Link to="/news" className="hover:opacity-100">{t('News & Notices', 'समाचार तथा सूचना')}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display font-semibold text-sm mb-3">
            {t('Compliance & Policies', 'गोपनीयता र नीतिहरू')}
          </h3>
          <ul className="space-y-2 text-sm opacity-80">
            <li><Link to="/about" className="hover:opacity-100">{t('About NagrikSewa', 'नागरिक सेवाको बारेमा')}</Link></li>
            <li><Link to="/privacy-policy" className="hover:opacity-100">{t('Privacy Policy', 'गोपनीयता नीति')}</Link></li>
            <li><Link to="/terms" className="hover:opacity-100">{t('Terms & Conditions', 'नियम तथा सर्तहरू')}</Link></li>
            <li><Link to="/disclaimer" className="hover:opacity-100">{t('Non-Government Disclaimer', 'गैर-सरकारी अस्वीकरण')}</Link></li>
            <li><Link to="/refund-policy" className="hover:opacity-100">{t('Refund Policy', 'रकम फिर्ता नीति')}</Link></li>
            <li><Link to="/security" className="hover:opacity-100">{t('Security & Data Protection', 'सुरक्षा तथा डेटा संरक्षण')}</Link></li>
          </ul>
        </div>
      </div>

      <div
        className="border-t border-white/10"
        style={{ backgroundColor: siteSettings.footerBottomBgColor }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs opacity-75">
          <span>
            © {new Date().getFullYear()} {siteSettings.domainName} — {t('All rights reserved.', 'सर्वाधिकार सुरक्षित।')}
          </span>
          <span>
            {t(
              'Independent citizen assistance platform · Not affiliated with the Government of Nepal.',
              'स्वतन्त्र नागरिक सहायता प्लेटफर्म · नेपाल सरकारसँग आबद्ध नभएको।'
            )}
          </span>
        </div>
      </div>
    </footer>
  );
}
