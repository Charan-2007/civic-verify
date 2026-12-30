import type { LangCode } from "@/types/api";

export interface SpotlightStepCopy {
  target: "composer" | "proof" | "admin";
  title: string;
  body: string;
}

export interface GuideStrings {
  badge: string;
  pickLangTitle: string;
  pickLangSubtitle: string;
  skip: string;
  back: string;
  next: string;
  done: string;
  steps: [SpotlightStepCopy, SpotlightStepCopy, SpotlightStepCopy];
  browseTitle: string;
  browseSubtitle: string;
  circularsTitle: string;
  circularsSubtitle: string;
  effectivePrefix: string;
  circularCountLabel: (count: number) => string;
  guideButton: string;
}

export interface CivicServiceCard {
  id: "property_tax" | "water_borewell" | "rainwater" | "penalties_receipts";
  title: string;
  subtitle: string;
  query: string;
}

export interface LoadedCircularMeta {
  code: string;
  title: string;
  effectiveDate: string;
  status: "active" | "superseded";
  summary: Record<LangCode, string>;
  query: Record<LangCode, string>;
}

export const GUIDE_STRINGS: Record<LangCode, GuideStrings> = {
  EN: {
    badge: "Quick Tour",
    pickLangTitle: "Choose your language",
    pickLangSubtitle: "The app and this quick tour will switch immediately.",
    skip: "Skip",
    back: "Back",
    next: "Next",
    done: "Done",
    guideButton: "Guide",
    browseTitle: "Browse civic services",
    browseSubtitle: "Most searched municipal topics — click to verify the latest active rule.",
    circularsTitle: "Loaded Circulars & Policy Updates",
    circularsSubtitle: "Active amendments automatically supersede older clauses.",
    effectivePrefix: "Effective",
    circularCountLabel: (n) => `${n} loaded`,
    steps: [
      {
        target: "composer",
        title: "Search bar",
        body: "Enter your question here or tap a topic card below.",
      },
      {
        target: "proof",
        title: "Proof tab",
        body: "Check real accuracy & evaluation analysis here.",
      },
      {
        target: "admin",
        title: "Admin tab",
        body: "Admins login here to upload or update circulars.",
      },
    ],
  },
  TE: {
    badge: "త్వరిత టూర్",
    pickLangTitle: "మీ భాషను ఎంచుకోండి",
    pickLangSubtitle: "యాప్ మరియు ఈ గైడ్ వెంటనే ఆ భాషలోకి మారతాయి.",
    skip: "దాటవేయి",
    back: "వెనుకకు",
    next: "తర్వాత",
    done: "పూర్తి",
    guideButton: "గైడ్",
    browseTitle: "పౌర సేవలను బ్రౌజ్ చేయండి",
    browseSubtitle: "ఎక్కువగా వెతికే మునిసిపల్ అంశాలు — తాజా నియమాన్ని చూడటానికి క్లిక్ చేయండి.",
    circularsTitle: "లోడ్ చేసిన సర్క్యులర్లు & విధాన నవీకరణలు",
    circularsSubtitle: "కొత్త సవరణలు పాత నియమాలను స్వయంచాలకంగా రద్దు చేస్తాయి.",
    effectivePrefix: "అమలు తేదీ",
    circularCountLabel: (n) => `${n} లోడ్ చేయబడ్డాయి`,
    steps: [
      {
        target: "composer",
        title: "శోధన బాక్స్",
        body: "మీ ప్రశ్నను ఇక్కడ నమోదు చేయండి లేదా క్రింది కార్డును నొక్కండి.",
      },
      {
        target: "proof",
        title: "Proof ట్యాబ్",
        body: "నిజమైన ఖచ్చితత్వం & మూల్యాంకన విశ్లేషణను ఇక్కడ చూడండి.",
      },
      {
        target: "admin",
        title: "Admin ట్యాబ్",
        body: "సర్క్యులర్లను అప్‌లోడ్ చేయడానికి లేదా నవీకరించడానికి అడ్మిన్‌లు ఇక్కడ లాగిన్ అవుతారు.",
      },
    ],
  },
  HI: {
    badge: "त्वरित टूर",
    pickLangTitle: "अपनी भाषा चुनें",
    pickLangSubtitle: "ऐप और यह गाइड तुरंत चुनी हुई भाषा में बदल जाएंगे।",
    skip: "छोड़ें",
    back: "पीछे",
    next: "आगे",
    done: "पूर्ण",
    guideButton: "गाइड",
    browseTitle: "नागरिक सेवाएं देखें",
    browseSubtitle: "सबसे ज़्यादा खोजे जाने वाले नगर निगम विषय — ताज़ा नियम जानने के लिए क्लिक करें।",
    circularsTitle: "लोड किए गए परिपत्र और नीति अपडेट",
    circularsSubtitle: "नए संशोधन पुराने नियमों को स्वतः बदल देते हैं।",
    effectivePrefix: "प्रभावी तिथि",
    circularCountLabel: (n) => `${n} लोड किए गए`,
    steps: [
      {
        target: "composer",
        title: "खोज बार",
        body: "यहाँ अपना प्रश्न लिखें या नीचे किसी विषय कार्ड पर क्लिक करें।",
      },
      {
        target: "proof",
        title: "Proof टैब",
        body: "यहाँ वास्तविक सटीकता और मूल्यांकन विश्लेषण देखें।",
      },
      {
        target: "admin",
        title: "Admin टैब",
        body: "परिपत्र अपलोड या अपडेट करने के लिए एडमिन यहाँ लॉगिन करते हैं।",
      },
    ],
  },
  TA: {
    badge: "விரைவு சுற்றுலா",
    pickLangTitle: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
    pickLangSubtitle: "செயலியும் இந்த வழிகாட்டியும் உடனே அந்த மொழிக்கு மாறும்.",
    skip: "தவிர்",
    back: "பின்",
    next: "அடுத்து",
    done: "முடிந்தது",
    guideButton: "வழிகாட்டி",
    browseTitle: "குடிமைச் சேவைகள்",
    browseSubtitle: "அதிகம் தேடப்படும் நகராட்சி விதிகள் — சமீபத்திய விதியை அறிய கிளிக் செய்யவும்.",
    circularsTitle: "ஏற்றப்பட்ட சுற்றறிக்கைகள் & புதுப்பிப்புகள்",
    circularsSubtitle: "புதிய திருத்தங்கள் பழைய விதிகளை தானாக மாற்றுகின்றன.",
    effectivePrefix: "நடைமுறைத் தேதி",
    circularCountLabel: (n) => `${n} ஏற்றப்பட்டன`,
    steps: [
      {
        target: "composer",
        title: "தேடல் பெட்டி",
        body: "உங்கள் கேள்வியை இங்கே உள்ளிடவும் அல்லது கீழே உள்ள அட்டையைத் தட்டவும்.",
      },
      {
        target: "proof",
        title: "Proof தாவல்",
        body: "உண்மையான துல்லியம் & மதிப்பீட்டு பகுப்பாய்வை இங்கே பார்க்கவும்.",
      },
      {
        target: "admin",
        title: "Admin தாவல்",
        body: "சுற்றறிக்கைகளை பதிவேற்ற அல்லது புதுப்பிக்க நிர்வாகிகள் இங்கே உள்நுழையவும்.",
      },
    ],
  },
  KN: {
    badge: "ತ್ವರಿತ ಪ್ರವಾಸ",
    pickLangTitle: "ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    pickLangSubtitle: "ಆ್ಯಪ್ ಮತ್ತು ಈ ಮಾರ್ಗದರ್ಶಿ ತಕ್ಷಣ ಆ ಭಾಷೆಗೆ ಬದಲಾಗುತ್ತದೆ.",
    skip: "ಬಿಟ್ಟುಬಿಡಿ",
    back: "ಹಿಂದೆ",
    next: "ಮುಂದೆ",
    done: "ಮುಕ್ತಾಯ",
    guideButton: "ಮಾರ್ಗದರ್ಶಿ",
    browseTitle: "ನಾಗರಿಕ ಸೇವೆಗಳನ್ನು ನೋಡಿ",
    browseSubtitle: "ಹೆಚ್ಚು ಹುಡುಕಲಾಗುವ ಪುರಸಭೆ ವಿಷಯಗಳು — ಇತ್ತೀಚಿನ ನಿಯಮಕ್ಕೆ ಕ್ಲಿಕ್ ಮಾಡಿ.",
    circularsTitle: "ಲೋಡ್ ಮಾಡಲಾದ ಸುತ್ತೋಲೆಗಳು & ನವೀಕರಣಗಳು",
    circularsSubtitle: "ಹೊಸ ತಿದ್ದುಪಡಿಗಳು ಹಳೆಯ ನಿಯಮಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಬದಲಿಸುತ್ತವೆ.",
    effectivePrefix: "ಜಾರಿಯಾದ ದಿನಾಂಕ",
    circularCountLabel: (n) => `${n} ಲೋಡ್ ಆಗಿವೆ`,
    steps: [
      {
        target: "composer",
        title: "ಹುಡುಕಾಟ ಪಟ್ಟಿ",
        body: "ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ವಿಷಯ ಕಾರ್ಡ್ ಒತ್ತಿರಿ.",
      },
      {
        target: "proof",
        title: "Proof ಟ್ಯಾಬ್",
        body: "ನಿಜವಾದ ನಿಖರತೆ ಮತ್ತು ಮೌಲ್ಯಮಾಪನ ವಿಶ್ಲೇಷಣೆಯನ್ನು ಇಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.",
      },
      {
        target: "admin",
        title: "Admin ಟ್ಯಾಬ್",
        body: "ಸುತ್ತೋಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಅಥವಾ ನವೀಕರಿಸಲು ನಿರ್ವಾಹಕರು ಇಲ್ಲಿ ಲಾಗಿನ್ ಆಗುತ್ತಾರೆ.",
      },
    ],
  },
};

export const CIVIC_SERVICES: Record<LangCode, CivicServiceCard[]> = {
  EN: [
    {
      id: "property_tax",
      title: "Property Tax",
      subtitle: "Early-bird rebate, due dates & 2026 changes",
      query: "What is the property tax early-bird rebate and deadline under the 2026 circular?",
    },
    {
      id: "water_borewell",
      title: "Water & Borewell",
      subtitle: "Permit fee, deposit & licensing rules",
      query: "What is the residential borewell permit fee and refundable inspection deposit?",
    },
    {
      id: "rainwater",
      title: "Rainwater Harvesting",
      subtitle: "Plot-size mandate & recharge pit approval",
      query: "When is a rainwater harvesting recharge pit mandatory for a borewell license?",
    },
    {
      id: "penalties_receipts",
      title: "Penalties & Receipts",
      subtitle: "Late fees, illegal drilling fines & receipts",
      query: "What is the property tax late penalty and how do I download digital receipts?",
    },
  ],
  TE: [
    {
      id: "property_tax",
      title: "ఆస్తి పన్ను",
      subtitle: "ముందస్తు చెల్లింపు రాయితీ & 2026 మార్పులు",
      query: "ఆస్తి పన్ను ముందస్తు చెల్లింపు రాయితీ మరియు ఆలస్య జరిమానా ఎంత?",
    },
    {
      id: "water_borewell",
      title: "నీరు & బోర్‌వెల్",
      subtitle: "అనుమతి ఫీజు, డిపాజిట్ & లైసెన్స్ నియమాలు",
      query: "గృహ బోర్‌వెల్ అనుమతి ఫీజు మరియు రిఫండబుల్ డిపాజిట్ ఎంత?",
    },
    {
      id: "rainwater",
      title: "వర్షపు నీటి సంరక్షణ",
      subtitle: "ప్లాట్ పరిమాణం & రీఛార్జ్ పిట్ నియమం",
      query: "బోర్‌వెల్ లైసెన్స్ కోసం వర్షపు నీటి రీఛార్జ్ పిట్ ఎప్పుడు తప్పనిసరి?",
    },
    {
      id: "penalties_receipts",
      title: "జరిమానాలు & రసీదులు",
      subtitle: "ఆలస్య రుసుములు & డిజిటల్ రసీదు డౌన్‌లోడ్",
      query: "ఆస్తి పన్ను ఆలస్య జరిమానా మరియు డిజిటల్ రసీదు ఎలా డౌన్‌లోడ్ చేయాలి?",
    },
  ],
  HI: [
    {
      id: "property_tax",
      title: "संपत्ति कर",
      subtitle: "समय-पूर्व छूट, अंतिम तिथि और 2026 नियम",
      query: "2026 परिपत्र के तहत संपत्ति कर की समय-पूर्व छूट और अंतिम तिथि क्या है?",
    },
    {
      id: "water_borewell",
      title: "जल और बोरवेल",
      subtitle: "परमिट शुल्क, जमा राशि और लाइसेंस नियम",
      query: "आवासीय बोरवेल परमिट शुल्क और रिफंडेबल निरीक्षण जमा राशि कितनी है?",
    },
    {
      id: "rainwater",
      title: "वर्षा जल संचयन",
      subtitle: "प्लॉट आकार नियम और रिचार्ज पिट मंजूरी",
      query: "बोरवेल लाइसेंस के लिए वर्षा जल रिचार्ज पिट कब अनिवार्य है?",
    },
    {
      id: "penalties_receipts",
      title: "जुर्माना और रसीदें",
      subtitle: "विलंब शुल्क और डिजिटल रसीद डाउनलोड",
      query: "संपत्ति कर विलंब जुर्माना कितना है और डिजिटल रसीद कैसे डाउनलोड करें?",
    },
  ],
  TA: [
    {
      id: "property_tax",
      title: "சொத்து வரி",
      subtitle: "முன்கூட்டிய தள்ளுபடி & 2026 மாற்றங்கள்",
      query: "2026 சுற்றறிக்கையின்படி சொத்து வரி முன்கூட்டிய தள்ளுபடி மற்றும் கடைசி தேதி என்ன?",
    },
    {
      id: "water_borewell",
      title: "தண்ணீர் & போர்வெல்",
      subtitle: "அனுமதி கட்டணம் & உரிம விதிகள்",
      query: "குடியிருப்பு போர்வெல் அனுமதி கட்டணம் மற்றும் ஆய்வு வைப்புத்தொகை எவ்வளவு?",
    },
    {
      id: "rainwater",
      title: "மழைநீர் சேகரிப்பு",
      subtitle: "மனை அளவு & உறிஞ்சு குழி கட்டாயம்",
      query: "போர்வெல் உரிமத்திற்கு மழைநீர் சேகரிப்பு குழி எப்போது கட்டாயம்?",
    },
    {
      id: "penalties_receipts",
      title: "அபராதம் & ரசீதுகள்",
      subtitle: "தாமதக் கட்டணம் & டிஜிட்டல் ரசீது",
      query: "சொத்து வரி தாமத அபராதம் என்ன மற்றும் டிஜிட்டல் ரசீதை எப்படி பதிவிறக்குவது?",
    },
  ],
  KN: [
    {
      id: "property_tax",
      title: "ಆಸ್ತಿ ತೆರಿಗೆ",
      subtitle: "ಮುಂಗಡ ರಿಯಾಯಿತಿ & 2026 ಬದಲಾವಣೆಗಳು",
      query: "2026 ಸುತ್ತೋಲೆಯ ಪ್ರಕಾರ ಆಸ್ತಿ ತೆರಿಗೆ ಮುಂಗಡ ರಿಯಾಯಿತಿ ಮತ್ತು ಕೊನೆಯ ದಿನಾಂಕ ಯಾವುದು?",
    },
    {
      id: "water_borewell",
      title: "ನೀರು & ಬೋರ್‌ವೆಲ್",
      subtitle: "ಪರವಾನಗಿ ಶುಲ್ಕ & ಠೇವಣಿ ನಿಯಮಗಳು",
      query: "ವಸತಿ ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಶುಲ್ಕ ಮತ್ತು ತಪಾಸಣಾ ಠೇವಣಿ ಎಷ್ಟು?",
    },
    {
      id: "rainwater",
      title: "ಮಳೆನೀರು ಕೊಯ್ಲು",
      subtitle: "ನಿವೇಶನ ಗಾತ್ರ & ಇಂಗು ಗುಂಡಿ ನಿಯಮ",
      query: "ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿಗೆ ಮಳೆನೀರು ಇಂಗು ಗುಂಡಿ ಯಾವಾಗ ಕಡ್ಡಾಯ?",
    },
    {
      id: "penalties_receipts",
      title: "ದಂಡಗಳು & ರಸೀದಿಗಳು",
      subtitle: "ವಿಳಂಬ ಶುಲ್ಕ & ಡಿಜಿಟಲ್ ರಸೀದಿ ಡೌನ್‌ಲೋಡ್",
      query: "ಆಸ್ತಿ ತೆರಿಗೆ ವಿಳಂಬ ದಂಡ ಎಷ್ಟು ಮತ್ತು ಡಿಜಿಟಲ್ ರಸೀದಿ ಹೇಗೆ ಡೌನ್‌ಲೋಡ್ ಮಾಡುವುದು?",
    },
  ],
};

export const LOADED_CIRCULARS: LoadedCircularMeta[] = [
  {
    code: "MC/PT/2026-03",
    title: "Property Tax Amendment Circular 2026",
    effectiveDate: "2026-04-01",
    status: "active",
    summary: {
      EN: "Revises early-bird rebate to 7.5% and lowers late penalty to 1.5%/mo.",
      TE: "ముందస్తు చెల్లింపు రాయితీని 7.5%కి మరియు ఆలస్య జరిమానాను నెలకు 1.5%కి సవరించింది.",
      HI: "समय-पूर्व छूट को 7.5% और विलंब जुर्माने को 1.5%/माह करता है।",
      TA: "முன்கூட்டிய தள்ளுபடியை 7.5% ஆகவும் தாமத அபராதத்தை 1.5%/மாதம் ஆகவும் மாற்றுகிறது.",
      KN: "ಮುಂಗಡ ರಿಯಾಯಿತಿಯನ್ನು 7.5% ಮತ್ತು ವಿಳಂಬ ದಂಡವನ್ನು 1.5%/ತಿಂಗಳಿಗೆ ಪರಿಷ್ಕರಿಸುತ್ತದೆ.",
    },
    query: {
      EN: "What changed under Property Tax Amendment Circular MC/PT/2026-03?",
      TE: "ఆస్తి పన్ను ముందస్తు చెల్లింపు రాయితీ మరియు ఆలస్య జరిమానా ఎంత?",
      HI: "2026 संपत्ति कर संशोधन परिपत्र के तहत छूट और जुर्माना क्या है?",
      TA: "2026 சொத்து வரி திருத்தச் சுற்றறிக்கையின் தள்ளுபடி மற்றும் அபராதம் என்ன?",
      KN: "2026 ಆಸ್ತಿ ತೆರಿಗೆ ತಿದ್ದುಪಡಿ ಸುತ್ತೋಲೆಯ ರಿಯಾಯಿತಿ ಮತ್ತು ದಂಡ ಎಷ್ಟು?",
    },
  },
  {
    code: "MC/WS/2026-05",
    title: "Borewell Licensing Amendment Circular 2026",
    effectiveDate: "2026-07-01",
    status: "active",
    summary: {
      EN: "Updates residential borewell permit fee to Rs. 3,000 and deposit to Rs. 1,500.",
      TE: "గృహ బోర్‌వెల్ అనుమతి ఫీజు రూ. 3,000 మరియు డిపాజిట్ రూ. 1,500గా సవరించింది.",
      HI: "आवासीय बोरवेल परमिट शुल्क ₹3,000 और जमा राशि ₹1,500 तय करता है।",
      TA: "குடியிருப்பு போர்வெல் கட்டணம் ரூ. 3,000 மற்றும் வைப்புத்தொகை ரூ. 1,500 ஆக மாற்றுகிறது.",
      KN: "ವಸತಿ ಬೋರ್‌ವೆಲ್ ಶುಲ್ಕವನ್ನು ರೂ. 3,000 ಮತ್ತು ಠೇವಣಿಯನ್ನು ರೂ. 1,500ಗೆ ಪರಿಷ್ಕರಿಸುತ್ತದೆ.",
    },
    query: {
      EN: "What is the borewell permit fee under Circular MC/WS/2026-05?",
      TE: "గృహ బోర్‌వెల్ అనుమతి ఫీజు మరియు రిఫండబుల్ డిపాజిట్ ఎంత?",
      HI: "2026 बोरवेल लाइसेंस परिपत्र के अनुसार परमिट शुल्क और जमा राशि कितनी है?",
      TA: "2026 போர்வெல் சுற்றறிக்கையின்படி அனுமதி கட்டணம் எவ்வளவு?",
      KN: "2026 ಬೋರ್‌ವೆಲ್ ಸುತ್ತೋಲೆಯ ಪ್ರಕಾರ ಪರವಾನಗಿ ಶುಲ್ಕ ಎಷ್ಟು?",
    },
  },
  {
    code: "MC/PT/2025-14",
    title: "Municipal Property Tax Circular 2025",
    effectiveDate: "2025-04-01",
    status: "superseded",
    summary: {
      EN: "Prior 5% early-bird rebate and 2%/mo late penalty (amended by 2026-03).",
      TE: "పాత 5% రాయితీ మరియు నెలకు 2% జరిమానా (2026-03 ద్వారా సవరించబడింది).",
      HI: "पुरानी 5% छूट और 2%/माह जुर्माना (2026-03 द्वारा संशोधित)।",
      TA: "முந்தைய 5% தள்ளுபடி மற்றும் 2%/மாதம் அபராதம் (2026-03 ஆல் மாற்றப்பட்டது).",
      KN: "ಹಳೆಯ 5% ರಿಯಾಯಿತಿ ಮತ್ತು 2%/ತಿಂಗಳು ದಂಡ (2026-03 ಮೂಲಕ ತಿದ್ದುಪಡಿ).",
    },
    query: {
      EN: "Compare the superseded 2025 property tax rebate with the active 2026 rule.",
      TE: "2025 మరియు 2026 ఆస్తి పన్ను రాయితీ మధ్య తేడా ఏమిటి?",
      HI: "2025 और 2026 संपत्ति कर छूट में क्या अंतर है?",
      TA: "2025 மற்றும் 2026 சொத்து வரி தள்ளுபடிக்கு இடையேயான மாற்றம் என்ன?",
      KN: "2025 ಮತ್ತು 2026 ಆಸ್ತಿ ತೆರಿಗೆ ರಿಯಾಯಿತಿಯ ನಡುವಿನ ಬದಲಾವಣೆ ಏನು?",
    },
  },
  {
    code: "MC/WS/2025-08",
    title: "Water Supply & Borewell Guidelines 2025",
    effectiveDate: "2025-06-15",
    status: "superseded",
    summary: {
      EN: "Prior Rs. 2,500 permit fee & rainwater harvesting rules (replaced by 2026-05).",
      TE: "పాత రూ. 2,500 ఫీజు & వర్షపు నీటి నియమాలు (2026-05 ద్వారా భర్తీ చేయబడింది).",
      HI: "पुराना ₹2,500 शुल्क और वर्षा जल नियम (2026-05 द्वारा प्रतिस्थापित)।",
      TA: "முந்தைய ரூ. 2,500 கட்டணம் & மழைநீர் விதிகள் (2026-05 ஆல் மாற்றப்பட்டது).",
      KN: "ಹಳೆಯ ರೂ. 2,500 ಶುಲ್ಕ ಮತ್ತು ಮಳೆನೀರು ನಿಯಮಗಳು (2026-05 ಮೂಲಕ ಬದಲಾಯಿಸಲಾಗಿದೆ).",
    },
    query: {
      EN: "What rainwater harvesting rule applies for borewell approval?",
      TE: "బోర్‌వెల్ లైసెన్స్ కోసం వర్షపు నీటి రీఛార్జ్ పిట్ ఎప్పుడు తప్పనిసరి?",
      HI: "बोरवेल मंजूरी के लिए वर्षा जल संचयन का कौन सा नियम लागू होता है?",
      TA: "போர்வெல் அனுமதிக்கு மழைநீர் சேகரிப்பு விதி என்ன?",
      KN: "ಬೋರ್‌ವೆಲ್ ಅನುಮತಿಗೆ ಮಳೆನೀರು ಕೊಯ್ಲು ನಿಯಮ ಏನು?",
    },
  },
];
