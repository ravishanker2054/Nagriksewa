import {
  parsePscApplicantDetails,
  type PscApplicantDetails,
} from '../lib/applicantProfile';
import type { District, Province } from '../context/DataContext';

interface PscDetailsViewerProps {
  rawJson: string;
  provinces?: Province[];
  districts?: District[];
}

export function PscDetailsViewer({
  rawJson,
  provinces = [],
  districts = [],
}: PscDetailsViewerProps) {
  const data: PscApplicantDetails = parsePscApplicantDetails(rawJson);
  const provName = (idStr: string) =>
    provinces.find((p) => String(p.id) === idStr)?.nameEn || idStr || '—';
  const distName = (idStr: string) =>
    districts.find((d) => String(d.id) === idStr)?.nameEn || idStr || '—';

  const hasPersonal =
    data.personal.firstNameEn ||
    data.personal.fullNameNe ||
    data.personal.citizenshipNo ||
    data.personal.dobBs ||
    data.personal.nationalIdNo;

  const hasFamily =
    data.family.fatherNameEn ||
    data.family.motherNameEn ||
    data.family.grandfatherNameEn ||
    data.family.spouseNameEn;

  const inclusiveSelected = [
    data.inclusive.openCategory && 'Open',
    data.inclusive.women && 'Women',
    data.inclusive.adivasiJanajati && 'Adivasi Janajati',
    data.inclusive.madhesi && 'Madhesi',
    data.inclusive.dalit && 'Dalit',
    data.inclusive.apanga && 'Apanga',
    data.inclusive.backwardArea && 'Backward Area',
  ].filter(Boolean);

  if (
    !hasPersonal &&
    !hasFamily &&
    data.academic.length === 0 &&
    data.trainings.length === 0 &&
    data.experiences.length === 0 &&
    Object.keys(data.customFields).length === 0
  ) {
    return (
      <div className="text-xs text-slate-500 py-3">
        No extended PSC/Loksewa applicant fields were attached to this request.
      </div>
    );
  }

  return (
    <div className="space-y-4 text-xs text-slate-700">
      {/* Personal */}
      <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-2">
        <div className="font-bold text-[#102A43]">1. Personal & Identity Details</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div><span className="text-slate-500">Full Name (EN):</span> {[data.personal.firstNameEn, data.personal.middleNameEn, data.personal.lastNameEn].filter(Boolean).join(' ') || '—'}</div>
          <div><span className="text-slate-500">Name (NE):</span> {data.personal.fullNameNe || '—'}</div>
          <div><span className="text-slate-500">DOB (B.S. / A.D.):</span> {data.personal.dobBs || '—'} / {data.personal.dobAd || '—'}</div>
          <div><span className="text-slate-500">Gender / Marital:</span> {data.personal.gender} / {data.personal.maritalStatus}</div>
          <div><span className="text-slate-500">Citizenship No.:</span> {data.personal.citizenshipNo || '—'}</div>
          <div><span className="text-slate-500">Issued District/Date:</span> {data.personal.citizenshipIssuedDistrict || '—'} ({data.personal.citizenshipIssuedDate || '—'})</div>
          <div><span className="text-slate-500">National ID (NID):</span> {data.personal.nationalIdNo || '—'}</div>
          <div><span className="text-slate-500">PAN / Passport:</span> {data.personal.panNo || '—'} / {data.personal.passportNo || '—'}</div>
          <div><span className="text-slate-500">Religion / Tongue:</span> {data.personal.religion} / {data.personal.motherTongue}</div>
          <div><span className="text-slate-500">Employment / Disability:</span> {data.personal.employmentStatus} / {data.personal.disabilityStatus}</div>
        </div>
      </div>

      {/* Family */}
      <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-2">
        <div className="font-bold text-[#102A43]">2. Family Details</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div><span className="text-slate-500">Father:</span> {data.family.fatherNameEn || '—'} {data.family.fatherNameNe ? `(${data.family.fatherNameNe})` : ''} {data.family.fatherOccupation ? `· ${data.family.fatherOccupation}` : ''}</div>
          <div><span className="text-slate-500">Mother:</span> {data.family.motherNameEn || '—'} {data.family.motherNameNe ? `(${data.family.motherNameNe})` : ''}</div>
          <div><span className="text-slate-500">Grandfather:</span> {data.family.grandfatherNameEn || '—'} {data.family.grandfatherNameNe ? `(${data.family.grandfatherNameNe})` : ''}</div>
          <div><span className="text-slate-500">Spouse:</span> {data.family.spouseNameEn || '—'} {data.family.spouseCitizenshipNo ? `(${data.family.spouseCitizenshipNo})` : ''}</div>
          <div><span className="text-slate-500">Emergency Contact:</span> {data.family.emergencyContactName || '—'}</div>
        </div>
      </div>

      {/* Address */}
      <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-2">
        <div className="font-bold text-[#102A43]">3. Permanent & Mailing Address</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <span className="text-slate-500 font-semibold">Permanent:</span>{' '}
            {provName(data.address.permProvinceId)}, {distName(data.address.permDistrictId)}, {data.address.permMunicipality || '—'}, Ward {data.address.permWardNo || '—'}, {data.address.permTole || '—'}
          </div>
          <div>
            <span className="text-slate-500 font-semibold">Temporary/Mailing:</span>{' '}
            {data.address.sameAsPermanent
              ? 'Same as Permanent'
              : `${provName(data.address.tempProvinceId)}, ${distName(data.address.tempDistrictId)}, ${data.address.tempMunicipality || '—'}, Ward ${data.address.tempWardNo || '—'}, ${data.address.tempTole || '—'}`}
          </div>
        </div>
      </div>

      {/* Academic */}
      {data.academic.length > 0 && (
        <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-2">
          <div className="font-bold text-[#102A43]">4. Academic Qualifications ({data.academic.length})</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 pr-3">Level</th>
                  <th className="py-1.5 pr-3">Board/Univ</th>
                  <th className="py-1.5 pr-3">Institution</th>
                  <th className="py-1.5 pr-3">Faculty / Major</th>
                  <th className="py-1.5 pr-3">GPA / Div</th>
                  <th className="py-1.5">Year</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.academic.map((a) => (
                  <tr key={a.id}>
                    <td className="py-1.5 pr-3 font-semibold text-[#102A43]">{a.level}</td>
                    <td className="py-1.5 pr-3">{a.boardOrUniversity}</td>
                    <td className="py-1.5 pr-3">{a.institutionName}</td>
                    <td className="py-1.5 pr-3">{a.faculty} {a.majorSubject ? `/ ${a.majorSubject}` : ''}</td>
                    <td className="py-1.5 pr-3 font-mono-tabular">{a.divisionOrGpa}</td>
                    <td className="py-1.5 font-mono-tabular">{a.passedYear}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Training, Experience & Councils */}
      {(data.trainings.length > 0 || data.experiences.length > 0 || data.councils.length > 0) && (
        <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-2">
          <div className="font-bold text-[#102A43]">5. Trainings, Experience & Council</div>
          {data.trainings.map((t) => (
            <div key={t.id}>• Training: <strong>{t.trainingName}</strong> ({t.instituteName}, {t.duration}, {t.completionDate})</div>
          ))}
          {data.experiences.map((ex) => (
            <div key={ex.id}>• Experience: <strong>{ex.postTitle}</strong> at {ex.organizationName} ({ex.fromDate} → {ex.toDate || 'Ongoing'})</div>
          ))}
          {data.councils.map((c) => (
            <div key={c.id}>• Council: <strong>{c.councilName}</strong> Reg #{c.registrationNo} ({c.registrationDate})</div>
          ))}
        </div>
      )}

      {/* Inclusive & Custom */}
      <div className="bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 space-y-1.5">
        <div className="font-bold text-[#102A43]">6. Inclusive Groups & Extra Fields</div>
        <div>
          <span className="text-slate-500">Applied Groups:</span>{' '}
          <span className="font-semibold text-[#159447]">{inclusiveSelected.join(', ') || 'Open'}</span>
          {data.inclusive.inclusiveCertNo ? ` (Cert #${data.inclusive.inclusiveCertNo} · ${data.inclusive.inclusiveCertAuthority})` : ''}
        </div>
        {Object.entries(data.customFields).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
            {Object.entries(data.customFields).map(([k, v]) => (
              <div key={k}><span className="text-slate-500">{k}:</span> {v || '—'}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
