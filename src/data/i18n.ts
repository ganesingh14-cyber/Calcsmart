export type LangCode = 'EN' | 'HI' | 'TA' | 'TE';

export interface UIStrings {
  heroTitle: string;
  heroSub: string;
  searchPlaceholder: string;
  popularTitle: string;
  categoriesTitle: string;
  spotlightTitle: string;
  trust1: string;
  trust2: string;
  trust3: string;
  viewAll: string;
}

export const LANG_OPTIONS: { code: LangCode; label: string; native: string }[] = [
  { code: 'EN', label: 'English', native: 'EN' },
  { code: 'HI', label: 'हिन्दी', native: 'HI' },
  { code: 'TA', label: 'தமிழ்', native: 'TA' },
  { code: 'TE', label: 'తెలుగు', native: 'TE' },
];

export const UI_COPY: Record<LangCode, UIStrings> = {
  EN: {
    heroTitle: 'Smart, Fast & Free Calculators Built for India.',
    heroSub: 'Accurate in-browser calculations for Tax, EMI, SIP, Gold, Stamp Duty, and Land Units. Zero sign-ups.',
    searchPlaceholder: 'Search any calculator (e.g., Income Tax FY 26-27, Gold GST, Cent to Sq.ft)...',
    popularTitle: 'Most Popular Calculators',
    categoriesTitle: 'Browse by Category',
    spotlightTitle: 'Built for India — Unique Local Tools',
    trust1: '100% Browser-Based Privacy',
    trust2: 'Updated for FY 2026–27',
    trust3: 'Lakhs & Crores Native Formatting',
    viewAll: 'View all',
  },
  HI: {
    heroTitle: 'भारत के लिए स्मार्ट, तेज़ और मुफ़्त कैलकुलेटर।',
    heroSub: 'इनकम टैक्स, EMI, SIP, गोल्ड GST, स्टांप ड्यूटी और भूमि इकाइयों की सटीक गणना। बिना साइन-अप के।',
    searchPlaceholder: 'कोई भी कैलकुलेटर खोजें (जैसे Income Tax FY 26-27, Gold GST, Bigha)...',
    popularTitle: 'सबसे लोकप्रिय कैलकुलेटर',
    categoriesTitle: 'श्रेणी के अनुसार देखें',
    spotlightTitle: 'भारत के लिए विशेष कैलकुलेटर',
    trust1: '100% ब्राउज़र गोपनीयता',
    trust2: 'FY 2026–27 के लिए अपडेटेड',
    trust3: 'लाख और करोड़ फ़ॉर्मेटिंग',
    viewAll: 'सभी देखें',
  },
  TA: {
    heroTitle: 'இந்தியாவிற்கான ஸ்மார்ட், வேகமான & இலவச கால்குலேட்டர்கள்.',
    heroSub: 'வருமான வரி, EMI, SIP, தங்கம் GST, முத்திரைத்தாள் கட்டணம் & நில அளவு மாற்றம். பதிவு தேவையில்லை.',
    searchPlaceholder: 'கால்குலேட்டரைத் தேடுங்கள் (எ.கா., Income Tax, Gold GST, Cent to Sq.ft)...',
    popularTitle: 'மிகவும் பிரபலமான கால்குலேட்டர்கள்',
    categoriesTitle: 'வகை வாரியாக பார்க்க',
    spotlightTitle: 'இந்தியாவிற்கான சிறப்பு கருவிகள்',
    trust1: '100% உலாவி தனியுரிமை',
    trust2: 'FY 2026–27 புதுப்பிக்கப்பட்டது',
    trust3: 'லட்சம் & கோடி வடிவமைப்பு',
    viewAll: 'அனைத்தையும் காண்க',
  },
  TE: {
    heroTitle: 'భారతదేశం కోసం స్మార్ట్, వేగవంతమైన & ఉచిత కాలిక్యులేటర్లు.',
    heroSub: 'ఆదాయపు పన్ను, EMI, SIP, గోల్డ్ GST, స్టాంప్ డ్యూటీ & భూమి యూనిట్లు. సైన్-అప్ అవసరం లేదు.',
    searchPlaceholder: 'కాలిక్యులేటర్‌ను శోధించండి (ఉదా., Income Tax, Gold GST, Guntha)...',
    popularTitle: 'అత్యంత ప్రజాదరణ పొందిన కాలిక్యులేటర్లు',
    categoriesTitle: 'వర్గం వారీగా చూడండి',
    spotlightTitle: 'భారతదేశం కోసం ప్రత్యేక టూల్స్',
    trust1: '100% బ్రౌజర్ గోప్యత',
    trust2: 'FY 2026–27 కోసం అప్‌డేట్ చేయబడింది',
    trust3: 'లక్షలు & కోట్ల ఫార్మాటింగ్',
    viewAll: 'అన్నీ చూడండి',
  },
};
