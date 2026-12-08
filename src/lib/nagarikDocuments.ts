export interface NagarikDocumentCategory {
  code: string;
  nameEn: string;
  nameNe: string;
  hintEn: string;
  hintNe: string;
  group: 'identity' | 'academic' | 'finance' | 'transport_land' | 'civil';
}

export const NAGARIK_DOCUMENT_CATEGORIES: NagarikDocumentCategory[] = [
  {
    code: 'citizenship',
    nameEn: 'Citizenship Certificate (Nagarikta)',
    nameNe: 'नेपाली नागरिकता प्रमाणपत्र',
    hintEn: 'Front & back scan of Citizenship Certificate issued by DAO / CDO.',
    hintNe: 'जिल्ला प्रशासन कार्यालयबाट जारी नागरिकताको अगाडि र पछाडिको प्रति।',
    group: 'identity',
  },
  {
    code: 'national_id',
    nameEn: 'National Identity Card (NID / Rastriya Parichaya Patra)',
    nameNe: 'राष्ट्रिय परिचयपत्र (NID)',
    hintEn: 'NID card or NID registration slip / NIN details.',
    hintNe: 'राष्ट्रिय परिचयपत्र कार्ड वा दर्ता रसिद / परिचय नम्बर।',
    group: 'identity',
  },
  {
    code: 'passport',
    nameEn: 'e-Passport (Nepali Rahadani)',
    nameNe: 'विद्युतीय राहदानी (Passport)',
    hintEn: 'Bio-data page of MRP or e-Passport.',
    hintNe: 'एमआरपी वा ई-पासपोर्टको विवरण पृष्ठ।',
    group: 'identity',
  },
  {
    code: 'driving_license',
    nameEn: 'Driving License (Sawari Chalak Anumatipatra)',
    nameNe: 'सवारी चालक अनुमतिपत्र (लाइसेन्स)',
    hintEn: 'Smart Driving License or DOTM trial pass slip.',
    hintNe: 'स्मार्ट लाइसेन्स वा यातायात कार्यालयको रसिद।',
    group: 'transport_land',
  },
  {
    code: 'pan_card',
    nameEn: 'PAN Card (Personal / Business IRD)',
    nameNe: 'स्थायी लेखा नम्बर (PAN कार्ड)',
    hintEn: 'Inland Revenue Department Personal or Business PAN certificate.',
    hintNe: 'आन्तरिक राजस्व विभागको व्यक्तिगत वा व्यावसायिक प्यान कार्ड।',
    group: 'finance',
  },
  {
    code: 'voter_id',
    nameEn: 'Voter ID Card (Matadata Parichaya Patra)',
    nameNe: 'मतदाता परिचयपत्र',
    hintEn: 'Election Commission Nepal voter identity card.',
    hintNe: 'निर्वाचन आयोग नेपालको मतदाता परिचयपत्र।',
    group: 'identity',
  },
  {
    code: 'academic_slc',
    nameEn: 'SEE / SLC Certificate & Marksheet',
    nameNe: 'एसईई / एसएलसी प्रमाणपत्र र मार्कसिट',
    hintEn: 'Grade sheet, character certificate, and board transcript.',
    hintNe: 'ग्रेड सिट, चारित्रिक र बोर्ड प्रमाणपत्र।',
    group: 'academic',
  },
  {
    code: 'academic_plus2',
    nameEn: '+2 / Intermediate / Proficiency Certificate',
    nameNe: 'कक्षा १२ / प्रमाणपत्र तह कागजात',
    hintEn: 'NEB / HSEB transcript, provisional, migration & character certificate.',
    hintNe: 'कक्षा ११-१२ ट्रान्सक्रिप्ट, प्रोभिजनल र माइग्रेसन प्रमाणपत्र।',
    group: 'academic',
  },
  {
    code: 'academic_higher',
    nameEn: 'Bachelor / Master Degree & Equivalence',
    nameNe: 'स्नातक / स्नातकोत्तर र समकक्षता प्रमाणपत्र',
    hintEn: 'University transcript, degree certificate, council registration & TU equivalence.',
    hintNe: 'विश्वविद्यालय ट्रान्सक्रिप्ट, डिग्री, काउन्सिल दर्ता र समकक्षता।',
    group: 'academic',
  },
  {
    code: 'lalpurja',
    nameEn: 'Lalpurja (Land Ownership Certificate)',
    nameNe: 'लालपुर्जा (जग्गाधनी प्रमाण पुर्जा)',
    hintEn: 'Land ownership document, Malpot tax receipt & trace map.',
    hintNe: 'जग्गाधनी प्रमाण पुर्जा, मालपोत रसिद र नापी नक्सा।',
    group: 'transport_land',
  },
  {
    code: 'bluebook',
    nameEn: 'Vehicle Bluebook & Tax Clearance',
    nameNe: 'सवारी धनी प्रमाणपत्र (ब्लुबुक)',
    hintEn: 'Vehicle registration book, tax renewal & pollution/insurance pages.',
    hintNe: 'ब्लुबुक, सवारी कर नवीकरण र बीमा पृष्ठ।',
    group: 'transport_land',
  },
  {
    code: 'police_clearance',
    nameEn: 'Police Clearance Report (OPCR)',
    nameNe: 'प्रहरी चारित्रिक प्रमाणपत्र (Police Report)',
    hintEn: 'Nepal Police QR-verified character clearance certificate.',
    hintNe: 'नेपाल प्रहरीको QR सहितको चारित्रिक प्रमाणपत्र।',
    group: 'civil',
  },
  {
    code: 'social_funds',
    nameEn: 'SSF / EPF (Karmachari Sanchaya Kosh) / CIT Card',
    nameNe: 'सामाजिक सुरक्षा / कर्मचारी सञ्चय कोष / नागरिक लगानी कोष',
    hintEn: 'SSF, Employees Provident Fund, or Citizen Investment Trust ID.',
    hintNe: 'SSF, सञ्चय कोष (EPF) वा नागरिक लगानी कोष (CIT) कार्ड।',
    group: 'finance',
  },
  {
    code: 'vital_registration',
    nameEn: 'Birth / Marriage / Migration / Relationship Certificate',
    nameNe: 'जन्म / विवाह / बसाइँसराइ / नाता प्रमाणित',
    hintEn: 'Ward / local level vital event or relationship certificates.',
    hintNe: 'वडा वा स्थानीय तहबाट जारी पञ्जीकरण तथा नाता प्रमाणपत्र।',
    group: 'civil',
  },
  {
    code: 'health_welfare_id',
    nameEn: 'Health Insurance / Disability / Senior Citizen / Inclusive ID',
    nameNe: 'स्वास्थ्य बीमा / अपाङ्गता / ज्येष्ठ नागरिक / समावेशी प्रमाणपत्र',
    hintEn: 'HIB card, disability card, senior citizen ID, or Loksewa inclusive group certificate.',
    hintNe: 'स्वास्थ्य बीमा कार्ड, अपाङ्गता, ज्येष्ठ नागरिक वा समावेशी समूह प्रमाणपत्र।',
    group: 'civil',
  },
  {
    code: 'other',
    nameEn: 'Other Official Document / Photo / Signature',
    nameNe: 'अन्य आधिकारिक कागजात / फोटो / हस्ताक्षर',
    hintEn: 'Passport-size photo, scanned signature, NOC, work permit, or tax clearance.',
    hintNe: 'पासपोर्ट साइज फोटो, हस्ताक्षर, एनओसी, श्रम स्वीकृति वा कर चुक्ता।',
    group: 'civil',
  },
];

export function getNagarikCategory(code: string): NagarikDocumentCategory {
  return (
    NAGARIK_DOCUMENT_CATEGORIES.find((c) => c.code === code) ||
    NAGARIK_DOCUMENT_CATEGORIES[NAGARIK_DOCUMENT_CATEGORIES.length - 1]
  );
}
