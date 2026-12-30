import { Fragment, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSearch,
  Info,
  Quote,
  ShieldBan,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchEvalMetrics } from "@/lib/api";
import { loadUserStats, resetUserStats, type UserSessionStats } from "@/lib/userStats";
import { cn } from "@/lib/utils";
import type { EvalCaseItem, EvalMetrics, LangCode } from "@/types/api";

interface ProofViewProps {
  onNavigateAsk: () => void;
  lang?: LangCode;
}

const PROOF_COPY: Record<
  LangCode,
  {
    backToAsk: string;
    title: string;
    subtitlePrefix: string;
    subtitleSuffix: string;
    tryLiveQuery: string;
    runDate: string;
    questions: string;
    passed: string;
    model: string;
    modeLive: string;
    modeMixed: string;
    modeOffline: string;
    kpi: {
      top3: [string, string];
      faithfulness: [string, string];
      exactQuote: [string, string];
      refusals: [string, string];
    };
    methodTitle: string;
    stepPrefix: string;
    steps: Array<{ title: string; detail: string }>;
  }
> = {
  EN: {
    backToAsk: "Back to Ask",
    title: "Verification Benchmark",
    subtitlePrefix: "Real scores measured by",
    subtitleSuffix: "— including failures.",
    tryLiveQuery: "Try Live Query",
    runDate: "Run date:",
    questions: "Questions:",
    passed: "passed",
    model: "Model:",
    modeLive: "Live Gemini RAG",
    modeMixed: "Mixed mode",
    modeOffline: "Offline keyword baseline",
    kpi: {
      top3: ["Top-3 Retrieval", "Expected source circular retrieved inside top 3 matches."],
      faithfulness: ["Claim Faithfulness", "Verified claims grounded by exact quotes & fake claims rejected."],
      exactQuote: ["Exact Quote Match", "Quotes verified character-for-character inside the PDF clause."],
      refusals: ["Correct Refusals", "Out-of-scope questions safely refused with no fabricated citations."],
    },
    methodTitle: "Verification Method",
    stepPrefix: "Step",
    steps: [
      { title: "Find clause", detail: "Hybrid keyword + vector search over active circulars." },
      { title: "Check amendments", detail: "Pairs amending circulars with superseded targets and skips future-dated rules." },
      { title: "Match quote", detail: "Verifies exact substring quotes AND numeric/keyword claim grounding." },
      { title: "Answer or refuse", detail: "Drops unsupported claims; refuses if the primary claim fails." },
    ],
  },
  TE: {
    backToAsk: "అడగండి పేజీకి తిరిగి",
    title: "ధృవీకరణ బెంచ్‌మార్క్",
    subtitlePrefix: "నిజమైన స్కోర్లు కొలిచినది:",
    subtitleSuffix: "— విఫలమైన కేసులతో సహా.",
    tryLiveQuery: "లైవ్ ప్రశ్న అడగండి",
    runDate: "రన్ తేదీ:",
    questions: "ప్రశ్నలు:",
    passed: "ఉత్తీర్ణత",
    model: "మోడల్:",
    modeLive: "లైవ్ Gemini RAG",
    modeMixed: "మిశ్రమ మోడ్",
    modeOffline: "ఆఫ్‌లైన్ కీవర్డ్ బేస్‌లైన్",
    kpi: {
      top3: ["టాప్-3 శోధన", "టాప్ 3 ఫలితాలలో సరైన సర్క్యులర్ లభ్యమైంది."],
      faithfulness: ["దావా విశ్వసనీయత", "ఖచ్చితమైన ఉల్లేఖనాలతో ధృవీకరించబడిన దావాలు & నకిలీ దావాలు తిరస్కరించబడ్డాయి."],
      exactQuote: ["ఖచ్చితమైన ఉల్లేఖన సరిపోలిక", "PDF నిబంధనలో అక్షరం అక్షరం సరిపోలిన ఉల్లేఖనాలు."],
      refusals: ["సరైన తిరస్కరణలు", "పరిధి బయట ఉన్న ప్రశ్నలకు నకిలీ ఆధారాలు లేకుండా సురక్షితంగా తిరస్కరణ."],
    },
    methodTitle: "ధృవీకరణ విధానం",
    stepPrefix: "దశ",
    steps: [
      { title: "నిబంధనను కనుగొనండి", detail: "సక్రియ సర్క్యులర్‌లలో హైబ్రిడ్ కీవర్డ్ + వెక్టర్ శోధన." },
      { title: "సవరణలను తనిఖీ చేయండి", detail: "సవరణ సర్క్యులర్‌లను పాత వాటితో జతచేస్తుంది; భవిష్యత్ తేదీ నియమాలను దాటవేస్తుంది." },
      { title: "ఉల్లేఖన సరిపోలిక", detail: "ఖచ్చితమైన ఉల్లేఖనాలతో పాటు సంఖ్య/కీవర్డ్ ఆధారాలను ధృవీకరిస్తుంది." },
      { title: "సమాధానం లేదా తిరస్కరణ", detail: "ఆధారం లేని దావాలను తొలగిస్తుంది; ప్రధాన దావా విఫలమైతే తిరస్కరిస్తుంది." },
    ],
  },
  HI: {
    backToAsk: "पूछें पृष्ठ पर वापस",
    title: "सत्यापन बेंचमार्क",
    subtitlePrefix: "द्वारा मापे गए वास्तविक स्कोर:",
    subtitleSuffix: "— विफलताओं सहित।",
    tryLiveQuery: "लाइव प्रश्न पूछें",
    runDate: "रन तिथि:",
    questions: "प्रश्न:",
    passed: "उत्तीर्ण",
    model: "मॉडल:",
    modeLive: "लाइव Gemini RAG",
    modeMixed: "मिश्रित मोड",
    modeOffline: "ऑफ़लाइन कीवर्ड बेसलाइन",
    kpi: {
      top3: ["टॉप-3 पुनर्प्राप्ति", "शीर्ष 3 परिणामों में अपेक्षित स्रोत परिपत्र मिला।"],
      faithfulness: ["दावा विश्वसनीयता", "सटीक उद्धरणों द्वारा प्रमाणित दावे और नकली दावे अस्वीकृत।"],
      exactQuote: ["सटीक उद्धरण मिलान", "PDF खंड में अक्षरशः सत्यापित उद्धरण।"],
      refusals: ["सही अस्वीकृतियाँ", "दायरे से बाहर के प्रश्नों को बिना गढ़े उद्धरणों के सुरक्षित रूप से अस्वीकार किया गया।"],
    },
    methodTitle: "सत्यापन विधि",
    stepPrefix: "चरण",
    steps: [
      { title: "खंड खोजें", detail: "सक्रिय परिपत्रों में हाइब्रिड कीवर्ड + वेक्टर खोज।" },
      { title: "संशोधन जांचें", detail: "संशोधित परिपत्रों को पुराने से जोड़ता है और भविष्य की तिथियों को छोड़ता है।" },
      { title: "उद्धरण मिलान", detail: "सटीक सबस्ट्रिंग उद्धरण और संख्या/कीवर्ड आधार सत्यापित करता है।" },
      { title: "उत्तर या अस्वीकृति", detail: "असमर्थित दावे हटाता है; मुख्य दावा विफल होने पर अस्वीकार करता है।" },
    ],
  },
  TA: {
    backToAsk: "கேள் பக்கத்திற்குத் திரும்பு",
    title: "சரிபார்ப்பு அளவுகோல்",
    subtitlePrefix: "மூலம் அளக்கப்பட்ட உண்மையான மதிப்பெண்கள்:",
    subtitleSuffix: "— தோல்விகள் உட்பட.",
    tryLiveQuery: "நேரலைக் கேள்வி கேளுங்கள்",
    runDate: "இயக்கப்பட்ட தேதி:",
    questions: "கேள்விகள்:",
    passed: "தேர்ச்சி",
    model: "மாதிரி:",
    modeLive: "நேரலை Gemini RAG",
    modeMixed: "கலப்பு முறை",
    modeOffline: "ஆஃப்லைன் முக்கியச்சொல் அடிப்படை",
    kpi: {
      top3: ["முதல்-3 மீட்டெடுப்பு", "முதல் 3 முடிவுகளில் எதிர்பார்க்கப்படும் சுற்றறிக்கை கிடைத்தது."],
      faithfulness: ["கூற்று நம்பகத்தன்மை", "துல்லியமான மேற்கோள்களால் உறுதிப்படுத்தப்பட்ட கூற்றுகள் மற்றும் போலி கூற்றுகள் நிராகரிக்கப்பட்டன."],
      exactQuote: ["துல்லியமான மேற்கோள் பொருத்தம்", "PDF பிரிவில் எழுத்து எழுத்தாக சரிபார்க்கப்பட்ட மேற்கோள்கள்."],
      refusals: ["சரியான மறுப்புகள்", "எல்லைக்கு அப்பாற்பட்ட கேள்விகளுக்கு போலி மேற்கோள்களின்றி பாதுகாப்பான மறுப்பு."],
    },
    methodTitle: "சரிபார்ப்பு முறை",
    stepPrefix: "படி",
    steps: [
      { title: "பிரிவைக் கண்டறி", detail: "நடப்பு சுற்றறிக்கைகளில் கலப்பு முக்கியச்சொல் + வெக்டர் தேடல்." },
      { title: "திருத்தங்களைச் சரிபார்", detail: "திருத்த சுற்றறிக்கைகளை பழையவற்றுடன் இணைக்கிறது; எதிர்கால விதிகளை தவிர்க்கிறது." },
      { title: "மேற்கோள் பொருத்தம்", detail: "துல்லியமான மேற்கோள் மற்றும் எண்/முக்கியச்சொல் ஆதாரத்தை உறுதிப்படுத்துகிறது." },
      { title: "பதில் அல்லது மறுப்பு", detail: "ஆதாரமற்ற கூற்றுகளை நீக்குகிறது; முதன்மைக் கூற்று தோல்வியுற்றால் மறுக்கிறது." },
    ],
  },
  KN: {
    backToAsk: "ಕೇಳಿ ಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
    title: "ಪರಿಶೀಲನಾ ಮಾನದಂಡ",
    subtitlePrefix: "ಮೂಲಕ ಅಳೆಯಲಾದ ನೈಜ ಅಂಕಗಳು:",
    subtitleSuffix: "— ವೈಫಲ್ಯಗಳು ಸೇರಿದಂತೆ.",
    tryLiveQuery: "ಲೈವ್ ಪ್ರಶ್ನೆ ಕೇಳಿ",
    runDate: "ರನ್ ದಿನಾಂಕ:",
    questions: "ಪ್ರಶ್ನೆಗಳು:",
    passed: "ಉತ್ತೀರ್ಣ",
    model: "ಮಾದರಿ:",
    modeLive: "ಲೈವ್ Gemini RAG",
    modeMixed: "ಮಿಶ್ರ ಮೋಡ್",
    modeOffline: "ಆಫ್‌ಲೈನ್ ಕೀವರ್ಡ್ ಬೇಸ್‌ಲೈನ್",
    kpi: {
      top3: ["ಟಾಪ್-3 ಹುಡುಕಾಟ", "ಮೊದಲ 3 ಫಲಿತಾಂಶಗಳಲ್ಲಿ ನಿರೀಕ್ಷಿತ ಮೂಲ ಸುತ್ತೋಲೆ ಲಭ್ಯವಾಯಿತು."],
      faithfulness: ["ಹಕ್ಕು ವಿಶ್ವಾಸಾರ್ಹತೆ", "ನಿಖರವಾದ ಉಲ್ಲೇಖಗಳಿಂದ ದೃಢಪಡಿಸಲಾದ ಹಕ್ಕುಗಳು ಮತ್ತು ನಕಲಿ ಹಕ್ಕುಗಳನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ."],
      exactQuote: ["ನಿಖರ ಉಲ್ಲೇಖ ಹೊಂದಾಣಿಕೆ", "PDF ವಿಭಾಗದಲ್ಲಿ ಅಕ್ಷರಶಃ ಪರಿಶೀಲಿಸಿದ ಉಲ್ಲೇಖಗಳು."],
      refusals: ["ಸರಿಯಾದ ನಿರಾಕರಣೆಗಳು", "ವ್ಯಾಪ್ತಿಯಿಂದ ಹೊರಗಿರುವ ಪ್ರಶ್ನೆಗಳಿಗೆ ಸುಳ್ಳು ಉಲ್ಲೇಖಗಳಿಲ್ಲದೆ ಸುರಕ್ಷಿತ ನಿರಾಕರಣೆ."],
    },
    methodTitle: "ಪರಿಶೀಲನಾ ವಿಧಾನ",
    stepPrefix: "ಹಂತ",
    steps: [
      { title: "ವಿಭಾಗವನ್ನು ಹುಡುಕಿ", detail: "ಸಕ್ರಿಯ ಸುತ್ತೋಲೆಗಳಲ್ಲಿ ಹೈಬ್ರಿಡ್ ಕೀವರ್ಡ್ + ವೆಕ್ಟರ್ ಹುಡುಕಾಟ." },
      { title: "ತಿದ್ದುಪಡಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ", detail: "ತಿದ್ದುಪಡಿ ಸುತ್ತೋಲೆಗಳನ್ನು ಹಳೆಯದರೊಂದಿಗೆ ಜೋಡಿಸುತ್ತದೆ; ಭವಿಷ್ಯದ ನಿಯಮಗಳನ್ನು ಬಿಡುತ್ತದೆ." },
      { title: "ಉಲ್ಲೇಖ ಹೊಂದಾಣಿಕೆ", detail: "ನಿಖರವಾದ ಉಲ್ಲೇಖ ಮತ್ತು ಸಂಖ್ಯೆ/ಕೀವರ್ಡ್ ಆಧಾರವನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ." },
      { title: "ಉತ್ತರ ಅಥವಾ ನಿರಾಕರಣೆ", detail: "ಆಧಾರವಿಲ್ಲದ ಹಕ್ಕುಗಳನ್ನು ತೆಗೆದುಹಾಕುತ್ತದೆ; ಪ್ರಮುಖ ಹಕ್ಕು ವಿಫಲವಾದರೆ ನಿರಾಕರಿಸುತ್ತದೆ." },
    ],
  },
};

type ResultFilter = "all" | "passed" | "failed";
type CategoryFilter =
  | "all"
  | "answerable"
  | "cross_language"
  | "amendment"
  | "no_evidence"
  | "fake_citation";

const METHOD_STEPS = [
  {
    title: "Find clause",
    detail: "Hybrid keyword + vector search over active circulars.",
    icon: FileSearch,
  },
  {
    title: "Check amendments",
    detail: "Pairs amending circulars with superseded targets and skips future-dated rules.",
    icon: AlertTriangle,
  },
  {
    title: "Match quote",
    detail: "Verifies exact substring quotes AND numeric/keyword claim grounding.",
    icon: Quote,
  },
  {
    title: "Answer or refuse",
    detail: "Drops unsupported claims; refuses if the primary claim fails.",
    icon: ShieldCheck,
  },
] as const;

const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: "All",
  answerable: "Answerable",
  cross_language: "Cross-language",
  amendment: "Amendment",
  no_evidence: "No evidence",
  fake_citation: "Fake citation",
};

function formatUpdatedAt(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const SESSION_STATS_COPY: Record<
  LangCode,
  {
    sectionTitle: string;
    sectionSubtitle: string;
    reset: string;
    empty: string;
    asked: string;
    verified: string;
    amended: string;
    refused: string;
    citations: string;
    avgTime: string;
    liveMode: string;
    offlineMode: string;
  }
> = {
  EN: {
    sectionTitle: "Your Session Stats",
    sectionSubtitle: "Live metrics tracked locally on this device.",
    reset: "Reset",
    empty: "Ask a question on the Ask tab to start tracking your live stats.",
    asked: "Questions asked",
    verified: "Verified",
    amended: "Amended",
    refused: "Refused",
    citations: "Quotes cited",
    avgTime: "Avg response",
    liveMode: "Live Gemini",
    offlineMode: "Offline fallback",
  },
  TE: {
    sectionTitle: "మీ సెషన్ గణాంకాలు",
    sectionSubtitle: "ఈ పరికరంలో స్థానికంగా ట్రాక్ చేయబడిన లైవ్ వివరాలు.",
    reset: "రీసెట్",
    empty: "మీ లైవ్ గణాంకాలను చూడటానికి అడగండి ట్యాబ్‌లో ఒక ప్రశ్న అడగండి.",
    asked: "అడిగిన ప్రశ్నలు",
    verified: "ధృవీకరించబడింది",
    amended: "సవరించబడింది",
    refused: "తిరస్కరించబడింది",
    citations: "ఉల్లేఖనలు",
    avgTime: "సగటు సమయం",
    liveMode: "లైవ్ Gemini",
    offlineMode: "ఆఫ్‌లైన్ ఫాల్‌బ్యాక్",
  },
  HI: {
    sectionTitle: "आपके सत्र के आँकड़े",
    sectionSubtitle: "इस डिवाइस पर स्थानीय रूप से ट्रैक किए गए लाइव आँकड़े।",
    reset: "रीसेट",
    empty: "अपने लाइव आँकड़े देखने के लिए पूछें टैब पर कोई प्रश्न पूछें।",
    asked: "पूछे गए प्रश्न",
    verified: "सत्यापित",
    amended: "संशोधित",
    refused: "अस्वीकृत",
    citations: "उद्धरण",
    avgTime: "औसत समय",
    liveMode: "लाइव Gemini",
    offlineMode: "ऑफ़लाइन फ़ॉलबैक",
  },
  TA: {
    sectionTitle: "உங்கள் அமர்வு புள்ளிவிவரங்கள்",
    sectionSubtitle: "இந்தச் சாதனத்தில் உள்ளூரில் கண்காணிக்கப்படும் நேரலை அளவுகள்.",
    reset: "மீட்டமை",
    empty: "உங்கள் நேரலை புள்ளிவிவரங்களைப் பார்க்க கேள் தாவலில் ஒரு கேள்வி கேளுங்கள்.",
    asked: "கேட்கப்பட்ட கேள்விகள்",
    verified: "சரிபார்க்கப்பட்டது",
    amended: "திருத்தப்பட்டது",
    refused: "மறுக்கப்பட்டது",
    citations: "மேற்கோள்கள்",
    avgTime: "சராசரி நேரம்",
    liveMode: "நேரலை Gemini",
    offlineMode: "ஆஃப்லைன் மாற்று",
  },
  KN: {
    sectionTitle: "ನಿಮ್ಮ ಸೆಷನ್ ಅಂಕಿಅಂಶಗಳು",
    sectionSubtitle: "ಈ ಸಾಧನದಲ್ಲಿ ಸ್ಥಳೀಯವಾಗಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಲಾದ ಲೈವ್ ವಿವರಗಳು.",
    reset: "ಮರುಹೊಂದಿಸಿ",
    empty: "ನಿಮ್ಮ ಲೈವ್ ಅಂಕಿಅಂಶಗಳನ್ನು ನೋಡಲು ಕೇಳಿ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಒಂದು ಪ್ರಶ್ನೆ ಕೇಳಿ.",
    asked: "ಕೇಳಿದ ಪ್ರಶ್ನೆಗಳು",
    verified: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
    amended: "ತಿದ್ದುಪಡಿಯಾಗಿದೆ",
    refused: "ನಿರಾಕರಿಸಲಾಗಿದೆ",
    citations: "ಉಲ್ಲೇಖಗಳು",
    avgTime: "ಸರಾಸರಿ ಸಮಯ",
    liveMode: "ಲೈವ್ Gemini",
    offlineMode: "ಆಫ್‌ಲೈನ್ ಪರ್ಯಾಯ",
  },
};

export function ProofView({ onNavigateAsk, lang = "EN" }: ProofViewProps) {
  const pc = PROOF_COPY[lang];
  const sc = SESSION_STATS_COPY[lang];
  const [userStats, setUserStats] = useState<UserSessionStats>(() =>
    typeof window !== "undefined" ? loadUserStats() : {
      totalQuestions: 0,
      verifiedCount: 0,
      amendedCount: 0,
      refusedCount: 0,
      totalCitations: 0,
      totalResponseMs: 0,
      liveCount: 0,
      offlineCount: 0,
    },
  );
  const [metrics, setMetrics] = useState<EvalMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchEvalMetrics()
      .then((data) => {
        if (!cancelled) setMetrics(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load evaluation metrics.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const allCases: EvalCaseItem[] = metrics?.results ?? [];

  const filteredCases = useMemo(() => {
    return allCases.filter((row) => {
      const matchResult =
        resultFilter === "all" ||
        (resultFilter === "passed" && row.passed) ||
        (resultFilter === "failed" && !row.passed);
      const matchCat = categoryFilter === "all" || row.category === categoryFilter;
      return matchResult && matchCat;
    });
  }, [allCases, resultFilter, categoryFilter]);

  const isMeasured = Boolean(metrics && metrics.measured !== false && metrics.total_questions > 0);

  const cards = isMeasured && metrics
    ? [
        {
          label: pc.kpi.top3[0],
          value: metrics.top3_retrieval,
          note: pc.kpi.top3[1],
          icon: FileSearch,
        },
        {
          label: pc.kpi.faithfulness[0],
          value: metrics.claim_faithfulness,
          note: pc.kpi.faithfulness[1],
          icon: CheckCircle2,
        },
        {
          label: pc.kpi.exactQuote[0],
          value: metrics.exact_quote_match,
          note: pc.kpi.exactQuote[1],
          icon: Quote,
        },
        {
          label: pc.kpi.refusals[0],
          value: metrics.correct_refusals ?? null,
          note: pc.kpi.refusals[1],
          icon: ShieldBan,
        },
      ]
    : [];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-9">
      {/* Top heading + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onNavigateAsk}
            className="inline-flex w-fit items-center gap-1 rounded-[var(--radius-control)] text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pc.backToAsk}</span>
          </button>
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground sm:text-[28px]">
            {pc.title}
          </h1>
          <p className="text-[15px] text-muted-foreground">
            {pc.subtitlePrefix} <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px]">backend/eval.py</code> {pc.subtitleSuffix}
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateAsk}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-brand-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>{pc.tryLiveQuery}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--radius-card)] border border-status-superseded-border bg-status-superseded-bg p-4 text-[13px] text-status-superseded"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-[var(--radius-card)] border border-border bg-card p-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-4 h-8 w-20" />
              <Skeleton className="mt-3 h-1.5 w-full" />
              <Skeleton className="mt-3 h-3 w-full" />
            </div>
          ))}
        </div>
      ) : !isMeasured ? (
        <section
          aria-label="Not yet measured"
          className="flex flex-col items-start gap-3 rounded-[var(--radius-card)] border border-border bg-card p-6"
        >
          <div className="flex items-center gap-2 text-[17px] font-semibold text-foreground">
            <Info className="h-5 w-5 text-brand" aria-hidden="true" />
            <span>Not yet measured</span>
          </div>
          <p className="max-w-2xl text-[15px] text-muted-foreground">
            No real evaluation run has been saved yet. Hard-coded scores have been removed. Run{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground">
              python backend/eval.py
            </code>{" "}
            to generate verified results.
          </p>
        </section>
      ) : (
        metrics && (
          <>
            {/* Metadata strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-card)] border border-border bg-card px-4 py-3 text-[13px]">
              <span>
                <strong className="font-medium text-foreground">{pc.runDate}</strong>{" "}
                <span className="tabular-nums text-muted-foreground">
                  {formatUpdatedAt(metrics.updated_at)}
                </span>
              </span>
              <span>
                <strong className="font-medium text-foreground">{pc.questions}</strong>{" "}
                <span className="tabular-nums text-muted-foreground">
                  {metrics.total_questions}
                  {metrics.passed_count != null ? ` (${metrics.passed_count} ${pc.passed})` : ""}
                </span>
              </span>
              {metrics.model && (
                <span>
                  <strong className="font-medium text-foreground">{pc.model}</strong>{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px] text-foreground">
                    {metrics.model}
                  </code>
                </span>
              )}
              {metrics.mode && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium",
                    metrics.mode === "live"
                      ? "border-status-verified-border bg-status-verified-bg text-status-verified"
                      : "border-status-amended-border bg-status-amended-bg text-status-amended",
                  )}
                >
                  {metrics.mode === "live"
                    ? pc.modeLive
                    : metrics.mode === "mixed"
                      ? pc.modeMixed
                      : pc.modeOffline}
                </span>
              )}
            </div>

            {/* 4 KPI cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map((card, i) => {
                const Icon = card.icon;
                const hasVal = typeof card.value === "number";
                const clamped = hasVal ? Math.max(0, Math.min(100, card.value!)) / 100 : 0;
                return (
                  <div
                    key={card.label}
                    className="flex flex-col justify-between rounded-[var(--radius-card)] border border-border bg-card p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-muted-foreground">
                        {card.label}
                      </span>
                      <Icon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    </div>
                    <div className="mt-3 text-[32px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                      {hasVal ? `${card.value!.toFixed(1)}%` : "Not measured"}
                    </div>
                    <div
                      className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      aria-hidden="true"
                    >
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: clamped }}
                        transition={{ duration: 0.4, delay: i * 0.05, ease: [0.23, 1, 0.32, 1] }}
                        style={{ transformOrigin: "left" }}
                        className="h-full w-full rounded-full bg-brand"
                      />
                    </div>
                    <p className="mt-2.5 text-[12px] leading-relaxed text-muted-foreground">
                      {card.note}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Your Session Stats (local browser/device) */}
            <section
              aria-label={sc.sectionTitle}
              className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5"
            >
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    {sc.sectionTitle}
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    {sc.sectionSubtitle}
                  </p>
                </div>
                {userStats.totalQuestions > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      resetUserStats();
                      setUserStats(loadUserStats());
                    }}
                    className="rounded-[var(--radius-control)] border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {sc.reset}
                  </button>
                )}
              </div>

              {userStats.totalQuestions === 0 ? (
                <p className="rounded-[var(--radius-control)] border border-dashed border-border bg-muted/25 px-4 py-5 text-center text-[13px] text-muted-foreground">
                  {sc.empty}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/35 p-3">
                    <span className="text-[11px] font-medium text-muted-foreground">{sc.asked}</span>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-foreground">
                      {userStats.totalQuestions}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/35 p-3">
                    <span className="text-[11px] font-medium text-muted-foreground">{sc.verified} / {sc.amended}</span>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-status-verified">
                      {userStats.verifiedCount} / {userStats.amendedCount}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/35 p-3">
                    <span className="text-[11px] font-medium text-muted-foreground">{sc.refused}</span>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-foreground">
                      {userStats.refusedCount}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/35 p-3">
                    <span className="text-[11px] font-medium text-muted-foreground">{sc.citations}</span>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-foreground">
                      {userStats.totalCitations}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/35 p-3">
                    <span className="text-[11px] font-medium text-muted-foreground">{sc.avgTime}</span>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-foreground">
                      {Math.round(userStats.totalResponseMs / userStats.totalQuestions)}ms
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-muted/35 p-3">
                    <span className="text-[11px] font-medium text-muted-foreground">{sc.liveMode} / {sc.offlineMode}</span>
                    <p className="mt-1 text-[20px] font-semibold tabular-nums text-foreground">
                      {userStats.liveCount} / {userStats.offlineCount}
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* 4-step Method diagram */}
            <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5">
              <h2 className="mb-3.5 text-[15px] font-semibold text-foreground">
                {pc.methodTitle}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {METHOD_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const localizedStep = pc.steps[idx];
                  return (
                    <div
                      key={step.title}
                      className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-border bg-muted/35 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] border border-brand-border bg-brand-muted text-brand">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="text-[12px] font-semibold tabular-nums text-muted-foreground">
                          {pc.stepPrefix} {idx + 1}
                        </span>
                      </div>
                      <h3 className="text-[13px] font-semibold text-foreground">{localizedStep.title}</h3>
                      <p className="text-[12px] leading-relaxed text-muted-foreground">
                        {localizedStep.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Filterable & expandable test case table */}
            {allCases.length > 0 && (
              <section className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
                <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold text-foreground">
                        Per-Question Audit Results
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        Showing {filteredCases.length} of {allCases.length} evaluated cases. Click any row to inspect expected vs actual.
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label="Filter by outcome"
                      className="inline-flex rounded-[var(--radius-control)] border border-border bg-muted/60 p-0.5"
                    >
                      {(["all", "passed", "failed"] as ResultFilter[]).map((key) => {
                        const active = resultFilter === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setResultFilter(key)}
                            className={cn(
                              "min-h-[32px] rounded-[calc(var(--radius-control)-2px)] px-2.5 text-[12px] font-medium capitalize transition-colors",
                              active
                                ? "bg-card text-foreground"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {key}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
                    {(Object.keys(CATEGORY_LABELS) as CategoryFilter[]).map((cat) => {
                      const active = categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setCategoryFilter(cat)}
                          className={cn(
                            "min-h-[32px] rounded-full border px-3 text-[12px] font-medium transition-colors",
                            active
                              ? "border-brand-border bg-brand-muted text-brand"
                              : "border-border bg-background text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {CATEGORY_LABELS[cat]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* F4: Mobile stacked case cards (< md) */}
                <div className="divide-y divide-border md:hidden" aria-label="Evaluation cases mobile">
                  {filteredCases.map((row) => {
                    const open = expandedId === row.id;
                    return (
                      <div key={row.id} className="flex flex-col gap-2 px-4 py-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12px] font-semibold text-muted-foreground">
                              {row.id}
                            </span>
                            <span className="rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                              {row.lang}
                            </span>
                          </div>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                              row.passed
                                ? "border-status-verified-border bg-status-verified-bg text-status-verified"
                                : "border-status-superseded-border bg-status-superseded-bg text-status-superseded",
                            )}
                          >
                            {row.passed ? (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            {row.passed ? "Pass" : "Fail"}
                          </span>
                        </div>
                        <p className="text-[13px] font-medium leading-snug text-foreground">
                          {row.question}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] capitalize text-muted-foreground">
                            {row.category.replace("_", " ")}
                          </span>
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setExpandedId(open ? null : row.id)}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-[var(--radius-control)] border border-border bg-background px-2.5 text-[12px] font-medium text-foreground"
                          >
                            <span>Details</span>
                            {open ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        {open && (
                          <div className="grid grid-cols-1 gap-2 rounded-[var(--radius-control)] bg-muted/35 p-3 text-[12px]">
                            <div>
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Expected
                              </span>
                              <p className="font-mono text-foreground">{row.expected_status}</p>
                            </div>
                            <div>
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Actual
                              </span>
                              <p className="font-mono text-foreground">{row.actual_status}</p>
                            </div>
                            <div>
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Note
                              </span>
                              <p className="text-muted-foreground">{row.note || "—"}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* F6: Desktop table with accessible named Details button */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="px-4 py-2.5 sm:px-5">Case</th>
                        <th className="px-4 py-2.5">Question / Claim</th>
                        <th className="px-4 py-2.5">Category</th>
                        <th className="px-4 py-2.5">Lang</th>
                        <th className="px-4 py-2.5 text-right sm:px-5">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredCases.map((row) => {
                        const open = expandedId === row.id;
                        return (
                          <Fragment key={row.id}>
                            <tr className="transition-colors hover:bg-muted/30">
                              <td className="px-4 py-3 font-mono text-[12px] text-muted-foreground sm:px-5">
                                {row.id}
                              </td>
                              <td className="px-4 py-3 font-medium text-foreground">
                                {row.question}
                              </td>
                              <td className="px-4 py-3 capitalize text-muted-foreground">
                                {row.category.replace("_", " ")}
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">{row.lang}</td>
                              <td className="px-4 py-3 text-right sm:px-5">
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                                      row.passed
                                        ? "border-status-verified-border bg-status-verified-bg text-status-verified"
                                        : "border-status-superseded-border bg-status-superseded-bg text-status-superseded",
                                    )}
                                  >
                                    {row.passed ? (
                                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    ) : (
                                      <XCircle className="h-3 w-3" aria-hidden="true" />
                                    )}
                                    {row.passed ? "Pass" : "Fail"}
                                  </span>
                                  <button
                                    type="button"
                                    aria-expanded={open}
                                    aria-label={`Details for ${row.id}`}
                                    onClick={() => setExpandedId(open ? null : row.id)}
                                    className="inline-flex min-h-[28px] items-center gap-1 rounded-[var(--radius-control)] border border-border bg-background px-2 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    <span>Details</span>
                                    {open ? (
                                      <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                    ) : (
                                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                    )}
                                  </button>
                                </span>
                              </td>
                            </tr>
                            {open && (
                              <tr className="bg-muted/25">
                                <td colSpan={5} className="px-4 py-3 text-[13px] sm:px-5">
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <div>
                                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Expected
                                      </span>
                                      <p className="mt-0.5 font-mono text-[12px] text-foreground">
                                        {row.expected_status}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Actual
                                      </span>
                                      <p className="mt-0.5 font-mono text-[12px] text-foreground">
                                        {row.actual_status}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                        Note
                                      </span>
                                      <p className="mt-0.5 text-[12px] text-muted-foreground">
                                        {row.note || "—"}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Known limitations */}
            <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5">
              <h2 className="mb-2 text-[15px] font-semibold text-foreground">
                Known Limitations
              </h2>
              <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-muted-foreground">
                <li>
                  In offline mode (without <code className="rounded bg-muted px-1 py-0.5 font-mono text-[12px]">GEMINI_API_KEY</code>), cross-language native-script queries (Telugu, Hindi, Tamil, Kannada) cannot match English circular text via keywords alone.
                </li>
                <li>
                  Local ChromaDB vector indexing requires Python 3.13 (currently blocked on Python 3.15.2 due to <code className="rounded bg-muted px-1 py-0.5 font-mono text-[12px]">onnxruntime</code> wheel availability).
                </li>
                <li>
                  The 3 preloaded circulars are synthetic demo documents, not official municipal gazette notifications.
                </li>
              </ul>
            </section>
          </>
        )
      )}
    </div>
  );
}
