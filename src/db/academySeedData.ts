export interface SeedCourseCategory {
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  imageUrl: string;
  accentColor: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SeedCourseSubject {
  title: string;
  lessonsCount: number;
  duration: string;
  videoUrl: string;
  pdfUrl: string;
  description: string;
  isFreePreview: boolean;
}

export interface SeedCourse {
  slug: string;
  categorySlug: string;
  code: string;
  instructorName: string;
  levelLabel: string;
  durationLabel: string;
  titleEn: string;
  titleNe: string;
  summaryEn: string;
  summaryNe: string;
  descriptionEn: string;
  descriptionNe: string;
  priceNpr: number;
  originalPriceNpr: number;
  imageUrl: string;
  videoUrl: string;
  pdfUrl: string;
  subjectsJson: string;
  highlightsJson: string;
  isFeatured: boolean;
  showOnHome: boolean;
  isActive: boolean;
  sortOrder: number;
}

export const SEED_COURSE_CATEGORIES: SeedCourseCategory[] = [
  {
    slug: 'loksewa-psc',
    nameEn: 'Lok Sewa Aayog (PSC)',
    nameNe: 'लोक सेवा आयोग (PSC) तयारी',
    descriptionEn:
      'Kharidar, Nayab Subba, Section Officer, and Lok Sewa Computer Operator courses with First, Second & Third Paper notes.',
    descriptionNe:
      'खरिदार, नायब सुब्बा, शाखा अधिकृत र कम्प्युटर अपरेटरका प्रथम, द्वितीय र तृतीय पत्रका कक्षा र नोटहरू।',
    imageUrl: '/src/assets/images/course_loksewa_psc_1796492623619.jpg',
    accentColor: '#102A43',
    sortOrder: 1,
    isActive: true,
  },
  {
    slug: 'playgroup-class-5',
    nameEn: 'Play Group to Class 5',
    nameNe: 'प्ले ग्रुप देखि कक्षा ५ सम्म',
    descriptionEn:
      'Fun early childhood phonics, Nepali Barakhari, and CDC Nepal primary curriculum subjects for Play Group, Nursery–UKG, and Class 1–5.',
    descriptionNe:
      'प्ले ग्रुप, नर्सरी–युकेजी र कक्षा १–५ का बालबालिकाका लागि नेपाली, अंग्रेजी, गणित र विज्ञान सिकाइ।',
    imageUrl: '/src/assets/images/course_school_k12_1796492625008.jpg',
    accentColor: '#EA580C',
    sortOrder: 2,
    isActive: true,
  },
  {
    slug: 'class-6-10-see',
    nameEn: 'Class 6 to 10 (BLE & SEE)',
    nameNe: 'कक्षा ६ देखि १० (BLE र SEE)',
    descriptionEn:
      'Structured Nepal CDC syllabus mastery for Class 6–8 BLE and Class 9–10 SEE including Comp. Maths, Opt. Maths, Science & Social.',
    descriptionNe:
      'कक्षा ६–८ BLE र कक्षा ९–१० SEE परीक्षा लक्षित गणित, विज्ञान, अंग्रेजी, नेपाली र सामाजिक अध्ययन।',
    imageUrl: '/src/assets/images/course_school_k12_1796492625008.jpg',
    accentColor: '#159447',
    sortOrder: 3,
    isActive: true,
  },
  {
    slug: 'class-11-12-neb',
    nameEn: 'Class 11–12 (+2 NEB)',
    nameNe: 'कक्षा ११–१२ (+२ NEB)',
    descriptionEn:
      'Complete NEB +2 Science (Physics, Chemistry, Biology, Maths) and Management (Accountancy, Economics, Business) board preparation.',
    descriptionNe:
      'NEB कक्षा ११–१२ विज्ञान (भौतिक, रसायन, जीवविज्ञान) र व्यवस्थापन (लेखा, अर्थशास्त्र) सम्पूर्ण तयारी।',
    imageUrl: '/src/assets/images/academy_hero_nepal_1796492623982.jpg',
    accentColor: '#2385D1',
    sortOrder: 4,
    isActive: true,
  },
  {
    slug: 'ai-training',
    nameEn: 'AI Training Courses',
    nameNe: 'एआई (AI) तालिम कोर्सहरू',
    descriptionEn:
      'Hands-on Generative AI, ChatGPT prompt workflows, Python programming, and Machine Learning tailored for Nepali students & offices.',
    descriptionNe:
      'जेनेरेटिभ एआई, प्रम्प्ट इन्जिनियरिङ, पाइथन र मेसिन लर्निङ सम्बन्धी व्यावहारिक तालिम कोर्सहरू।',
    imageUrl: '/src/assets/images/course_ai_training_1796492624839.jpg',
    accentColor: '#0284C7',
    sortOrder: 5,
    isActive: true,
  },
  {
    slug: 'computer-courses',
    nameEn: 'Computer & IT Courses',
    nameNe: 'कम्प्युटर तथा आईटी तालिम',
    descriptionEn:
      'Computer Operator Diploma, MS Office + Nepali Typing, Graphic Design, Video Editing, Tally Prime Accounting & Web Development.',
    descriptionNe:
      'कम्प्युटर अपरेटर डिप्लोमा, MS Office, नेपाली टाइपिङ, ग्राफिक डिजाइन, ट्याली र वेब डेभलपमेन्ट।',
    imageUrl: '/src/assets/images/course_computer_it_1796492624549.jpg',
    accentColor: '#7C3AED',
    sortOrder: 6,
    isActive: true,
  },
  {
    slug: 'banking-language-prep',
    nameEn: 'Banking, Entrance & Language',
    nameNe: 'बैंकिङ, प्रवेश र भाषा तयारी',
    descriptionEn:
      'NRB/RBB/NBL banking exams, IOE/CEE/CMAT university entrance prep, plus IELTS, PTE, EPS Korean & JLPT Japanese.',
    descriptionNe:
      'नेपाल राष्ट्र बैंक/राष्ट्रिय वाणिज्य बैंक तयारी, इन्जिनियरिङ/मेडिकल प्रवेश र IELTS/EPS/JLPT भाषा कक्षा।',
    imageUrl: '/src/assets/images/academy_hero_nepal_1796492623982.jpg',
    accentColor: '#0F766E',
    sortOrder: 7,
    isActive: true,
  },
];

function buildSubjects(
  courseSlug: string,
  items: Array<{ title: string; lessonsCount: number; duration: string; description: string }>
): string {
  const mapped: SeedCourseSubject[] = items.map((item, idx) => ({
    title: item.title,
    lessonsCount: item.lessonsCount,
    duration: item.duration,
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: `/api/academy/syllabus-pdf/${courseSlug}`,
    description: item.description,
    isFreePreview: idx === 0,
  }));
  return JSON.stringify(mapped);
}

export const SEED_COURSES: SeedCourse[] = [
  {
    slug: 'loksewa-kharidar-nayab-subba',
    categorySlug: 'loksewa-psc',
    code: 'PSC-101',
    instructorName: 'Suman Adhikari (Section Officer Mentor)',
    levelLabel: 'Kharidar & Na.Su.',
    durationLabel: '16 Weeks · Video + PDF',
    titleEn: 'Lok Sewa Kharidar & Nayab Subba Complete Pack (1st, 2nd & 3rd Paper)',
    titleNe: 'लोक सेवा खरिदार र नायब सुब्बा पूर्ण प्याकेज (प्रथम, द्वितीय र तृतीय पत्र)',
    summaryEn:
      'Full syllabus coverage of GK, IQ, Constitution of Nepal, Office Management, Service Law & Mathematics with downloadable Nepali PDF books.',
    summaryNe:
      'सामान्य ज्ञान, आइक्यू, नेपालको संविधान, कार्यालय व्यवस्थापन, सेवा ऐन र गणितका सम्पूर्ण भिडियो र PDF नोट।',
    descriptionEn:
      'Designed specifically for Public Service Commission (Lok Sewa Aayog) non-gazetted 1st and 2nd class aspirants. Includes chapter-by-chapter recorded video lectures, downloadable bilingual PDF digests, 50+ past question solutions, and weekly mock tests.',
    descriptionNe:
      'लोक सेवा आयोगको खरिदार र नायब सुब्बा पदको प्रथम र द्वितीय/तृतीय पत्रका लागि पूर्ण पाठ्यक्रम आधारित भिडियो कक्षा, PDF पुस्तक र पुराना प्रश्नपत्र समाधान।',
    priceNpr: 1499,
    originalPriceNpr: 2800,
    imageUrl: '/src/assets/images/course_loksewa_psc_1796492623619.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/loksewa-kharidar-nayab-subba',
    subjectsJson: buildSubjects('loksewa-kharidar-nayab-subba', [
      {
        title: 'Paper 1: General Knowledge (नेपालको भूगोल, इतिहास, अर्थतन्त्र र समसामयिक)',
        lessonsCount: 28,
        duration: '14 hrs',
        description: 'Geography, History, Current Affairs, International Orgs & Science GK for PSC.',
      },
      {
        title: 'Paper 1: IQ & General Mental Ability Test (तार्किक र संख्यात्मक क्षमता)',
        lessonsCount: 22,
        duration: '11 hrs',
        description: 'Verbal, non-verbal, numerical series, calendar, direction, and analytical reasoning.',
      },
      {
        title: 'Paper 2: Governance, Constitution & Social Study (शासन प्रणाली र संविधान)',
        lessonsCount: 24,
        duration: '13 hrs',
        description: 'Constitution of Nepal 2072, Civil Service Act, Public Charter & Good Governance.',
      },
      {
        title: 'Paper 3: Office Procedure, Tippan, Accounting & Applied Maths',
        lessonsCount: 20,
        duration: '10 hrs',
        description: 'Official letter/tippani drafting, government accounting basics, and PSC math.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Downloadable 1st, 2nd & 3rd Paper Nepali PDF Handbooks',
      '94 Recorded HD Video Lectures & Solved Past Sets',
      'Constitution of Nepal 2072 Article-Wise Mind Maps',
      'Lifetime Access inside NagrikSewa Citizen Dashboard',
    ]),
    isFeatured: true,
    showOnHome: true,
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: 'loksewa-computer-operator-psc',
    categorySlug: 'loksewa-psc',
    code: 'PSC-204',
    instructorName: 'Er. Prakash Bhandari',
    levelLabel: 'Computer Operator',
    durationLabel: '12 Weeks · Theory + Practical',
    titleEn: 'Lok Sewa Computer Operator & Asst. IT Officer Complete Course',
    titleNe: 'लोक सेवा कम्प्युटर अपरेटर र सह-कम्प्युटर अपरेटर पूर्ण कोर्स',
    summaryEn:
      'Covers PSC MCQ Paper, Practical Skill Test (Word, Excel, PowerPoint, Access, HTML) and English/Nepali Preeti/Unicode Typing.',
    summaryNe:
      'लोक सेवा वस्तुगत (MCQ) र प्रयोगात्मक परीक्षा (Word, Excel, PowerPoint, Access, HTML र टाइपिङ) पूर्ण तयारी।',
    descriptionEn:
      'Built in the exact structure of Loksewa Computer Academy standards: master both Objective MCQ theory and Practical Lab tasks required to pass federal and provincial Lok Sewa Computer Operator exams.',
    descriptionNe:
      'संघ र प्रदेश लोक सेवा कम्प्युटर अपरेटर परीक्षाका वस्तुगत तथा प्रयोगात्मक दुवै चरण उत्तीर्ण गर्ने पूर्ण प्याकेज।',
    priceNpr: 1299,
    originalPriceNpr: 2500,
    imageUrl: '/src/assets/images/course_computer_it_1796492624549.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/loksewa-computer-operator-psc',
    subjectsJson: buildSubjects('loksewa-computer-operator-psc', [
      {
        title: 'Computer Fundamentals, Operating System & Hardware Architecture',
        lessonsCount: 16,
        duration: '7 hrs',
        description: 'CPU, Memory hierarchy, Windows/Linux commands, number system conversions.',
      },
      {
        title: 'MS Word, Excel Formulas, PowerPoint & MS Access Practical',
        lessonsCount: 26,
        duration: '14 hrs',
        description: 'Mail merge, table formatting, VLOOKUP/IF, database queries & presentation tasks.',
      },
      {
        title: 'Nepali Unicode / Preeti & English Speed Typing Drills',
        lessonsCount: 12,
        duration: '5 hrs',
        description: 'Practical formatting & speed accuracy benchmarks used in PSC practical labs.',
      },
      {
        title: 'Networking, Cybersecurity, HTML & Nepal Electronic Transaction Act',
        lessonsCount: 14,
        duration: '6 hrs',
        description: 'OSI model, IP addressing, ETA 2063, ICT Policy 2072 & PSC Model MCQ Sets.',
      },
    ]),
    highlightsJson: JSON.stringify([
      '2,500+ Solved PSC Computer Operator MCQ Bank PDF',
      'Step-by-step Practical Formatting Video Walkthroughs',
      'Electronic Transaction Act & ICT Policy Summary Notes',
    ]),
    isFeatured: true,
    showOnHome: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: 'playgroup-nursery-ukg-early-learning',
    categorySlug: 'playgroup-class-5',
    code: 'SCH-001',
    instructorName: 'Prativa Maharjan (Montessori Educator)',
    levelLabel: 'Play Group – UKG',
    durationLabel: 'Full Academic Year',
    titleEn: 'Play Group, Nursery, LKG & UKG Joyful Learning Bundle',
    titleNe: 'प्ले ग्रुप, नर्सरी, एलकेजी र युकेजी रमाइलो सिकाइ प्याकेज',
    summaryEn:
      'Montessori phonics, Nepali Barakhari (क ख ग), number counting, rhymes, and printable PDF tracing workbooks for young children.',
    summaryNe:
      'मन्टेसरी फोनिस्क, नेपाली क ख ग बाराखरी, अङ्क गणना, बालगीत र प्रिन्ट गर्न मिल्ने PDF अभ्यास पुस्तिका।',
    descriptionEn:
      'Thoughtfully crafted for early learners in Nepal across Play Group, Nursery, LKG, and UKG. Parents get printable tracing PDF sheets alongside cheerful bilingual animated audio-visual lessons.',
    descriptionNe:
      'नेपालका प्ले ग्रुप, नर्सरी, LKG र UKG का बालबालिकाका लागि अक्षर लेखन PDF वर्कशीट र रमाइलो भिडियो सिकाइ।',
    priceNpr: 699,
    originalPriceNpr: 1200,
    imageUrl: '/src/assets/images/course_school_k12_1796492625008.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/playgroup-nursery-ukg-early-learning',
    subjectsJson: buildSubjects('playgroup-nursery-ukg-early-learning', [
      {
        title: 'English Phonics, Alphabet Tracing & Early Sight Words',
        lessonsCount: 20,
        duration: '6 hrs',
        description: 'A-Z letter sounds, phonics blending, cursive pre-writing & picture vocabulary.',
      },
      {
        title: 'Nepali Swar & Vyanjan Varna (अ आ इ ई र क ख ग लेखन अभ्यास)',
        lessonsCount: 18,
        duration: '5.5 hrs',
        description: 'Nepali alphabet recognition, matra words, rhymes & printable Devanagari sheets.',
      },
      {
        title: 'Early Numbers, Shapes, Colors & Addition Fun (१–१०० गणित)',
        lessonsCount: 16,
        duration: '5 hrs',
        description: 'Counting 1-100, Nepali Devanagari numerals, basic patterns & simple addition.',
      },
      {
        title: 'My World, Animals, Good Habits & Creative Drawing PDF Kit',
        lessonsCount: 12,
        duration: '4 hrs',
        description: 'Fruits, vegetables, Nepali festivals, hygiene habits & coloring printables.',
      },
    ]),
    highlightsJson: JSON.stringify([
      '60+ Printable PDF Alphabet & Number Tracing Sheets',
      'Bilingual English & Nepali Barakhari Video Lessons',
      'Safe Screen-Time Guided Parent Worksheets',
    ]),
    isFeatured: true,
    showOnHome: true,
    isActive: true,
    sortOrder: 3,
  },
  {
    slug: 'class-1-to-5-primary-all-subjects',
    categorySlug: 'playgroup-class-5',
    code: 'SCH-105',
    instructorName: 'Ramesh Pokhrel & Primary Team',
    levelLabel: 'Class 1 to Class 5',
    durationLabel: 'Annual CDC Curriculum',
    titleEn: 'Class 1 to Class 5 Primary All-Subjects Package (CDC Nepal)',
    titleNe: 'कक्षा १ देखि कक्षा ५ सम्म सम्पूर्ण विषय प्याकेज (CDC नेपाल)',
    summaryEn:
      'Complete subject-wise explanation videos & homework PDF guides for English, Hamro Nepali, Primary Maths, Science & Hamro Serophero.',
    summaryNe:
      'कक्षा १–५ का अंग्रेजी, हाम्रो नेपाली, गणित, विज्ञान र हाम्रो सेरोफेरो विषयका पाठ, अभ्यास र PDF समाधान।',
    descriptionEn:
      'Aligned with Nepal Curriculum Development Centre (CDC) textbooks for Grades 1, 2, 3, 4, and 5. Helps students build rock-solid fundamentals in English grammar, Nepali reading, arithmetic, science, and social studies.',
    descriptionNe:
      'नेपाल सरकार पाठ्यक्रम विकास केन्द्र (CDC) अनुसार कक्षा १ देखि ५ सम्मका सम्पूर्ण विषयको सजिलो भिडियो र नोट।',
    priceNpr: 999,
    originalPriceNpr: 1800,
    imageUrl: '/src/assets/images/course_school_k12_1796492625008.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/class-1-to-5-primary-all-subjects',
    subjectsJson: buildSubjects('class-1-to-5-primary-all-subjects', [
      {
        title: 'Compulsory English & Creative Grammar (Class 1–5)',
        lessonsCount: 30,
        duration: '12 hrs',
        description: 'Reading comprehension, tenses, vocabulary, essay & story writing.',
      },
      {
        title: 'Hamro Nepali & Vyakaran (नेपाली भाषा र व्याकरण)',
        lessonsCount: 28,
        duration: '11 hrs',
        description: 'Nepali path summary, Shabda-Bhandar, Anuchhed lekhan & grammar.',
      },
      {
        title: 'Primary Mathematics (Fractions, Geometry, Word Problems)',
        lessonsCount: 35,
        duration: '15 hrs',
        description: 'Step-by-step arithmetic, unitary method, Nepali currency & measurements.',
      },
      {
        title: 'Science, Environment & Hamro Serophero (हाम्रो सेरोफेरो)',
        lessonsCount: 24,
        duration: '9 hrs',
        description: 'Living beings, nutrition, local heritage, civic manners & basic science.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Covers All CDC Nepal Subjects from Grade 1 to Grade 5',
      'Chapter Exercise Solution PDFs for Every Lesson',
      'Term Exam Revision Question Papers Included',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 4,
  },
  {
    slug: 'class-6-8-ble-foundation',
    categorySlug: 'class-6-10-see',
    code: 'SCH-608',
    instructorName: 'Dipendra Basnet & BLE Faculty',
    levelLabel: 'Class 6 – 8 (BLE)',
    durationLabel: 'Annual BLE Prep',
    titleEn: 'Class 6, 7 & 8 BLE Foundation Mastery (All Major Subjects)',
    titleNe: 'कक्षा ६, ७ र ८ (BLE) आधारभूत पूर्ण तयारी कोर्स',
    summaryEn:
      'Maths, Science, Compulsory English, Nepali, Social Studies & Computer Science for Municipal Basic Level Examination (BLE Grade 8).',
    summaryNe:
      'आधारभूत तह (कक्षा ८ BLE) लक्षित गणित, विज्ञान, अंग्रेजी, नेपाली, सामाजिक र कम्प्युटर विषयको सम्पूर्ण तयारी।',
    descriptionEn:
      'Prepares middle school students thoroughly for Grade 6–7 school finals and Grade 8 Municipal Basic Level Examination (BLE) with solved model question banks and clear concept videos.',
    descriptionNe:
      'कक्षा ६, ७ र कक्षा ८ को नगरस्तरीय आधारभूत तह परीक्षा (BLE) का लागि सम्पूर्ण विषयका नमूना प्रश्नपत्र र भिडियो पाठ।',
    priceNpr: 1199,
    originalPriceNpr: 2200,
    imageUrl: '/src/assets/images/course_school_k12_1796492625008.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/class-6-8-ble-foundation',
    subjectsJson: buildSubjects('class-6-8-ble-foundation', [
      {
        title: 'Mathematics (Algebra, Geometry, Mensuration & Sets)',
        lessonsCount: 34,
        duration: '16 hrs',
        description: 'Complete CDC Grade 6-8 maths theorem proofs and solved board exercises.',
      },
      {
        title: 'Science & Technology (Physics, Chemistry & Biology Basics)',
        lessonsCount: 30,
        duration: '14 hrs',
        description: 'Force, light, atomic structure, plant cells, and practical diagrams.',
      },
      {
        title: 'Compulsory English & Nepali Grammar Mastery',
        lessonsCount: 24,
        duration: '10 hrs',
        description: 'Active/Passive, Reported speech, Byakaran, Sandhi, Samas & essays.',
      },
      {
        title: 'Social Studies & Computer Science (QBASIC & HTML Intro)',
        lessonsCount: 22,
        duration: '9 hrs',
        description: 'Nepal geography, civic rights, QBASIC programming & number systems.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Municipal BLE Grade 8 Past & Model Question Sets PDF',
      'Step-by-Step Algebra & Geometry Theorem Tutorials',
      'QBASIC & Number System Practical Exercises',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 5,
  },
  {
    slug: 'class-9-10-see-complete-package',
    categorySlug: 'class-6-10-see',
    code: 'SEE-100',
    instructorName: 'Er. Nabin Rajbhandari & SEE Team',
    levelLabel: 'Class 9 – 10 (SEE)',
    durationLabel: '10 Months · SEE Board',
    titleEn: 'Class 9 & 10 SEE Distinction Package (All Subjects + Opt. Maths)',
    titleNe: 'कक्षा ९ र १० SEE विशेष प्याकेज (अनिवार्य + ऐच्छिक गणित सहित)',
    summaryEn:
      'Complete SEE preparation across Compulsory Maths, Optional Maths, Science, English, Nepali, Social, Accountancy & Computer.',
    summaryNe:
      'SEE परीक्षामा A+ ग्रेडका लागि अनिवार्य गणित, ऐच्छिक गणित, विज्ञान, अंग्रेजी, नेपाली, सामाजिक र लेखा/कम्प्युटर।',
    descriptionEn:
      'Nepal’s all-in-one Class 9 and Class 10 SEE exam mastery suite. Follows updated CDC specification grids (75-mark theory + internal assessment guides) with 10-Set solved PDF books for all 7 provinces.',
    descriptionNe:
      'नयाँ SEE विशिष्टीकरण तालिका (CDC Grid) अनुसार ७ वटै प्रदेशका प्रश्नपत्र हल सहित कक्षा ९ र १० को पूर्ण तयारी प्याकेज।',
    priceNpr: 1599,
    originalPriceNpr: 3200,
    imageUrl: '/src/assets/images/course_school_k12_1796492625008.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/class-9-10-see-complete-package',
    subjectsJson: buildSubjects('class-9-10-see-complete-package', [
      {
        title: 'Compulsory Mathematics (Compound Interest, Circle Theorems, Statistics)',
        lessonsCount: 40,
        duration: '20 hrs',
        description: 'Every CDC unit covered with 4-mark & 5-mark SEE creative problem solving.',
      },
      {
        title: 'Optional Mathematics (Trigonometry, Vectors, Transformation & Matrix)',
        lessonsCount: 36,
        duration: '18 hrs',
        description: 'Functions, polynomials, coordinate geometry & proof strategies for A+.',
      },
      {
        title: 'Science & Technology (Mechanics, Organic Chem, Genetics, Astronomy)',
        lessonsCount: 38,
        duration: '19 hrs',
        description: 'Numerical formulas, balanced chemical reactions & labelled bio diagrams.',
      },
      {
        title: 'English, Nepali & Social Studies (SEE Specification Grid Guide)',
        lessonsCount: 30,
        duration: '13 hrs',
        description: 'Free writing, critical analysis, map drawing of Nepal & grammar rules.',
      },
      {
        title: 'Computer Science (DBMS, QBASIC File Handling, C Programming)',
        lessonsCount: 20,
        duration: '9 hrs',
        description: 'Modular QBASIC programs, C language loops & networking MCQs.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'All 7 Provinces SEE 10-Set Solved Model Papers PDF',
      'Formula Pocket Book PDF for Maths, Opt. Maths & Science',
      'QBASIC & C Programming Practical Code Sheets',
    ]),
    isFeatured: true,
    showOnHome: true,
    isActive: true,
    sortOrder: 6,
  },
  {
    slug: 'class-11-12-neb-science-complete',
    categorySlug: 'class-11-12-neb',
    code: 'NEB-SCI',
    instructorName: 'Dr. Binod Khanal & Senior Faculty',
    levelLabel: 'Class 11–12 Science',
    durationLabel: 'Full +2 NEB Board',
    titleEn: 'Class 11 & 12 NEB Science Master Pack (Physics, Chem, Bio, Math)',
    titleNe: 'कक्षा ११ र १२ (+२ NEB) विज्ञान पूर्ण प्याकेज (भौतिक, रसायन, जीव र गणित)',
    summaryEn:
      'In-depth NEB Class 11 & 12 Science lectures, derivations, organic mechanisms, numerical banks & old-is-gold PDF solutions.',
    summaryNe:
      'NEB कक्षा ११ र १२ विज्ञान संकायका भौतिक, रसायन, जीवविज्ञान, गणित र कम्प्युटर विषयका पूर्ण नोट र कक्षा।',
    descriptionEn:
      'Builds board exam excellence in NEB Class 11 & 12 Science while laying a strong foundation for IOE Engineering and CEE Medical entrances.',
    descriptionNe:
      'NEB +2 विज्ञान बोर्ड परीक्षा तथा IOE/CEE प्रवेश परीक्षाको बलियो आधार तयार पार्ने सम्पूर्ण विषयको कोर्स।',
    priceNpr: 1999,
    originalPriceNpr: 3800,
    imageUrl: '/src/assets/images/academy_hero_nepal_1796492623982.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/class-11-12-neb-science-complete',
    subjectsJson: buildSubjects('class-11-12-neb-science-complete', [
      {
        title: 'Physics (Mechanics, Thermodynamics, Wave Optics, Electricity & Modern)',
        lessonsCount: 44,
        duration: '24 hrs',
        description: 'All NEB 5-mark & 8-mark derivations, Kirchhoff laws, and numerical sets.',
      },
      {
        title: 'Chemistry (Physical, Organic Name Reactions & Volumetric Analysis)',
        lessonsCount: 42,
        duration: '22 hrs',
        description: 'Haloalkanes, alcohols, aldehydes, thermodynamics & chemical kinetics.',
      },
      {
        title: 'Mathematics (Calculus, Vectors, Conic Sections & Linear Programming)',
        lessonsCount: 38,
        duration: '20 hrs',
        description: 'Derivatives, integration, differential equations, binomial theorem & matrices.',
      },
      {
        title: 'Biology (Botany & Zoology) & NEB Computer Science (C / SQL / PHP)',
        lessonsCount: 34,
        duration: '16 hrs',
        description: 'Anatomy, genetics, plant physiology plus Grade 12 C pointers & SQL.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'NEB Past 10 Years Old-is-Gold Chapter Solutions PDF',
      'Physics & Chemistry Complete Formula & Reaction Handbook',
      'Includes Compulsory English & Nepali Grammar Prep',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 7,
  },
  {
    slug: 'class-11-12-neb-management-pack',
    categorySlug: 'class-11-12-neb',
    code: 'NEB-MGT',
    instructorName: 'CA Sarita Gautam',
    levelLabel: 'Class 11–12 Management',
    durationLabel: 'Full +2 NEB Board',
    titleEn: 'Class 11 & 12 NEB Management Complete (Accountancy, Eco, Business)',
    titleNe: 'कक्षा ११ र १२ (+२ NEB) व्यवस्थापन पूर्ण प्याकेज (लेखा, अर्थशास्त्र, व्यवसाय)',
    summaryEn:
      'Principles of Accounting, Micro/Macro Economics of Nepal, Business Studies, Business Maths & Computer Science.',
    summaryNe:
      'लेखाशास्त्र, नेपालको अर्थशास्त्र, व्यवसाय अध्ययन, व्यावसायिक गणित र अंग्रेजी विषयका पूर्ण भिडियो र PDF समाधान।',
    descriptionEn:
      'Tailored for NEB +2 Management & Commerce students across Nepal. Includes NFRS-aligned final accounts, cost sheet numericals, economics graphs, and case studies.',
    descriptionNe:
      'NFRS प्रणाली अनुसार फाइनल अकाउन्ट, कस्ट सिट, अर्थशास्त्रका ग्राफ र सम्पूर्ण बोर्ड प्रश्न समाधान सहित।',
    priceNpr: 1699,
    originalPriceNpr: 3000,
    imageUrl: '/src/assets/images/academy_hero_nepal_1796492623982.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/class-11-12-neb-management-pack',
    subjectsJson: buildSubjects('class-11-12-neb-management-pack', [
      {
        title: 'Accountancy (Journal, NFRS Final Accounts, Cash Flow & Cost Sheet)',
        lessonsCount: 38,
        duration: '20 hrs',
        description: 'Step-by-step worksheet, issue of shares, cash flow statement & FIFO/LIFO.',
      },
      {
        title: 'Economics (Demand/Supply, National Income, Banking & Nepal Trade)',
        lessonsCount: 30,
        duration: '14 hrs',
        description: 'Clean graphical explanations, elasticity, fiscal policy & Nepal economic plan.',
      },
      {
        title: 'Business Studies, Finance & Entrepreneurship',
        lessonsCount: 24,
        duration: '10 hrs',
        description: 'Management principles, organizational structure, HR & Nepali corporate laws.',
      },
      {
        title: 'Business Mathematics & Compulsory English/Nepali',
        lessonsCount: 26,
        duration: '11 hrs',
        description: 'Time value of money, annuity, matrices, calculus & report writing.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'NFRS Format Accountancy Solved Workbook PDF',
      'NEB Grade 11 & 12 Model Question Paper Pack',
      'Clear Case-Study Writing Templates',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 8,
  },
  {
    slug: 'generative-ai-prompt-engineering-nepal',
    categorySlug: 'ai-training',
    code: 'AI-301',
    instructorName: 'Er. Aashish Devkota (AI Architect)',
    levelLabel: 'Beginner to Pro',
    durationLabel: '8 Weeks · Practical Labs',
    titleEn: 'Generative AI, ChatGPT & Prompt Engineering for Career & Business',
    titleNe: 'जेनेरेटिभ एआई, ChatGPT र प्रम्प्ट इन्जिनियरिङ व्यावसायिक तालिम',
    summaryEn:
      'Master ChatGPT, Gemini, AI study assistants, Nepali/English office automation, Excel AI formulas, and custom AI agents.',
    summaryNe:
      'ChatGPT, Gemini, एआई अफिस अटोमेसन, एक्सेल एआई र व्यवसाय प्रवर्द्धनका लागि व्यावहारिक एआई तालिम।',
    descriptionEn:
      'Learn how to harness modern AI tools productively for education, freelancing, digital marketing, software development, and Nepali office documentation without needing prior coding experience.',
    descriptionNe:
      'कोडिङ अनुभव बिना नै अध्ययन, कार्यालय काम, डिजिटल मार्केटिङ र फ्रिल्यान्सिङमा एआईको दक्ष प्रयोग सिक्नुहोस्।',
    priceNpr: 1799,
    originalPriceNpr: 3500,
    imageUrl: '/src/assets/images/course_ai_training_1796492624839.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/generative-ai-prompt-engineering-nepal',
    subjectsJson: buildSubjects('generative-ai-prompt-engineering-nepal', [
      {
        title: 'How Large Language Models Work & Prompt Engineering Frameworks',
        lessonsCount: 14,
        duration: '6 hrs',
        description: 'Zero-shot, few-shot, chain-of-thought prompting & structured JSON output.',
      },
      {
        title: 'AI for Students, Researchers & Lok Sewa Study Summaries',
        lessonsCount: 12,
        duration: '5 hrs',
        description: 'Summarizing textbooks/PDFs accurately, generating mock quizzes & citations.',
      },
      {
        title: 'AI for Office Productivity, Excel Formulas & Bilingual Drafting',
        lessonsCount: 16,
        duration: '7 hrs',
        description: 'Automating reports, Nepali-English official letters, slides & data sheets.',
      },
      {
        title: 'AI Image Generation, Content Creation & No-Code Workflows',
        lessonsCount: 14,
        duration: '6 hrs',
        description: 'Marketing visuals, video scripts, ethical AI practices & freelancing gigs.',
      },
    ]),
    highlightsJson: JSON.stringify([
      '200+ Copy-Paste Prompt Templates PDF Library',
      'Practical Office & Study Automation Case Studies',
      'Course Completion Certificate from NagrikSewa Academy',
    ]),
    isFeatured: true,
    showOnHome: true,
    isActive: true,
    sortOrder: 9,
  },
  {
    slug: 'python-data-science-machine-learning',
    categorySlug: 'ai-training',
    code: 'AI-402',
    instructorName: 'Er. Anjali Adhikari (ML Engineer)',
    levelLabel: 'Intermediate · Coding',
    durationLabel: '14 Weeks · Capstone',
    titleEn: 'Python Programming, Data Science & Practical Machine Learning',
    titleNe: 'पाइथन प्रोग्रामिङ, डेटा साइन्स र मेसिन लर्निङ पूर्ण कोर्स',
    summaryEn:
      'Start from Python basics to Pandas, NumPy, Matplotlib, Scikit-Learn ML models, and deploying your first AI API.',
    summaryNe:
      'पाइथन आधारभूत देखि डेटा विश्लेषण (Pandas), मेसिन लर्निङ र एआई मोडेल निर्माणसम्मको पूर्ण तालिम।',
    descriptionEn:
      'A project-driven technical training program taking learners from Python syntax all the way to supervised/unsupervised Machine Learning algorithms and real-world prediction models.',
    descriptionNe:
      'प्रोजेक्टमा आधारित पाइथन, डेटा विश्लेषण र मेसिन लर्निङको पूर्ण प्राविधिक तालिम कोर्स।',
    priceNpr: 2499,
    originalPriceNpr: 4500,
    imageUrl: '/src/assets/images/course_ai_training_1796492624839.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/python-data-science-machine-learning',
    subjectsJson: buildSubjects('python-data-science-machine-learning', [
      {
        title: 'Python Core, Functions, OOP & File Handling',
        lessonsCount: 22,
        duration: '10 hrs',
        description: 'Variables, loops, lists, dictionaries, classes & virtual environments.',
      },
      {
        title: 'Data Wrangling & Visualization (NumPy, Pandas, Matplotlib)',
        lessonsCount: 20,
        duration: '9 hrs',
        description: 'Cleaning CSV/Excel datasets, statistical summaries & interactive charts.',
      },
      {
        title: 'Machine Learning Algorithms (Regression, Trees, Classification)',
        lessonsCount: 24,
        duration: '12 hrs',
        description: 'Train/test split, cross-validation, Scikit-Learn pipelines & metrics.',
      },
      {
        title: 'Intro to Neural Networks & Deploying an AI Web Endpoint',
        lessonsCount: 14,
        duration: '6 hrs',
        description: 'Hands-on capstone project predicting Nepali housing & market trends.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Downloadable Python Cheat-Sheet & ML Algorithms PDF',
      '3 Real-World Nepali Dataset Capstone Projects',
      'Source Code Notebooks & Assignment Walkthroughs',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 10,
  },
  {
    slug: 'diploma-computer-operator-ms-office',
    categorySlug: 'computer-courses',
    code: 'CMP-101',
    instructorName: 'Subash Karki (Senior IT Trainer)',
    levelLabel: 'Beginner · Job Ready',
    durationLabel: '3 Months · 12 Weeks',
    titleEn: 'Diploma in Computer Application & MS Office Mastery (With Nepali Typing)',
    titleNe: 'कम्प्युटर डिप्लोमा र MS Office पूर्ण तालिम (नेपाली टाइपिङ सहित)',
    summaryEn:
      'Basic Computer, Windows, MS Word, Excel (Formulas & Pivot), PowerPoint, Email/Internet & Nepali Preeti + Unicode Typing.',
    summaryNe:
      'कम्प्युटर बेसिक, MS Word, Excel (फर्मुला), PowerPoint, इन्टरनेट र नेपाली प्रिति/युनिकोड टाइपिङ तालिम।',
    descriptionEn:
      'Essential job-ready computer diploma course for students, office staff, cooperatives, and business owners in Nepal. Master official Nepali & English documentation cleanly.',
    descriptionNe:
      'नेपालका सरकारी, निजी कार्यालय र सहकारीमा काम गर्न आवश्यक सम्पूर्ण कम्प्युटर सीप र टाइपिङ तालिम।',
    priceNpr: 999,
    originalPriceNpr: 2000,
    imageUrl: '/src/assets/images/course_computer_it_1796492624549.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/diploma-computer-operator-ms-office',
    subjectsJson: buildSubjects('diploma-computer-operator-ms-office', [
      {
        title: 'Computer Fundamentals, Hardware & Windows File Management',
        lessonsCount: 12,
        duration: '4 hrs',
        description: 'Operating systems, shortcut keys, PDF printing & antivirus safety.',
      },
      {
        title: 'MS Word: Official Letters, Tables, CV & Report Formatting',
        lessonsCount: 18,
        duration: '7 hrs',
        description: 'Page margins, headers/footers, mail merge & Nepali Nibedan layout.',
      },
      {
        title: 'MS Excel: Billing Sheets, Salary Payroll, VLOOKUP & Charts',
        lessonsCount: 24,
        duration: '10 hrs',
        description: 'SUMIF, COUNTIF, IF conditions, Pivot tables & printable ledger design.',
      },
      {
        title: 'PowerPoint Presentations, Internet Tools & Preeti/Unicode Typing',
        lessonsCount: 16,
        duration: '6 hrs',
        description: 'Slide transitions, Gmail attachments, online forms & Nepali typing drills.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Keyboard Shortcut & Excel Formula Handbook PDF',
      'Nepali Preeti Layout & Romanized Unicode Guide PDF',
      'Practical Office Document Templates Included',
    ]),
    isFeatured: true,
    showOnHome: true,
    isActive: true,
    sortOrder: 11,
  },
  {
    slug: 'graphic-design-video-editing-mastery',
    categorySlug: 'computer-courses',
    code: 'CMP-205',
    instructorName: 'Rojina Tamang (Creative Director)',
    levelLabel: 'Creative & Freelance',
    durationLabel: '10 Weeks · Portfolio',
    titleEn: 'Graphic Design, Photoshop, Illustrator & Video Editing Mastery',
    titleNe: 'ग्राफिक डिजाइन (Photoshop/Illustrator) र भिडियो एडिटिङ कोर्स',
    summaryEn:
      'Design social media flyers, flex banners, brand logos, YouTube thumbnails & professional Reels/Vlogs for Nepali agencies & freelancers.',
    summaryNe:
      'फोटोशप, इलस्ट्रेटर, ब्यानर/लोगो डिजाइन, थम्बनेल र युट्युब/रिल्स भिडियो एडिटिङ व्यावसायिक तालिम।',
    descriptionEn:
      'Step-by-step creative studio training covering print and digital design sizes, Devanagari typography pairing, color grading, and fast social video editing.',
    descriptionNe:
      'प्रिन्ट तथा डिजिटल मिडिया ब्यानर, नेपाली फन्ट प्रयोग, लोगो र प्रोफेसनल भिडियो एडिटिङ सिक्नुहोस्।',
    priceNpr: 1599,
    originalPriceNpr: 3000,
    imageUrl: '/src/assets/images/course_computer_it_1796492624549.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/graphic-design-video-editing-mastery',
    subjectsJson: buildSubjects('graphic-design-video-editing-mastery', [
      {
        title: 'Design Principles, Color Theory & Nepali Typography Pairing',
        lessonsCount: 10,
        duration: '4 hrs',
        description: 'Visual hierarchy, grid systems & balancing English + Devanagari fonts.',
      },
      {
        title: 'Adobe Photoshop: Social Media Posts, Retouching & Flex Banners',
        lessonsCount: 22,
        duration: '10 hrs',
        description: 'Layer masks, pen tool cutouts, poster lighting & print CMYK export.',
      },
      {
        title: 'Adobe Illustrator: Vector Logos, Business Cards & Packaging',
        lessonsCount: 18,
        duration: '8 hrs',
        description: 'Beziertooth paths, brand identity kits & SVG/PDF print files.',
      },
      {
        title: 'Premiere Pro & CapCut Pro Video Editing & Motion Graphics',
        lessonsCount: 20,
        duration: '9 hrs',
        description: 'Timeline cuts, audio ducking, bilingual captions & reels export.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Print Sizes, DPI & Brand Design Checklist PDF',
      '15+ Real Agency Poster & Video Edit Assignments',
      'Freelancing Pricing Guide for Nepal & Upwork',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 12,
  },
  {
    slug: 'fullstack-web-development-react-node',
    categorySlug: 'computer-courses',
    code: 'CMP-310',
    instructorName: 'Er. Bishal Pandey (Senior Full-Stack Eng)',
    levelLabel: 'Developer Track',
    durationLabel: '16 Weeks · Code Labs',
    titleEn: 'Full-Stack Web Development (HTML, CSS, JavaScript, React & Node)',
    titleNe: 'फुल-स्ट्याक वेब डेभलपमेन्ट (HTML, CSS, JS, React र Node)',
    summaryEn:
      'Build modern responsive websites, e-commerce apps, REST APIs & deploy live projects with TypeScript, React, Tailwind & PostgreSQL.',
    summaryNe:
      'आधुनिक वेबसाइट, ई-कमर्स एप्लिकेसन र API निर्माणका लागि HTML, CSS, JavaScript, React र Node को पूर्ण तालिम।',
    descriptionEn:
      'Industry-aligned coding bootcamp for Nepali IT students (BSc CSIT, BIT, BCA, BIM) and career switchers aiming for software engineering jobs or remote contracts.',
    descriptionNe:
      'BSc CSIT, BCA, BIT विद्यार्थी तथा सफ्टवेयर करिअर बनाउन चाहनेका लागि व्यावहारिक प्रोजेक्ट सहितको कोडिङ कोर्स।',
    priceNpr: 2499,
    originalPriceNpr: 4800,
    imageUrl: '/src/assets/images/course_computer_it_1796492624549.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/fullstack-web-development-react-node',
    subjectsJson: buildSubjects('fullstack-web-development-react-node', [
      {
        title: 'HTML5, Modern Flexbox/Grid & Tailwind CSS Responsive UI',
        lessonsCount: 22,
        duration: '10 hrs',
        description: 'Semantic layouts, mobile-first grids, cards & accessible components.',
      },
      {
        title: 'JavaScript (ES6+), DOM & TypeScript Fundamentals',
        lessonsCount: 26,
        duration: '13 hrs',
        description: 'Async/await, fetch APIs, array methods & strict type safety.',
      },
      {
        title: 'React Hooks, Routing, State Context & Production UI',
        lessonsCount: 28,
        duration: '15 hrs',
        description: 'Custom hooks, forms validation, cart state & multi-page architecture.',
      },
      {
        title: 'Node.js, Express REST APIs, PostgreSQL & Cloud Deployment',
        lessonsCount: 24,
        duration: '13 hrs',
        description: 'Database schemas, JWT auth, file uploads & production server setup.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Web Developer Roadmap & Interview Question Bank PDF',
      'Full Git & Deployment Checklist Included',
      'Build Portfolio + E-Commerce Project from Scratch',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 13,
  },
  {
    slug: 'tally-prime-vat-practical-accounting',
    categorySlug: 'computer-courses',
    code: 'CMP-150',
    instructorName: 'Bibek Thapa (Tax & Account Advisor)',
    levelLabel: 'Accounting & Tax',
    durationLabel: '8 Weeks · Practical',
    titleEn: 'Tally Prime, Nepal VAT Billing & Practical Accounting',
    titleNe: 'ट्याली प्राइम (Tally Prime), VAT बिलिङ र व्यावहारिक लेखा तालिम',
    summaryEn:
      'Company creation, voucher entry, inventory stock, Nepal 13% VAT calculation, TDS, IRD E-Filing workflow & balance sheet reporting.',
    summaryNe:
      'कम्पनी क्रिएसन, भौचर इन्ट्री, स्टक व्यवस्थापन, १३% भ्याट (VAT), TDS र IRD E-Filing व्यावहारिक तालिम।',
    descriptionEn:
      'Essential course for accountants, store managers, MBS/BBS graduates, and business owners working with Nepal IRD tax rules and Tally Prime software.',
    descriptionNe:
      'BBS/MBS विद्यार्थी र पसल/कम्पनीका लेखापालका लागि नेपालको कर नियम र Tally Prime सफ्टवेयर तालिम।',
    priceNpr: 1199,
    originalPriceNpr: 2200,
    imageUrl: '/src/assets/images/course_computer_it_1796492624549.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/tally-prime-vat-practical-accounting',
    subjectsJson: buildSubjects('tally-prime-vat-practical-accounting', [
      {
        title: 'Practical Accounting Principles & Nepali Fiscal Year Setup',
        lessonsCount: 12,
        duration: '5 hrs',
        description: 'Company setup (Shrawan-Ashadh), ledger groups & opening balances.',
      },
      {
        title: 'Day-to-Day Vouchers, Banking & Inventory Stock Management',
        lessonsCount: 18,
        duration: '8 hrs',
        description: 'Purchase, sales, debit/credit notes, godown stock & bank reconciliation.',
      },
      {
        title: 'Nepal 13% VAT, TDS Deductions & IRD Annex Preparation',
        lessonsCount: 14,
        duration: '6 hrs',
        description: 'Monthly/trimester VAT return summary, TDS rates & D-01/D-03 prep.',
      },
      {
        title: 'Trial Balance, P&L Statement, Balance Sheet & Audit Export',
        lessonsCount: 10,
        duration: '4 hrs',
        description: 'Exporting audit-ready PDF & Excel statements for Nepali CA reviews.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'Nepal TDS Rates & VAT Filing Quick Guide PDF',
      'Sample Company Backup Practice Files',
      'Practical Ledger Checklist for Retail & Trading Firms',
    ]),
    isFeatured: false,
    showOnHome: false,
    isActive: true,
    sortOrder: 14,
  },
  {
    slug: 'nepal-banking-rbb-nrb-ielts-prep',
    categorySlug: 'banking-language-prep',
    code: 'BNK-201',
    instructorName: 'Nisha Acharya & Language Faculty',
    levelLabel: 'Banking & Global',
    durationLabel: '12 Weeks · Mock Tests',
    titleEn: 'NRB / RBB Banking Preparation & Global English (IELTS/PTE) Dual Track',
    titleNe: 'नेपाल राष्ट्र बैंक / रावा बैंक तयारी र IELTS/PTE दोहोरो प्याकेज',
    summaryEn:
      'Banking level 4/5 assistant syllabus (Monetary Policy, Accounting, Management, Math) plus academic IELTS & PTE test modules.',
    summaryNe:
      'बैंकिङ तह ४ र ५ (मौद्रिक नीति, लेखा, व्यवस्थापन, गणित) सँगै IELTS/PTE परीक्षा तयारीका भिडियो र PDF।',
    descriptionEn:
      'Comprehensive career preparation uniting public sector bank entrance exams (NRB, RBB, NBL, ADBL) with high-band international language mastery.',
    descriptionNe:
      'नेपालका सरकारी बैंक परीक्षा र उच्च ब्यान्ड स्कोर सहितको IELTS/PTE भाषा तयारीका लागि उत्तम कोर्स।',
    priceNpr: 1499,
    originalPriceNpr: 2800,
    imageUrl: '/src/assets/images/academy_hero_nepal_1796492623982.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    pdfUrl: '/api/academy/syllabus-pdf/nepal-banking-rbb-nrb-ielts-prep',
    subjectsJson: buildSubjects('nepal-banking-rbb-nrb-ielts-prep', [
      {
        title: 'NRB Act 2058, BAFIA 2073 & Nepal Monetary Policy Highlights',
        lessonsCount: 20,
        duration: '9 hrs',
        description: 'Core banking regulations, CRR/SLR, digital payments & NRB directives.',
      },
      {
        title: 'Banking Mathematics, Accounting Ratios & Management Essay Writing',
        lessonsCount: 22,
        duration: '10 hrs',
        description: 'Financial ratios, interest formulas & 10-mark structured answer templates.',
      },
      {
        title: 'IELTS & PTE Academic Listening, Reading & Writing Task 1/2',
        lessonsCount: 24,
        duration: '11 hrs',
        description: 'Band 7.5+ essay structures, describe-image fluency & reading skimming.',
      },
      {
        title: 'Mock Bank Viva Interview & IELTS Cue-Card Speaking Practice',
        lessonsCount: 12,
        duration: '5 hrs',
        description: 'Real interview panel questions & structured cue-card response frameworks.',
      },
    ]),
    highlightsJson: JSON.stringify([
      'BAFIA 2073 & Banking Formula Summary PDF',
      '25+ IELTS Writing Band 8 Sample Essays PDF',
      'Full Banking Past Written Question Archive',
    ]),
    isFeatured: false,
    showOnHome: true,
    isActive: true,
    sortOrder: 15,
  },
];
