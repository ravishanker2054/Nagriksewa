import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bus,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  GraduationCap,
  Landmark,
  Megaphone,
  Plane,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData, type BookingOfferingItem } from '../context/DataContext';
import { useLanguage } from '../context/LanguageContext';
import {
  BOOKING_DIVISIONS,
  ESEWA_GOV_BILLERS,
  INTERNATIONAL_DESTINATIONS,
  NEPAL_AIRPORTS,
  STUDY_COUNTRIES,
  VEHICLE_CATEGORIES,
  getDivisionMeta,
  type BookingDivision,
} from '../lib/bookingCatalog';
import { getSafeUrl } from '../lib/media';
import { RichMediaViewer } from '../components/RichMediaViewer';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

const DIVISION_ICONS: Record<BookingDivision, React.ComponentType<{ className?: string }>> = {
  flight: Plane,
  transport_ev: Bus,
  marketing: Megaphone,
  education: GraduationCap,
  gov_billing: Landmark,
};

interface SubmittedBookingReceipt {
  referenceNo: string;
  serviceTitle: string;
  division: string;
  amountNpr: number;
  paymentProvider: string;
  paymentStatus: string;
  esewaRef: string;
}

export function ServiceBookingsPortalPage({
  initialDivision,
}: {
  initialDivision?: BookingDivision;
}) {
  const { t } = useLanguage();
  const { profile, authFetch } = useAuth();
  const { bookingOfferings } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlDivision = searchParams.get('division') as BookingDivision | null;
  const urlOffering = searchParams.get('offering') || '';

  const [division, setDivision] = useState<BookingDivision>(
    initialDivision ||
      (urlDivision && BOOKING_DIVISIONS.some((d) => d.key === urlDivision)
        ? urlDivision
        : 'flight')
  );

  useEffect(() => {
    if (initialDivision) {
      setDivision(initialDivision);
    } else if (urlDivision && BOOKING_DIVISIONS.some((d) => d.key === urlDivision)) {
      setDivision(urlDivision);
    }
  }, [initialDivision, urlDivision]);

  const activeMeta = useMemo(() => getDivisionMeta(division), [division]);
  const divisionOfferings = useMemo(
    () => bookingOfferings.filter((o) => o.division === division && o.isActive),
    [bookingOfferings, division]
  );

  const [selectedOffering, setSelectedOffering] = useState<BookingOfferingItem | null>(null);
  const [previewVideoSlug, setPreviewVideoSlug] = useState<string | null>(null);

  useEffect(() => {
    if (urlOffering) {
      const matched = bookingOfferings.find((o) => o.slug === urlOffering);
      if (matched) {
        setDivision(matched.division as BookingDivision);
        setSelectedOffering(matched);
        return;
      }
    }
    setSelectedOffering(divisionOfferings[0] || null);
  }, [urlOffering, bookingOfferings, divisionOfferings]);

  // Shared applicant contact & payment
  const [applicantName, setApplicantName] = useState(profile?.fullName || '');
  const [applicantPhone, setApplicantPhone] = useState(profile?.phone || '');
  const [applicantEmail, setApplicantEmail] = useState(profile?.email || '');
  const [paymentProvider, setPaymentProvider] = useState<'esewa' | 'khalti' | 'fonepay' | 'bank_transfer' | 'pay_later'>('esewa');

  useEffect(() => {
    if (profile) {
      setApplicantName((prev) => prev || profile.fullName || '');
      setApplicantPhone((prev) => prev || profile.phone || '');
      setApplicantEmail((prev) => prev || profile.email || '');
    }
  }, [profile]);

  // 1. Flight State
  const [flightScope, setFlightScope] = useState<'domestic' | 'international'>('domestic');
  const [tripType, setTripType] = useState<'one_way' | 'round_trip'>('one_way');
  const [flightFrom, setFlightFrom] = useState('Kathmandu (KTM - Tribhuvan Intl)');
  const [flightTo, setFlightTo] = useState('Pokhara (PKR - Pokhara Intl)');
  const [flightCustomTo, setFlightCustomTo] = useState('');
  const [flightDepartDate, setFlightDepartDate] = useState('');
  const [flightReturnDate, setFlightReturnDate] = useState('');
  const [flightClass, setFlightClass] = useState('Economy');
  const [flightAdults, setFlightAdults] = useState('1');
  const [flightChildren, setFlightChildren] = useState('0');
  const [flightIdNo, setFlightIdNo] = useState('');
  const [flightNotes, setFlightNotes] = useState('');

  // 2. Bus / EV Gadi & Whole Vehicle Reservation State
  const [transportMode, setTransportMode] = useState<'seat_ticket' | 'whole_vehicle'>('seat_ticket');
  const [vehicleId, setVehicleId] = useState(VEHICLE_CATEGORIES[0].id);
  const [pickupLocation, setPickupLocation] = useState('Kathmandu (Kalanki / Gongabu)');
  const [dropLocation, setDropLocation] = useState('Pokhara (Lakeside / Prithvi Chowk)');
  const [travelDate, setTravelDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [pickupTime, setPickupTime] = useState('07:00 AM');
  const [seatOrPassengerCount, setSeatOrPassengerCount] = useState('1');
  const [transportNotes, setTransportNotes] = useState('');

  // 3. Digital Marketing State
  const [brandName, setBrandName] = useState('');
  const [marketingPlatforms, setMarketingPlatforms] = useState<string[]>([
    'Facebook & Instagram Ads',
    'TikTok Video Boost',
  ]);
  const [campaignDuration, setCampaignDuration] = useState('30 Days Monthly');
  const [marketingBudgetNpr, setMarketingBudgetNpr] = useState('5000');
  const [targetRegion, setTargetRegion] = useState('All Nepal / Kathmandu Valley');
  const [marketingGoal, setMarketingGoal] = useState('');

  // 4. Education Consultant State
  const [studyCountry, setStudyCountry] = useState('Australia');
  const [customCountry, setCustomCountry] = useState('');
  const [studyLevel, setStudyLevel] = useState("Bachelor's Degree");
  const [studyIntake, setStudyIntake] = useState('Next Available Intake');
  const [lastQualification, setLastQualification] = useState('');
  const [testStatus, setTestStatus] = useState('IELTS / PTE Preparing');
  const [consultMode, setConsultMode] = useState<'Online Video Call' | 'Office Visit (Kathmandu)'>('Online Video Call');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('11:00 AM');
  const [studyNotes, setStudyNotes] = useState('');

  // 5. All Gov Billing (eSewa) State
  const [govBillerCode, setGovBillerCode] = useState(ESEWA_GOV_BILLERS[0].code);
  const [govVoucherNo, setGovVoucherNo] = useState('');
  const [govOfficeBranch, setGovOfficeBranch] = useState('Kathmandu');
  const [govBillAmount, setGovBillAmount] = useState(String(ESEWA_GOV_BILLERS[0].defaultFee));
  const [govRemarks, setGovRemarks] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedBookingReceipt | null>(null);

  const selectedVehicle = useMemo(
    () => VEHICLE_CATEGORIES.find((v) => v.id === vehicleId) || VEHICLE_CATEGORIES[0],
    [vehicleId]
  );

  const selectedGovBiller = useMemo(
    () => ESEWA_GOV_BILLERS.find((b) => b.code === govBillerCode) || ESEWA_GOV_BILLERS[0],
    [govBillerCode]
  );

  // When switching biller, sync suggested bill amount
  const handleSelectGovBiller = (code: string) => {
    setGovBillerCode(code);
    const found = ESEWA_GOV_BILLERS.find((b) => b.code === code);
    if (found) setGovBillAmount(String(found.defaultFee));
  };

  // Compute transparent payable NPR estimate
  const computedAmountNpr = useMemo(() => {
    if (division === 'flight') {
      const base = selectedOffering?.baseFeeNpr || (flightScope === 'domestic' ? 3800 : 500);
      const pax = Math.max(1, Number(flightAdults || 1) + Number(flightChildren || 0));
      return flightScope === 'domestic' ? base * pax * (tripType === 'round_trip' ? 2 : 1) : base * pax;
    }
    if (division === 'transport_ev') {
      if (transportMode === 'whole_vehicle') {
        return selectedVehicle.rateCharter;
      }
      const seats = Math.max(1, Number(seatOrPassengerCount || 1));
      return selectedVehicle.rateSeat * seats;
    }
    if (division === 'marketing') {
      return Math.max(500, Math.round(Number(marketingBudgetNpr || selectedOffering?.baseFeeNpr || 3500)));
    }
    if (division === 'education') {
      return selectedOffering?.baseFeeNpr ?? 500;
    }
    if (division === 'gov_billing') {
      const billAmt = Math.max(0, Math.round(Number(govBillAmount || 0)));
      const fee = selectedOffering?.baseFeeNpr ?? 25;
      return billAmt + fee;
    }
    return 0;
  }, [
    division,
    selectedOffering,
    flightScope,
    flightAdults,
    flightChildren,
    tripType,
    transportMode,
    selectedVehicle,
    seatOrPassengerCount,
    marketingBudgetNpr,
    govBillAmount,
  ]);

  const toggleMarketingPlatform = (platform: string) => {
    setMarketingPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  const handleDivisionChange = (nextDiv: BookingDivision) => {
    setDivision(nextDiv);
    setReceipt(null);
    setErrorMsg(null);
    setSearchParams({ division: nextDiv });
    if (nextDiv === 'gov_billing') {
      setPaymentProvider('esewa');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!applicantName.trim() || !applicantPhone.trim() || !applicantEmail.trim()) {
      setErrorMsg(t('Please enter your Full Name, Mobile Number, and Email Address.', 'कृपया पूरा नाम, मोबाइल नम्बर र इमेल प्रविष्ट गर्नुहोस्।'));
      return;
    }

    let serviceTitle = '';
    let formPayload: Record<string, unknown> = {};

    if (division === 'flight') {
      const destination = flightCustomTo.trim() || flightTo;
      if (!flightDepartDate) {
        setErrorMsg(t('Please choose your departure date.', 'कृपया उडान मिति छान्नुहोस्।'));
        return;
      }
      serviceTitle = `${flightScope === 'domestic' ? 'Domestic Flight' : 'International Flight'}: ${flightFrom.split('(')[0].trim()} → ${destination.split('(')[0].trim()}`;
      formPayload = {
        flightScope,
        tripType,
        from: flightFrom,
        to: destination,
        departureDate: flightDepartDate,
        returnDate: tripType === 'round_trip' ? flightReturnDate : '',
        cabinClass: flightClass,
        adults: flightAdults,
        children: flightChildren,
        idOrPassport: flightIdNo,
        notes: flightNotes,
      };
    } else if (division === 'transport_ev') {
      if (!travelDate || !pickupLocation.trim() || !dropLocation.trim()) {
        setErrorMsg(t('Please enter pickup location, destination, and journey date.', 'कृपया पिकअप स्थान, गन्तव्य र मिति भर्नुहोस्।'));
        return;
      }
      serviceTitle =
        transportMode === 'whole_vehicle'
          ? `Whole Gadi Reserve (${selectedVehicle.labelEn.split('(')[0].trim()}): ${pickupLocation} → ${dropLocation}`
          : `Seat Ticket (${selectedVehicle.labelEn.split('(')[0].trim()}): ${pickupLocation} → ${dropLocation}`;
      formPayload = {
        bookingMode: transportMode === 'whole_vehicle' ? 'Whole Vehicle Charter' : 'Seat Ticket Booking',
        vehicle: selectedVehicle.labelEn,
        pickupLocation,
        dropLocation,
        travelDate,
        returnDate,
        pickupTime,
        passengersOrSeats: seatOrPassengerCount,
        notes: transportNotes,
      };
    } else if (division === 'marketing') {
      if (!brandName.trim()) {
        setErrorMsg(t('Please enter your Business or Brand Name.', 'कृपया व्यवसाय वा ब्रान्डको नाम लेख्नुहोस्।'));
        return;
      }
      serviceTitle = `Digital Marketing Booking: ${brandName} (${campaignDuration})`;
      formPayload = {
        brandName,
        platforms: marketingPlatforms.join(', '),
        duration: campaignDuration,
        budgetNpr: marketingBudgetNpr,
        targetRegion,
        campaignGoals: marketingGoal,
      };
    } else if (division === 'education') {
      const targetCountry =
        studyCountry === 'Any Other Country (Specify Below)'
          ? customCountry.trim() || 'Any Country'
          : studyCountry;
      serviceTitle = `Education Consultant (${targetCountry} · ${studyLevel})`;
      formPayload = {
        targetCountry,
        studyLevel,
        intake: studyIntake,
        lastQualification,
        languageTest: testStatus,
        consultationMode: consultMode,
        preferredDate,
        preferredTime,
        notes: studyNotes,
      };
    } else if (division === 'gov_billing') {
      if (!govVoucherNo.trim()) {
        setErrorMsg(t('Please enter the Voucher / Chit / Account / Token number.', 'कृपया भौचर / चिट / ग्राहक नम्बर प्रविष्ट गर्नुहोस्।'));
        return;
      }
      serviceTitle = `eSewa Gov Billing: ${selectedGovBiller.nameEn} (${govVoucherNo})`;
      formPayload = {
        billerCategory: selectedGovBiller.esewaCategory,
        billerName: selectedGovBiller.nameEn,
        voucherOrAccountId: govVoucherNo,
        officeOrBranch: govOfficeBranch,
        officialBillAmountNpr: Number(govBillAmount || 0),
        serviceChargeNpr: selectedOffering?.baseFeeNpr ?? 25,
        remarks: govRemarks,
      };
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          division,
          offeringSlug: selectedOffering?.slug || '',
          serviceTitle,
          applicantName: applicantName.trim(),
          applicantPhone: applicantPhone.trim(),
          applicantEmail: applicantEmail.trim(),
          amountNpr: computedAmountNpr,
          paymentProvider,
          formPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking submission failed.');
      setReceipt({
        referenceNo: data.referenceNo,
        serviceTitle: data.booking.serviceTitle,
        division: data.booking.division,
        amountNpr: data.booking.amountNpr,
        paymentProvider: data.booking.paymentProvider,
        paymentStatus: data.booking.paymentStatus,
        esewaRef: data.booking.esewaRef || '',
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F8FC] min-h-screen pb-14">
      <SeoHead
        title={`${t(activeMeta.titleEn, activeMeta.titleNe)} — NagrikSewa`}
        description={activeMeta.subtitleEn}
      />

      {/* Colorful Header Banner */}
      <section
        className="border-b border-slate-200 text-white"
        style={{
          background: `linear-gradient(125deg, #102A43 0%, ${activeMeta.accentHex} 100%)`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-white/80">
            {t('NagrikSewa Bookings, Consulting & eSewa Gov Billing Hub', 'नागरिक सेवा बुकिङ, परामर्श र इसेवा सरकारी बिलिङ केन्द्र')}
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-4xl mt-1.5 text-balance">
            {t(activeMeta.titleEn, activeMeta.titleNe)}
          </h1>
          <p className="text-sm sm:text-base text-white/90 mt-2 max-w-3xl">
            {t(activeMeta.subtitleEn, activeMeta.subtitleNe)}
          </p>

          {/* Horizontal Division Selector Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {BOOKING_DIVISIONS.map((divItem) => {
              const Icon = DIVISION_ICONS[divItem.key];
              const isSelected = division === divItem.key;
              return (
                <button
                  key={divItem.key}
                  type="button"
                  onClick={() => handleDivisionChange(divItem.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-white text-[#102A43] shadow-sm'
                      : 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t(divItem.shortEn, divItem.shortNe)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Service Media Cards & Video Guides */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#102A43]">
                {t('Featured Packages & Media Preview', 'उपलब्ध प्याकेज र भिडियो विवरण')}
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500">
                {divisionOfferings.length} {t('options', 'विकल्प')}
              </span>
            </div>

            {divisionOfferings.length === 0 ? (
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <SafeImage
                  src={activeMeta.defaultImage}
                  alt={activeMeta.titleEn}
                  className="w-full h-48 object-cover"
                />
                <div className="p-4 text-xs text-slate-600">
                  {t(activeMeta.subtitleEn, activeMeta.subtitleNe)}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {divisionOfferings.map((off) => {
                  const isCurrent = selectedOffering?.id === off.id;
                  const highlights: string[] = (() => {
                    try {
                      const arr = JSON.parse(off.highlightsJson || '[]');
                      return Array.isArray(arr) ? arr : [];
                    } catch {
                      return [];
                    }
                  })();
                  const safeImg = getSafeUrl(off.imageUrl) || activeMeta.defaultImage;
                  const safeVid = getSafeUrl(off.videoUrl);
                  const showingVid = previewVideoSlug === off.slug;

                  return (
                    <div
                      key={off.id}
                      className={`rounded-xl border transition-colors overflow-hidden ${
                        isCurrent
                          ? 'border-[#102A43] bg-[#F5F8FC]'
                          : 'border-slate-200 bg-white hover:border-[#2385D1]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-3.5 p-3.5">
                        <div className="w-full sm:w-28 h-28 sm:h-24 rounded-lg overflow-hidden shrink-0 bg-slate-100 border border-slate-200">
                          <SafeImage
                            src={safeImg}
                            alt={t(off.titleEn, off.titleNe)}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-mono-tabular font-bold text-[#159447]">
                              {t(off.priceLabelEn || `NPR ${off.baseFeeNpr}`, off.priceLabelNe || `रु. ${off.baseFeeNpr}`)}
                            </span>
                            {off.esewaCode && (
                              <span className="text-[11px] font-mono-tabular text-emerald-700">
                                eSewa · {off.esewaCode}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display font-bold text-sm text-[#102A43] mt-0.5 leading-snug">
                            {t(off.titleEn, off.titleNe)}
                          </h3>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {t(off.summaryEn, off.summaryNe)}
                          </p>
                          {highlights.length > 0 && (
                            <div className="text-[11px] text-slate-500 mt-1.5 truncate">
                              {highlights.join(' · ')}
                            </div>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOffering(off);
                                if (off.slug === 'international-flight-ticketing') setFlightScope('international');
                                if (off.slug === 'domestic-nepal-flights') setFlightScope('domestic');
                                if (off.slug === 'whole-gadi-vehicle-reservation') setTransportMode('whole_vehicle');
                                if (off.slug === 'bus-ev-gadi-seat-ticket') setTransportMode('seat_ticket');
                              }}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                isCurrent
                                  ? 'bg-[#102A43] text-white'
                                  : 'bg-white border border-slate-300 text-[#102A43] hover:border-[#102A43]'
                              }`}
                            >
                              {isCurrent ? t('Selected', 'छनोट भयो') : t('Select Package', 'छान्नुहोस्')}
                            </button>

                            {safeVid && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewVideoSlug(showingVid ? null : off.slug)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#2385D1] hover:border-[#2385D1]"
                              >
                                <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {showingVid
                                    ? t('Hide Video', 'भिडियो बन्द')
                                    : t('Watch Video', 'भिडियो हेर्नुहोस्')}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {showingVid && safeVid && (
                        <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-200 bg-white">
                          <RichMediaViewer
                            videoUrl={safeVid}
                            alt={t(off.titleEn, off.titleNe)}
                            compact
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Transparent eSewa & Payment Info Box */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-[#102A43]">
              <ShieldCheck className="w-4 h-4 text-[#159447]" aria-hidden="true" />
              <span>{t('eSewa & Trackable Service Guarantee', 'इसेवा र ट्र्याक गर्न मिल्ने सेवा ग्यारेन्टी')}</span>
            </div>
            <p>
              {t(
                'Every flight, bus/EV seat, whole vehicle charter, marketing booking, education consultation, and government office bill gets a unique NS-BKG reference saved automatically inside your Dashboard.',
                'प्रत्येक हवाई टिकट, बस/ईभी सिट, गाडी रिजर्भेसन, मार्केटिङ, अध्ययन परामर्श र सरकारी बिलको अद्वितीय NS-BKG नम्बर स्वतः तपाईंको ड्यासबोर्डमा सुरक्षित हुन्छ।'
              )}
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Booking / Billing Form */}
        <div className="lg:col-span-7">
          {receipt ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-10 h-10 text-[#159447] shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-display font-bold text-2xl text-[#102A43]">
                    {t('Booking & Billing Recorded', 'बुकिङ तथा बिलिङ दर्ता भयो')}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {receipt.serviceTitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F5F8FC] border border-slate-200 rounded-xl p-4">
                <div>
                  <div className="text-[11px] text-slate-500">{t('Reference No.', 'सन्दर्भ नम्बर')}</div>
                  <div className="font-mono-tabular font-bold text-base text-[#102A43]">
                    {receipt.referenceNo}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">{t('Payable Amount', 'कुल रकम')}</div>
                  <div className="font-mono-tabular font-bold text-base text-[#159447]">
                    NPR {receipt.amountNpr.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">{t('Payment Channel', 'भुक्तानी माध्यम')}</div>
                  <div className="font-semibold text-sm text-[#102A43] uppercase">
                    {receipt.paymentProvider} {receipt.esewaRef ? `· ${receipt.esewaRef}` : ''}
                  </div>
                </div>
              </div>

              {receipt.paymentProvider === 'esewa' && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5 text-xs text-emerald-950">
                  <div className="font-display font-bold text-sm text-emerald-800 flex items-center gap-2">
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>{t('eSewa Payment Ready', 'इसेवा भुक्तानी तयार छ')}</span>
                  </div>
                  <p>
                    {t(
                      'Your eSewa voucher intent is logged with Merchant Reference above. Complete or verify payment on eSewa and share/keep your reference in your dashboard.',
                      'तपाईंको इसेवा भुक्तानी अनुरोध दर्ता भइसकेको छ। भुक्तानी पूरा गरी ड्यासबोर्डबाट स्थिति हेर्नुहोस्।'
                    )}
                  </p>
                  <a
                    href="https://esewa.com.np"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#60BB46] hover:bg-[#52a33a] text-white font-semibold"
                  >
                    <span>{t('Proceed to eSewa Portal', 'इसेवा पोर्टलमा जानुहोस्')}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/track-request?ref=${receipt.referenceNo}`}
                  className="px-4 py-2.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg"
                >
                  {t('Track This Booking', 'स्थिति ट्र्याक गर्नुहोस्')}
                </Link>
                {profile && (
                  <Link
                    to="/dashboard/requests"
                    className="px-4 py-2.5 bg-[#159447] text-white text-xs font-semibold rounded-lg"
                  >
                    {t('View in My Dashboard', 'मेरो ड्यासबोर्डमा हेर्नुहोस्')}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="px-4 py-2.5 border border-slate-300 text-[#102A43] text-xs font-semibold rounded-lg"
                >
                  {t('Make Another Booking', 'अर्को बुकिङ गर्नुहोस्')}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="font-display font-bold text-xl text-[#102A43]">
                  {division === 'gov_billing'
                    ? t('Government Office Bill Payment (eSewa Included)', 'सरकारी कार्यालय बिल भुक्तानी फारम (इसेवा सहित)')
                    : t('Complete Your Booking Request', 'बुकिङ विवरण फारम भर्नुहोस्')}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {t(
                    'All bookings and bill payments appear in your Customer Dashboard under "My Taken Services".',
                    'तपाईंको सबै बुकिङ र बिल भुक्तानी ड्यासबोर्डको "मैले लिएका सेवाहरू" खण्डमा सुरक्षित रहनेछ।'
                  )}
                </p>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              {/* 1. FLIGHT BOOKING FORM */}
              {division === 'flight' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Flight Sector', 'उडान क्षेत्र')}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'domestic', en: 'Domestic (Nepal)', ne: 'आन्तरिक (नेपाल)' },
                            { id: 'international', en: 'International', ne: 'अन्तर्राष्ट्रिय' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setFlightScope(opt.id);
                              setFlightTo(
                                opt.id === 'domestic'
                                  ? 'Pokhara (PKR - Pokhara Intl)'
                                  : INTERNATIONAL_DESTINATIONS[0]
                              );
                            }}
                            className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                              flightScope === opt.id
                                ? 'bg-[#0284C7] text-white border-[#0284C7]'
                                : 'bg-[#F5F8FC] text-[#102A43] border-slate-200'
                            }`}
                          >
                            {t(opt.en, opt.ne)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Trip Type', 'यात्राको प्रकार')}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'one_way', en: 'One Way', ne: 'एकतर्फी' },
                            { id: 'round_trip', en: 'Round Trip', ne: 'दुईतर्फी' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTripType(opt.id)}
                            className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                              tripType === opt.id
                                ? 'bg-[#102A43] text-white border-[#102A43]'
                                : 'bg-[#F5F8FC] text-[#102A43] border-slate-200'
                            }`}
                          >
                            {t(opt.en, opt.ne)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Departure Airport *', 'प्रस्थान विमानस्थल *')}
                      </label>
                      <select
                        value={flightFrom}
                        onChange={(e) => setFlightFrom(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        {NEPAL_AIRPORTS.map((ap) => (
                          <option key={ap} value={ap}>
                            {ap}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Destination Airport / City *', 'गन्तव्य विमानस्थल / शहर *')}
                      </label>
                      <select
                        value={flightTo}
                        onChange={(e) => setFlightTo(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        {(flightScope === 'domestic' ? NEPAL_AIRPORTS : INTERNATIONAL_DESTINATIONS).map((ap) => (
                          <option key={ap} value={ap}>
                            {ap}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={flightCustomTo}
                        onChange={(e) => setFlightCustomTo(e.target.value)}
                        placeholder={t('Or type any other city/airport code...', 'वा अन्य शहर / एयरपोर्ट लेख्नुहोस्...')}
                        className="mt-2 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Departure Date *', 'उडान मिति *')}
                      </label>
                      <input
                        required
                        type="date"
                        value={flightDepartDate}
                        onChange={(e) => setFlightDepartDate(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                    {tripType === 'round_trip' && (
                      <div>
                        <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                          {t('Return Date', 'फर्कने मिति')}
                        </label>
                        <input
                          type="date"
                          value={flightReturnDate}
                          onChange={(e) => setFlightReturnDate(e.target.value)}
                          className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Cabin Class', 'क्याबिन श्रेणी')}
                      </label>
                      <select
                        value={flightClass}
                        onChange={(e) => setFlightClass(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="Economy">Economy</option>
                        <option value="Premium Economy">Premium Economy</option>
                        <option value="Business">Business Class</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Adults (12+ yrs)', 'वयस्क यात्रु')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={flightAdults}
                        onChange={(e) => setFlightAdults(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Children / Infants', 'बालबालिका')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={flightChildren}
                        onChange={(e) => setFlightChildren(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Passport / Citizenship No.', 'राहदानी / नागरिकता नं.')}
                      </label>
                      <input
                        type="text"
                        value={flightIdNo}
                        onChange={(e) => setFlightIdNo(e.target.value)}
                        placeholder="Optional for quote"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Airline Preference, Student Baggage or Visa Note', 'एयरलाइन छनोट वा थप अनुरोध')}
                    </label>
                    <input
                      type="text"
                      value={flightNotes}
                      onChange={(e) => setFlightNotes(e.target.value)}
                      placeholder={t('e.g. Morning flight, Buddha Air, or Student 40kg baggage', 'जस्तै: बिहानको उडान वा विद्यार्थी लगेज सुविधा')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* 2. BUS / EV GADI & WHOLE VEHICLE CHARTER FORM */}
              {division === 'transport_ev' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Booking Type', 'बुकिङ प्रकार')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            id: 'seat_ticket',
                            en: 'Seat Ticket (Bus / EV Microbus)',
                            ne: 'सिट टिकट (बस / ईभी गाडी)',
                          },
                          {
                            id: 'whole_vehicle',
                            en: 'Whole Gadi Reservation (Full Charter)',
                            ne: 'सिंगो गाडी रिजर्भेसन (फुल चार्टर)',
                          },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setTransportMode(mode.id)}
                          className={`py-2.5 px-3.5 rounded-lg text-xs font-semibold border text-left ${
                            transportMode === mode.id
                              ? 'bg-[#159447] text-white border-[#159447]'
                              : 'bg-[#F5F8FC] text-[#102A43] border-slate-200'
                          }`}
                        >
                          {t(mode.en, mode.ne)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Select Bus / EV Gadi / Vehicle Type *', 'बस / ईभी वा गाडीको प्रकार छान्नुहोस् *')}
                    </label>
                    <select
                      value={vehicleId}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                    >
                      {VEHICLE_CATEGORIES.map((vc) => (
                        <option key={vc.id} value={vc.id}>
                          {t(vc.labelEn, vc.labelNe)} —{' '}
                          {transportMode === 'whole_vehicle'
                            ? `Charter NPR ${vc.rateCharter.toLocaleString()}`
                            : `NPR ${vc.rateSeat.toLocaleString()}/seat`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Pickup City / Boarding Point *', 'पिकअप स्थान / चढ्ने ठाउँ *')}
                      </label>
                      <input
                        required
                        type="text"
                        value={pickupLocation}
                        onChange={(e) => setPickupLocation(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Drop Destination *', 'गन्तव्य स्थान *')}
                      </label>
                      <input
                        required
                        type="text"
                        value={dropLocation}
                        onChange={(e) => setDropLocation(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Departure Date *', 'यात्रा मिति *')}
                      </label>
                      <input
                        required
                        type="date"
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Preferred Time', 'समय')}
                      </label>
                      <select
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="06:30 AM (Morning)">06:30 AM (Morning)</option>
                        <option value="07:00 AM">07:00 AM</option>
                        <option value="12:00 PM (Day)">12:00 PM (Day)</option>
                        <option value="07:00 PM (Night Deluxe)">07:00 PM (Night Deluxe)</option>
                        <option value="Custom Time (Specify below)">Custom Time</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {transportMode === 'whole_vehicle'
                          ? t('Total Passengers', 'कुल यात्रु संख्या')
                          : t('Number of Seats', 'सिट संख्या')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={45}
                        value={seatOrPassengerCount}
                        onChange={(e) => setSeatOrPassengerCount(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  {transportMode === 'whole_vehicle' && (
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Return Date (for Round-Trip Vehicle Reserve)', 'फर्कने मिति (ऐच्छिक)')}
                      </label>
                      <input
                        type="date"
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="w-full sm:w-1/2 bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Seat Window/Front Preference or Charter Purpose', 'सिट छनोट वा रिजर्भेसन प्रयोजन')}
                    </label>
                    <input
                      type="text"
                      value={transportNotes}
                      onChange={(e) => setTransportNotes(e.target.value)}
                      placeholder={t('e.g. Front window seats A1/A2 or Family tour with AC', 'जस्तै: अगाडिको झ्याल सिट वा पारिवारिक भ्रमण')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* 3. DIGITAL MARKETING & ADVERTISING BOOKING */}
              {division === 'marketing' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Business / Brand / Page Name *', 'व्यवसाय वा ब्रान्डको नाम *')}
                      </label>
                      <input
                        required
                        type="text"
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        placeholder={t('e.g. Himalayan Traders Pvt. Ltd.', 'जस्तै: हिमालयन ट्रेडर्स प्रालि')}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Target City / Province / Audience', 'लक्षित शहर वा प्रदेश')}
                      </label>
                      <input
                        type="text"
                        value={targetRegion}
                        onChange={(e) => setTargetRegion(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Select Advertising & Marketing Channels', 'विज्ञापन तथा मार्केटिङ माध्यम छान्नुहोस्')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        'Facebook & Instagram Ads',
                        'TikTok Video Boost',
                        'Google Search & YouTube Ads',
                        'Graphic Design & Video Reel Production',
                        'SEO & Local Google Maps Optimization',
                        'NagrikSewa Featured Sponsor Slot',
                      ].map((plat) => (
                        <label
                          key={plat}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-[#F5F8FC] text-xs font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={marketingPlatforms.includes(plat)}
                            onChange={() => toggleMarketingPlatform(plat)}
                          />
                          <span>{plat}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Campaign Duration', 'अभियान अवधि')}
                      </label>
                      <select
                        value={campaignDuration}
                        onChange={(e) => setCampaignDuration(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="7 Days Boost">7 Days Boost</option>
                        <option value="15 Days Growth">15 Days Growth</option>
                        <option value="30 Days Monthly">30 Days Monthly Package</option>
                        <option value="90 Days Quarterly">90 Days Brand Campaign</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Ad Campaign Budget (NPR) *', 'विज्ञापन बजेट (रु.) *')}
                      </label>
                      <input
                        required
                        type="number"
                        min={500}
                        value={marketingBudgetNpr}
                        onChange={(e) => setMarketingBudgetNpr(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Campaign Goal & Page Link', 'अभियानको उद्देश्य र पेज लिङ्क')}
                    </label>
                    <textarea
                      rows={2}
                      value={marketingGoal}
                      onChange={(e) => setMarketingGoal(e.target.value)}
                      placeholder={t('Share your Facebook/Website URL and expected leads/sales goal...', 'आफ्नो वेबसाइट/पेज लिङ्क र लक्ष्य लेख्नुहोस्...')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* 4. EDUCATION CONSULTANT BOOKING (ANY COUNTRY) */}
              {division === 'education' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Target Study Country (Any Country) *', 'अध्ययन गर्न चाहेको देश *')}
                      </label>
                      <select
                        value={studyCountry}
                        onChange={(e) => setStudyCountry(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        {STUDY_COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      {studyCountry === 'Any Other Country (Specify Below)' && (
                        <input
                          type="text"
                          required
                          value={customCountry}
                          onChange={(e) => setCustomCountry(e.target.value)}
                          placeholder={t('Type any country name (e.g. Norway, Malta, Italy)...', 'कुनै पनि देशको नाम लेख्नुहोस्...')}
                          className="mt-2 w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Intended Degree / Program Level *', 'अध्ययन तह *')}
                      </label>
                      <select
                        value={studyLevel}
                        onChange={(e) => setStudyLevel(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="Diploma / Vocational">Diploma / Vocational</option>
                        <option value="Bachelor's Degree">Bachelor&apos;s Degree</option>
                        <option value="Master's Degree">Master&apos;s Degree</option>
                        <option value="PhD / Research">PhD / Research</option>
                        <option value="Language School / Test Prep">Language School / IELTS / PTE / JLPT</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Target Intake', 'लक्षित इन्टेक')}
                      </label>
                      <select
                        value={studyIntake}
                        onChange={(e) => setStudyIntake(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="Next Available Intake">Next Available Intake</option>
                        <option value="Fall / September">Fall / September</option>
                        <option value="Spring / Feb-March">Spring / Feb–March</option>
                        <option value="Summer / May-July">Summer / May–July</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Last Qualification & GPA/%', 'पछिल्लो योग्यता र GPA/%')}
                      </label>
                      <input
                        type="text"
                        value={lastQualification}
                        onChange={(e) => setLastQualification(e.target.value)}
                        placeholder="+2 / Bachelor · 3.4 GPA"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('IELTS / PTE / Language Status', 'भाषा परीक्षा स्थिति')}
                      </label>
                      <select
                        value={testStatus}
                        onChange={(e) => setTestStatus(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="IELTS / PTE Preparing">Preparing IELTS / PTE</option>
                        <option value="IELTS / PTE Completed">IELTS / PTE Completed</option>
                        <option value="JLPT / NAT / Korean TOPIK">JLPT / TOPIK</option>
                        <option value="MOI / Need Test Guidance">MOI / Need Guidance</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Counseling Mode', 'परामर्श माध्यम')}
                      </label>
                      <select
                        value={consultMode}
                        onChange={(e) =>
                          setConsultMode(
                            e.target.value as 'Online Video Call' | 'Office Visit (Kathmandu)'
                          )
                        }
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="Online Video Call">Online Video Call</option>
                        <option value="Office Visit (Kathmandu)">Office Visit (Kathmandu)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Preferred Counseling Date', 'परामर्श मिति')}
                      </label>
                      <input
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Preferred Slot', 'समय')}
                      </label>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      >
                        <option value="10:00 AM">10:00 AM</option>
                        <option value="11:00 AM">11:00 AM</option>
                        <option value="02:00 PM">02:00 PM</option>
                        <option value="04:00 PM">04:00 PM</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Preferred Subject / Scholarship / NOC Question', 'इच्छित विषय वा छात्रवृत्ति जिज्ञासा')}
                    </label>
                    <input
                      type="text"
                      value={studyNotes}
                      onChange={(e) => setStudyNotes(e.target.value)}
                      placeholder={t('e.g. IT / Nursing / Engineering scholarships & MoEST NOC process', 'जस्तै: आईटी / नर्सिङ छात्रवृत्ति र NOC प्रक्रिया')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* 5. ALL GOVERNMENT OFFICE BILLING FACILITY (ESEWA INCLUDED) */}
              {division === 'gov_billing' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-2">
                      {t('Select eSewa Government / Public Office Biller *', 'इसेवा सरकारी / सार्वजनिक बिलिङ कार्यालय छान्नुहोस् *')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                      {ESEWA_GOV_BILLERS.map((biller) => {
                        const active = govBillerCode === biller.code;
                        return (
                          <button
                            key={biller.code}
                            type="button"
                            onClick={() => handleSelectGovBiller(biller.code)}
                            className={`text-left p-3 rounded-xl border transition-colors ${
                              active
                                ? 'bg-emerald-50 border-[#159447] text-[#102A43]'
                                : 'bg-[#F5F8FC] border-slate-200 text-slate-700 hover:border-[#2385D1]'
                            }`}
                          >
                            <div className="font-semibold text-xs leading-snug">
                              {t(biller.nameEn, biller.nameNe)}
                            </div>
                            <div className="text-[11px] text-emerald-700 mt-1 font-mono-tabular">
                              eSewa · {biller.esewaCategory}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t(selectedGovBiller.idLabelEn, selectedGovBiller.idLabelNe)} *
                      </label>
                      <input
                        required
                        type="text"
                        value={govVoucherNo}
                        onChange={(e) => setGovVoucherNo(e.target.value)}
                        placeholder="e.g. 2083-948210"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono-tabular"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('District / Office Counter', 'जिल्ला / कार्यालय काउन्टर')}
                      </label>
                      <input
                        type="text"
                        value={govOfficeBranch}
                        onChange={(e) => setGovOfficeBranch(e.target.value)}
                        placeholder="e.g. Kathmandu / Pokhara"
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                        {t('Official Bill Amount (NPR) *', 'सरकारी बिल रकम (रु.) *')}
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={govBillAmount}
                        onChange={(e) => setGovBillAmount(e.target.value)}
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1.5">
                      {t('Fiscal Year / Vehicle / Applicant Reference Note', 'आर्थिक वर्ष वा थप विवरण')}
                    </label>
                    <input
                      type="text"
                      value={govRemarks}
                      onChange={(e) => setGovRemarks(e.target.value)}
                      placeholder={t('e.g. Ba 2 Cha 4567 Bluebook FY 2082/83 or PSC Master ID', 'जस्तै: सवारी नं. वा मास्टर आईडी विवरण')}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Shared Applicant Details & Payment Gateway Choice */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <div className="text-xs font-display font-bold text-[#102A43] uppercase tracking-wide">
                  {t('Contact & Payment Information', 'सम्पर्क तथा भुक्तानी विवरण')}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1">
                      {t('Full Name *', 'पूरा नाम *')}
                    </label>
                    <input
                      required
                      type="text"
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1">
                      {t('Mobile Number *', 'मोबाइल नम्बर *')}
                    </label>
                    <input
                      required
                      type="tel"
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#102A43] mb-1">
                      {t('Email Address *', 'इमेल ठेगाना *')}
                    </label>
                    <input
                      required
                      type="email"
                      value={applicantEmail}
                      onChange={(e) => setApplicantEmail(e.target.value)}
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-600">
                      {t('Estimated / Total Payable', 'अनुमानित / कुल रकम')}
                    </div>
                    <div className="font-mono-tabular font-bold text-2xl text-[#159447]">
                      NPR {computedAmountNpr.toLocaleString()}
                    </div>
                    {division === 'gov_billing' && (
                      <div className="text-[11px] text-slate-500">
                        {t(
                          `Includes NPR ${Number(govBillAmount || 0).toLocaleString()} bill + NPR ${selectedOffering?.baseFeeNpr ?? 25} eSewa desk fee`,
                          `बिल रु. ${Number(govBillAmount || 0).toLocaleString()} + सेवा शुल्क रु. ${selectedOffering?.baseFeeNpr ?? 25}`
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#102A43]">
                      {t('Pay via:', 'भुक्तानी:')}
                    </span>
                    {(
                      [
                        { id: 'esewa', label: 'eSewa (Recommended)' },
                        { id: 'khalti', label: 'Khalti' },
                        { id: 'fonepay', label: 'Fonepay' },
                        { id: 'bank_transfer', label: 'Bank / ConnectIPS' },
                        { id: 'pay_later', label: 'Pay Later / Quote' },
                      ] as const
                    ).map((gw) => (
                      <button
                        key={gw.id}
                        type="button"
                        onClick={() => setPaymentProvider(gw.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          paymentProvider === gw.id
                            ? gw.id === 'esewa'
                              ? 'bg-[#60BB46] text-white border-[#60BB46]'
                              : 'bg-[#102A43] text-white border-[#102A43]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {gw.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl text-white text-sm font-semibold transition-opacity hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: activeMeta.accentHex }}
                >
                  {submitting
                    ? t('Processing...', 'दर्ता हुँदैछ...')
                    : paymentProvider === 'esewa'
                    ? t('Submit & Prepare eSewa Payment', 'पेश गरी इसेवा भुक्तानी तयार गर्नुहोस्')
                    : t('Submit Booking Request', 'बुकिङ अनुरोध पेश गर्नुहोस्')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
