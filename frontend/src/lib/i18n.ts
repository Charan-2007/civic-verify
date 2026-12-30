import type { LangCode } from "@/types/api";

export interface UiStrings {
  bcp47: string;
  nativeName: string;
  headline: string;
  subtitle: string;
  placeholder: string;
  verify: string;
  clear: string;
  shortcutHint: string;
  quotaLabel: (remaining: number, total: number) => string;
  howWeVerifyTitle: string;
  steps: [string, string, string, string];
  coverageTitle: string;
  coverageBody: (docCount: number | null) => string;
  samplesLabel: string;
  sampleBadges: {
    verified: string;
    amended: string;
    insufficient_evidence: string;
  };
  recentTitle: string;
  clearHistory: string;
  loadingPhases: [string, string, string];
  loadingSlowNote: string;
  statusLabels: {
    verified: string;
    amended: string;
    insufficient_evidence: string;
  };
  cached: string;
  nextStepTitle: string;
  sourcesTitle: string;
  activeLabel: string;
  supersededLabel: string;
  amendedTimelineTitle: string;
  oldRuleLabel: string;
  newRuleLabel: string;
  noEvidenceTitle: string;
  noEvidenceSearched: (q: string) => string;
  noEvidenceAdvice: string;
  copyAnswer: string;
  copied: string;
  share: string;
  shared: string;
  print: string;
  followUpsTitle: string;
  traceLabel: string;
  retry: string;
  errorTitle: string;
  rateLimitTitle: (total: number) => string;
  offlineTitle: string;
  offlineBody: string;
  serverErrorBody: string;
  evidenceTitle: string;
  originalQuoteLabel: string;
  copyQuote: string;
  prevCitation: string;
  nextCitation: string;
  closePanel: string;
  clauseLabel: string;
  pageLabel: string;
  effectiveLabel: string;
  supersededNote: string;
  allClausesLabel: string;
}

export const UI_STRINGS: Record<LangCode, UiStrings> = {
  EN: {
    bcp47: "en",
    nativeName: "EN",
    headline: "Ask about civic rules. See the proof.",
    subtitle: "Answers come only from the loaded municipal circulars.",
    placeholder: "Ask about property tax, borewell permits, or municipal rules...",
    verify: "Verify",
    clear: "Clear",
    shortcutHint: "Ctrl+Enter to send · / to focus · Repeats are free",
    quotaLabel: (r, t) => `${r}/${t} left today`,
    howWeVerifyTitle: "How we verify",
    steps: ["Find clause", "Check amendments", "Match quote", "Answer or refuse"],
    coverageTitle: "Coverage",
    coverageBody: (n) =>
      n != null
        ? `Property Tax & Water/Borewell Licensing · ${n} demo circular${n === 1 ? "" : "s"} loaded`
        : "Property Tax & Water/Borewell Licensing · Demo circulars loaded",
    samplesLabel: "Try an example",
    sampleBadges: {
      verified: "Verified",
      amended: "Amended",
      insufficient_evidence: "No Evidence",
    },
    recentTitle: "Recent questions",
    clearHistory: "Clear history",
    loadingPhases: ["Searching circulars", "Checking amendments", "Verifying quotes"],
    loadingSlowNote: "Still checking the loaded circulars. Thanks for waiting.",
    statusLabels: {
      verified: "Verified",
      amended: "Amended · Check Date",
      insufficient_evidence: "Insufficient Evidence",
    },
    cached: "Cached",
    nextStepTitle: "What you should do next",
    sourcesTitle: "Source clauses",
    activeLabel: "Active",
    supersededLabel: "Superseded",
    amendedTimelineTitle: "Rule change timeline",
    oldRuleLabel: "Superseded rule",
    newRuleLabel: "Current active rule",
    noEvidenceTitle: "No matching circular rule found",
    noEvidenceSearched: (q) => `We searched the loaded circulars for “${q}”.`,
    noEvidenceAdvice:
      "Try rephrasing with property tax, borewell permits, or rainwater harvesting terms, or contact your local municipal ward office for official guidance.",
    copyAnswer: "Copy",
    copied: "Copied",
    share: "Share",
    shared: "Link copied",
    print: "Print",
    followUpsTitle: "Follow-up questions",
    traceLabel: "Verification trace",
    retry: "Retry",
    errorTitle: "Could not verify right now",
    rateLimitTitle: (t) => `Daily limit reached (0/${t} left)`,
    offlineTitle: "You appear to be offline",
    offlineBody: "Check your internet connection and retry. Cached answers remain available in Recent questions.",
    serverErrorBody: "The verification server ran into an issue. Please try again in a moment.",
    evidenceTitle: "Source Evidence",
    originalQuoteLabel: "Exact quote (original wording)",
    copyQuote: "Copy quote",
    prevCitation: "Previous citation",
    nextCitation: "Next citation",
    closePanel: "Close evidence panel",
    clauseLabel: "Clause",
    pageLabel: "Page",
    effectiveLabel: "Effective",
    supersededNote:
      "This circular has been superseded by a newer amendment. Shown strictly for comparison.",
    allClausesLabel: "All cited clauses",
  },
  TE: {
    bcp47: "te",
    nativeName: "తెలుగు",
    headline: "మునిసిపల్ నియమాలు అడగండి. ఆధారాలు చూడండి.",
    subtitle: "సమాధానాలు కేవలం లోడ్ చేసిన మునిసిపల్ సర్క్యులర్ల నుండే వస్తాయి.",
    placeholder: "ఆస్తి పన్ను, బోర్‌వెల్ అనుమతులు లేదా మునిసిపల్ నియమాల గురించి అడగండి...",
    verify: "నిర్ధారించు",
    clear: "తొలగించు",
    shortcutHint: "Ctrl+Enter పంపండి · / ఫోకస్ · పునరావృతాలు ఉచితం",
    quotaLabel: (r, t) => `ఈరోజు ${r}/${t} మిగిలాయి`,
    howWeVerifyTitle: "ధృవీకరణ విధానం",
    steps: ["క్లాజ్ గుర్తింపు", "సవరణల తనిఖీ", "ఉల్లేఖన సరిపోలిక", "సమాధానం / నిరాకరణ"],
    coverageTitle: "కవరేజీ",
    coverageBody: (n) =>
      n != null
        ? `ఆస్తి పన్ను & నీరు/బోర్‌వెల్ లైసెన్సింగ్ · ${n} డెమో సర్క్యులర్లు లోడ్ చేయబడ్డాయి`
        : "ఆస్తి పన్ను & నీరు/బోర్‌వెల్ లైసెన్సింగ్ · డెమో సర్క్యులర్లు లోడ్ చేయబడ్డాయి",
    samplesLabel: "ఉదాహరణను ప్రయత్నించండి",
    sampleBadges: {
      verified: "నిర్ధారించబడింది",
      amended: "సవరించబడింది",
      insufficient_evidence: "ఆధారాలు లేవు",
    },
    recentTitle: "ఇటీవలి ప్రశ్నలు",
    clearHistory: "చరిత్రను తొలగించు",
    loadingPhases: ["సర్క్యులర్లు వెతుకుతోంది", "సవరణలు తనిఖీ చేస్తోంది", "ఉల్లేఖనలను నిర్ధారిస్తోంది"],
    loadingSlowNote: "ఇంకా సర్క్యులర్లను తనిఖీ చేస్తోంది. దయచేసి వేచి ఉండండి.",
    statusLabels: {
      verified: "నిర్ధారించబడింది",
      amended: "సవరించబడింది · తేదీ చూడండి",
      insufficient_evidence: "తగిన ఆధారాలు లేవు",
    },
    cached: "క్యాష్",
    nextStepTitle: "మీరు తదుపరి చేయాల్సినది",
    sourcesTitle: "ఆధార క్లాజులు",
    activeLabel: "అమలులో ఉంది",
    supersededLabel: "రద్దు చేయబడింది",
    amendedTimelineTitle: "నియమ మార్పు క్రమం",
    oldRuleLabel: "పాత నియమం",
    newRuleLabel: "ప్రస్తుత నియమం",
    noEvidenceTitle: "సరిపోయే సర్క్యులర్ నియమం కనుగొనబడలేదు",
    noEvidenceSearched: (q) => `లోడ్ చేసిన సర్క్యులర్లలో “${q}” కోసం వెతికాము.`,
    noEvidenceAdvice:
      "ఆస్తి పన్ను, బోర్‌వెల్ అనుమతి లేదా వర్షపు నీటి సంరక్షణ పదాలతో మళ్లీ అడగండి, లేదా మీ స్థానిక మునిసిపల్ వార్డ్ కార్యాలయాన్ని సంప్రదించండి.",
    copyAnswer: "కాపీ",
    copied: "కాపీ అయింది",
    share: "షేర్",
    shared: "లింక్ కాపీ అయింది",
    print: "ప్రింట్",
    followUpsTitle: "తదుపరి ప్రశ్నలు",
    traceLabel: "ధృవీకరణ వివరాలు",
    retry: "మళ్లీ ప్రయత్నించండి",
    errorTitle: "ప్రస్తుతం నిర్ధారించలేకపోయాము",
    rateLimitTitle: (t) => `రోజువారీ పరిమితి ముగిసింది (0/${t} మిగిలాయి)`,
    offlineTitle: "మీరు ఆఫ్‌లైన్‌లో ఉన్నట్లు ఉన్నారు",
    offlineBody: "ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
    serverErrorBody: "సర్వర్‌లో సమస్య ఎదురైంది. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
    evidenceTitle: "మూల ఆధారం",
    originalQuoteLabel: "ఖచ్చితమైన ఉల్లేఖనం (మూల భాషలో)",
    copyQuote: "ఉల్లేఖనం కాపీ",
    prevCitation: "మునుపటి ఆధారం",
    nextCitation: "తదుపరి ఆధారం",
    closePanel: "ప్యానెల్ మూసివేయి",
    clauseLabel: "క్లాజ్",
    pageLabel: "పేజీ",
    effectiveLabel: "అమలు తేదీ",
    supersededNote: "ఈ సర్క్యులర్ కొత్త సవరణతో మార్చబడింది. పోలిక కోసం మాత్రమే చూపబడింది.",
    allClausesLabel: "అన్ని ఉల్లేఖిత క్లాజులు",
  },
  HI: {
    bcp47: "hi",
    nativeName: "हिन्दी",
    headline: "नगर निगम नियम पूछें। प्रमाण देखें।",
    subtitle: "उत्तर केवल लोड किए गए आधिकारिक परिपत्रों से आते हैं।",
    placeholder: "संपत्ति कर, बोरवेल परमिट या नगर निगम नियमों के बारे में पूछें...",
    verify: "सत्यापित करें",
    clear: "साफ़ करें",
    shortcutHint: "Ctrl+Enter भेजें · / फ़ोकस · दोहराए प्रश्न मुफ़्त",
    quotaLabel: (r, t) => `आज ${r}/${t} शेष`,
    howWeVerifyTitle: "हम कैसे सत्यापित करते हैं",
    steps: ["खंड खोजें", "संशोधन जांचें", "उद्धरण मिलाएं", "उत्तर या अस्वीकृति"],
    coverageTitle: "कवरेज",
    coverageBody: (n) =>
      n != null
        ? `संपत्ति कर एवं जल/बोरवेल लाइसेंसिंग · ${n} डेमो परिपत्र लोड किए गए`
        : "संपत्ति कर एवं जल/बोरवेल लाइसेंसिंग · डेमो परिपत्र लोड किए गए",
    samplesLabel: "एक उदाहरण आज़माएं",
    sampleBadges: {
      verified: "सत्यापित",
      amended: "संशोधित",
      insufficient_evidence: "अपर्याप्त साक्ष्य",
    },
    recentTitle: "हाल के प्रश्न",
    clearHistory: "इतिहास साफ़ करें",
    loadingPhases: ["परिपत्र खोज रहे हैं", "संशोधन जांच रहे हैं", "उद्धरण सत्यापित कर रहे हैं"],
    loadingSlowNote: "परिपत्र अभी जांचे जा रहे हैं। कृपया प्रतीक्षा करें।",
    statusLabels: {
      verified: "सत्यापित",
      amended: "संशोधित · तिथि जांचें",
      insufficient_evidence: "अपर्याप्त साक्ष्य",
    },
    cached: "कैश्ड",
    nextStepTitle: "आपको आगे क्या करना चाहिए",
    sourcesTitle: "स्रोत खंड",
    activeLabel: "सक्रिय",
    supersededLabel: "प्रतिस्थापित",
    amendedTimelineTitle: "नियम परिवर्तन क्रम",
    oldRuleLabel: "पुराना नियम",
    newRuleLabel: "वर्तमान सक्रिय नियम",
    noEvidenceTitle: "कोई मेल खाने वाला परिपत्र नियम नहीं मिला",
    noEvidenceSearched: (q) => `हमने लोड किए गए परिपत्रों में “${q}” खोजा।`,
    noEvidenceAdvice:
      "संपत्ति कर, बोरवेल परमिट या वर्षा जल संचयन शब्दों के साथ पुनः पूछें, या अपने स्थानीय नगर निगम वार्ड कार्यालय से संपर्क करें।",
    copyAnswer: "कॉपी",
    copied: "कॉपी हुआ",
    share: "शेयर",
    shared: "लिंक कॉपी हुआ",
    print: "प्रिंट",
    followUpsTitle: "अनुवर्ती प्रश्न",
    traceLabel: "सत्यापन विवरण",
    retry: "पुनः प्रयास करें",
    errorTitle: "अभी सत्यापित नहीं हो सका",
    rateLimitTitle: (t) => `दैनिक सीमा समाप्त (0/${t} शेष)`,
    offlineTitle: "आप ऑफ़लाइन प्रतीत होते हैं",
    offlineBody: "अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।",
    serverErrorBody: "सर्वर में समस्या आई। कृपया थोड़ी देर में पुनः प्रयास करें।",
    evidenceTitle: "स्रोत प्रमाण",
    originalQuoteLabel: "सटीक उद्धरण (मूल भाषा में)",
    copyQuote: "उद्धरण कॉपी",
    prevCitation: "पिछला उद्धरण",
    nextCitation: "अगला उद्धरण",
    closePanel: "पैनल बंद करें",
    clauseLabel: "खंड",
    pageLabel: "पृष्ठ",
    effectiveLabel: "प्रभावी तिथि",
    supersededNote: "यह परिपत्र नए संशोधन द्वारा प्रतिस्थापित हो चुका है। केवल तुलना के लिए दिखाया गया है।",
    allClausesLabel: "सभी उद्धृत खंड",
  },
  TA: {
    bcp47: "ta",
    nativeName: "தமிழ்",
    headline: "நகராட்சி விதிகளைக் கேளுங்கள். ஆதாரத்தைப் பாருங்கள்.",
    subtitle: "பதில்கள் ஏற்றப்பட்ட நகராட்சி சுற்றறிக்கைகளிலிருந்து மட்டுமே வருகின்றன.",
    placeholder: "சொத்து வரி, ஆழ்துளை கிணறு அனுமதி அல்லது விதிகள் பற்றி கேளுங்கள்...",
    verify: "சரிபார்க்கவும்",
    clear: "அழிக்கவும்",
    shortcutHint: "Ctrl+Enter அனுப்ப · / கவனம் · மறுகேள்விகள் இலவசம்",
    quotaLabel: (r, t) => `இன்று ${r}/${t} மீதம்`,
    howWeVerifyTitle: "சரிபார்க்கும் முறை",
    steps: ["பிரிவைக் கண்டறி", "திருத்தத்தைச் சரிபார்", "மேற்கோளைப் பொருத்து", "பதில் அல்லது மறுப்பு"],
    coverageTitle: "உள்ளடக்கம்",
    coverageBody: (n) =>
      n != null
        ? `சொத்து வரி & நீர்/ஆழ்துளை கிணறு உரிமம் · ${n} மாதிரி சுற்றறிக்கைகள்`
        : "சொத்து வரி & நீர்/ஆழ்துளை கிணறு உரிமம் · மாதிரி சுற்றறிக்கைகள்",
    samplesLabel: "உதாரணத்தை முயற்சிக்கவும்",
    sampleBadges: {
      verified: "சரிபார்க்கப்பட்டது",
      amended: "திருத்தப்பட்டது",
      insufficient_evidence: "ஆதாரமில்லை",
    },
    recentTitle: "சமீபத்திய கேள்விகள்",
    clearHistory: "வரலாற்றை அழி",
    loadingPhases: ["சுற்றறிக்கைகளைத் தேடுகிறது", "திருத்தங்களைச் சரிபார்க்கிறது", "மேற்கோள்களை உறுதிப்படுத்துகிறது"],
    loadingSlowNote: "சுற்றறிக்கைகள் இன்னும் சரிபார்க்கப்படுகின்றன. காத்திருக்கவும்.",
    statusLabels: {
      verified: "சரிபார்க்கப்பட்டது",
      amended: "திருத்தப்பட்டது · தேதியைப் பார்க்கவும்",
      insufficient_evidence: "போதுமான ஆதாரமில்லை",
    },
    cached: "தற்காலிக சேமிப்பு",
    nextStepTitle: "அடுத்து நீங்கள் செய்ய வேண்டியது",
    sourcesTitle: "மூலப் பிரிவுகள்",
    activeLabel: "நடைமுறையில்",
    supersededLabel: "மாற்றப்பட்டது",
    amendedTimelineTitle: "விதி மாற்றக் காலக்கோடு",
    oldRuleLabel: "பழைய விதி",
    newRuleLabel: "தற்போதைய விதி",
    noEvidenceTitle: "பொருந்தும் சுற்றறிக்கை விதி இல்லை",
    noEvidenceSearched: (q) => `ஏற்றப்பட்ட சுற்றறிக்கைகளில் “${q}” தேடப்பட்டது.`,
    noEvidenceAdvice:
      "சொத்து வரி, ஆழ்துளை கிணறு அனுமதி அல்லது மழைநீர் சேகரிப்பு சொற்களுடன் மீண்டும் கேட்கவும், அல்லது உள்ளூர் நகராட்சி அலுவலகத்தைத் தொடர்பு கொள்ளவும்.",
    copyAnswer: "நகலெடு",
    copied: "நகலெடுக்கப்பட்டது",
    share: "பகிர்",
    shared: "இணைப்பு நகலெடுக்கப்பட்டது",
    print: "அச்சிடு",
    followUpsTitle: "தொடர் கேள்விகள்",
    traceLabel: "சரிபார்ப்பு விவரம்",
    retry: "மீண்டும் முயற்சி",
    errorTitle: "இப்போது சரிபார்க்க முடியவில்லை",
    rateLimitTitle: (t) => `தினசரி வரம்பு முடிந்தது (0/${t} மீதம்)`,
    offlineTitle: "நீங்கள் ஆஃப்லைனில் உள்ளீர்கள்",
    offlineBody: "இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
    serverErrorBody: "சர்வரில் பிழை ஏற்பட்டது. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
    evidenceTitle: "மூல ஆதாரம்",
    originalQuoteLabel: "துல்லியமான மேற்கோள் (மூல மொழியில்)",
    copyQuote: "மேற்கோளை நகலெடு",
    prevCitation: "முந்தைய மேற்கோள்",
    nextCitation: "அடுத்த மேற்கோள்",
    closePanel: "பலகத்தை மூடு",
    clauseLabel: "பிரிவு",
    pageLabel: "பக்கம்",
    effectiveLabel: "நடைமுறை தேதி",
    supersededNote: "இந்த சுற்றறிக்கை புதிய திருத்தத்தால் மாற்றப்பட்டுள்ளது. ஒப்பீட்டிற்காக மட்டுமே.",
    allClausesLabel: "அனைத்து மேற்கோள் பிரிவுகளும்",
  },
  KN: {
    bcp47: "kn",
    nativeName: "ಕನ್ನಡ",
    headline: "ನಗರಸಭೆ ನಿಯಮಗಳನ್ನು ಕೇಳಿ. ಪುರಾವೆ ನೋಡಿ.",
    subtitle: "ಉತ್ತರಗಳು ಲೋಡ್ ಮಾಡಲಾದ ಸುತ್ತೋಲೆಗಳಿಂದ ಮಾತ್ರ ಬರುತ್ತವೆ.",
    placeholder: "ಆಸ್ತಿ ತೆರಿಗೆ, ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಅಥವಾ ನಿಯಮಗಳ ಬಗ್ಗೆ ಕೇಳಿ...",
    verify: "ಪರಿಶೀಲಿಸಿ",
    clear: "ತೆರವುಗೊಳಿಸಿ",
    shortcutHint: "Ctrl+Enter ಕಳುಹಿಸಿ · / ಫೋಕಸ್ · ಪುನರಾವರ್ತನೆ ಉಚಿತ",
    quotaLabel: (r, t) => `ಇಂದು ${r}/${t} ಉಳಿದಿದೆ`,
    howWeVerifyTitle: "ಪರಿಶೀಲಿಸುವ ವಿಧಾನ",
    steps: ["ಷರತ್ತು ಹುಡುಕಿ", "ತಿದ್ದುಪಡಿ ಪರಿಶೀಲಿಸಿ", "ಉಲ್ಲೇಖ ಹೊಂದಿಸಿ", "ಉತ್ತರ ಅಥವಾ ನಿರಾಕರಣೆ"],
    coverageTitle: "ವ್ಯಾಪ್ತಿ",
    coverageBody: (n) =>
      n != null
        ? `ಆಸ್ತಿ ತೆರಿಗೆ ಮತ್ತು ನೀರು/ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ · ${n} ಡೆಮೊ ಸುತ್ತೋಲೆಗಳು`
        : "ಆಸ್ತಿ ತೆರಿಗೆ ಮತ್ತು ನೀರು/ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ · ಡೆಮೊ ಸುತ್ತೋಲೆಗಳು",
    samplesLabel: "ಒಂದು ಉದಾಹರಣೆ ಪ್ರಯತ್ನಿಸಿ",
    sampleBadges: {
      verified: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
      amended: "ತಿದ್ದುಪಡಿ",
      insufficient_evidence: "ಪುರಾವೆಗಳಿಲ್ಲ",
    },
    recentTitle: "ಇತ್ತೀಚಿನ ಪ್ರಶ್ನೆಗಳು",
    clearHistory: "ಇತಿಹಾಸ ಅಳಿಸಿ",
    loadingPhases: ["ಸುತ್ತೋಲೆಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ", "ತಿದ್ದುಪಡಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ", "ಉಲ್ಲೇಖಗಳನ್ನು ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ"],
    loadingSlowNote: "ಸುತ್ತೋಲೆಗಳನ್ನು ಇನ್ನೂ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ. ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ.",
    statusLabels: {
      verified: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
      amended: "ತಿದ್ದುಪಡಿ · ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ",
      insufficient_evidence: "ಸಾಕಷ್ಟು ಪುರಾವೆಗಳಿಲ್ಲ",
    },
    cached: "ಕ್ಯಾಶ್",
    nextStepTitle: "ಮುಂದೆ ನೀವು ಮಾಡಬೇಕಾದ್ದು",
    sourcesTitle: "ಮೂಲ ಷರತ್ತುಗಳು",
    activeLabel: "ಸಕ್ರಿಯ",
    supersededLabel: "ರದ್ದುಗೊಂಡಿದೆ",
    amendedTimelineTitle: "ನಿಯಮ ಬದಲಾವಣೆ ಕ್ರಮ",
    oldRuleLabel: "ಹಳೆಯ ನಿಯಮ",
    newRuleLabel: "ಪ್ರಸ್ತುತ ಸಕ್ರಿಯ ನಿಯಮ",
    noEvidenceTitle: "ಹೊಂದುವ ಸುತ್ತೋಲೆ ನಿಯಮ ಕಂಡುಬಂದಿಲ್ಲ",
    noEvidenceSearched: (q) => `ಲೋಡ್ ಮಾಡಲಾದ ಸುತ್ತೋಲೆಗಳಲ್ಲಿ “${q}” ಗಾಗಿ ಹುಡುಕಲಾಗಿದೆ.`,
    noEvidenceAdvice:
      "ಆಸ್ತಿ ತೆರಿಗೆ, ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಅಥವಾ ಮಳೆನೀರು ಕೊಯ್ಲು ಪದಗಳೊಂದಿಗೆ ಮತ್ತೆ ಕೇಳಿ, ಅಥವಾ ನಿಮ್ಮ ಸ್ಥಳೀಯ ವಾರ್ಡ್ ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    copyAnswer: "ನಕಲಿಸಿ",
    copied: "ನಕಲಿಸಲಾಗಿದೆ",
    share: "ಹಂಚಿರಿ",
    shared: "ಲಿಂಕ್ ನಕಲಿಸಲಾಗಿದೆ",
    print: "ಮುದ್ರಿಸಿ",
    followUpsTitle: "ಮುಂದಿನ ಪ್ರಶ್ನೆಗಳು",
    traceLabel: "ಪರಿಶೀಲನೆ ವಿವರ",
    retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    errorTitle: "ಈಗ ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ",
    rateLimitTitle: (t) => `ದೈನಂದಿನ ಮಿತಿ ಮುಗಿದಿದೆ (0/${t} ಉಳಿದಿದೆ)`,
    offlineTitle: "ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ",
    offlineBody: "ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    serverErrorBody: "ಸರ್ವರ್‌ನಲ್ಲಿ ಸಮಸ್ಯೆ ಉಂಟಾಗಿದೆ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    evidenceTitle: "ಮೂಲ ಪುರಾವೆ",
    originalQuoteLabel: "ನಿಖರ ಉಲ್ಲೇಖ (ಮೂಲ ಭಾಷೆಯಲ್ಲಿ)",
    copyQuote: "ಉಲ್ಲೇಖ ನಕಲಿಸಿ",
    prevCitation: "ಹಿಂದಿನ ಉಲ್ಲೇಖ",
    nextCitation: "ಮುಂದಿನ ಉಲ್ಲೇಖ",
    closePanel: "ಪ್ಯಾನಲ್ ಮುಚ್ಚಿ",
    clauseLabel: "ಷರತ್ತು",
    pageLabel: "ಪುಟ",
    effectiveLabel: "ಜಾರಿ ದಿನಾಂಕ",
    supersededNote: "ಈ ಸುತ್ತೋಲೆಯನ್ನು ಹೊಸ ತಿದ್ದುಪಡಿಯಿಂದ ಬದಲಾಯಿಸಲಾಗಿದೆ. ಹೋಲಿಕೆಗಾಗಿ ಮಾತ್ರ.",
    allClausesLabel: "ಎಲ್ಲಾ ಉಲ್ಲೇಖಿತ ಷರತ್ತುಗಳು",
  },
};
