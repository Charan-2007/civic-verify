import type {
  AdminDocument,
  EvalMetrics,
  HealthStatus,
  LangCode,
  QueryResponse,
} from "@/types/api";

export interface SampleQuestion {
  kind: "verified" | "amended" | "insufficient_evidence";
  shortLabel: string;
  question: string;
}

export const LANG_META: Record<
  LangCode,
  { label: string; nativeName: string; placeholder: string; submitLabel: string; clearLabel: string }
> = {
  EN: {
    label: "EN",
    nativeName: "English",
    placeholder: "Ask about municipal rules, fees, property tax, or permits...",
    submitLabel: "Verify",
    clearLabel: "Clear",
  },
  TE: {
    label: "TE",
    nativeName: "తెలుగు",
    placeholder: "మున్సిపల్ నిబంధనలు, ఫీజులు, ఆస్తి పన్ను లేదా అనుమతుల గురించి అడగండి...",
    submitLabel: "నిర్ధారించండి",
    clearLabel: "తొలగించండి",
  },
  HI: {
    label: "HI",
    nativeName: "हिन्दी",
    placeholder: "नगर निगम के नियमों, शुल्क, संपत्ति कर या परमिट के बारे में पूछें...",
    submitLabel: "सत्यापित करें",
    clearLabel: "साफ़ करें",
  },
  TA: {
    label: "TA",
    nativeName: "தமிழ்",
    placeholder: "நகராட்சி விதிகள், கட்டணங்கள், சொத்து வரி அல்லது அனுமதிகள் பற்றி கேளுங்கள்...",
    submitLabel: "சரிபார்க்கவும்",
    clearLabel: "அழிக்கவும்",
  },
  KN: {
    label: "KN",
    nativeName: "ಕನ್ನಡ",
    placeholder: "ನಗರಸಭೆ ನಿಯಮಗಳು, ಶುಲ್ಕಗಳು, ಆಸ್ತಿ ತೆರಿಗೆ ಅಥವಾ ಪರವಾನಗಿಗಳ ಬಗ್ಗೆ ಕೇಳಿ...",
    submitLabel: "ಪರಿಶೀಲಿಸಿ",
    clearLabel: "ತೆರವುಗೊಳಿಸಿ",
  },
};

export const SAMPLE_QUESTIONS: Record<LangCode, SampleQuestion[]> = {
  EN: [
    {
      kind: "verified",
      shortLabel: "Verified",
      question: "What is the borewell permit fee and rainwater harvesting rule?",
    },
    {
      kind: "amended",
      shortLabel: "Amended",
      question: "What is the property tax early-bird rebate and late payment penalty?",
    },
    {
      kind: "insufficient_evidence",
      shortLabel: "Refusal",
      question: "How do I renew my international passport or check tomorrow's weather?",
    },
  ],
  TE: [
    {
      kind: "verified",
      shortLabel: "నిర్ధారించబడింది",
      question: "బోర్‌వెల్ అనుమతి ఫీజు మరియు వర్షపు నీటి సంరక్షణ నియమం ఏమిటి?",
    },
    {
      kind: "amended",
      shortLabel: "సవరించబడింది",
      question: "ఆస్తి పన్ను ముందస్తు చెల్లింపు రాయితీ మరియు ఆలస్య జరిమానా ఎంత?",
    },
    {
      kind: "insufficient_evidence",
      shortLabel: "ఆధారాలు లేవు",
      question: "నా పాస్‌పోర్ట్‌ను ఎలా పునరుద్ధరించాలి లేదా రేపటి వాతావరణం ఎలా ఉంటుంది?",
    },
  ],
  HI: [
    {
      kind: "verified",
      shortLabel: "सत्यापित",
      question: "बोरवेल परमिट शुल्क और वर्षा जल संचयन का नियम क्या है?",
    },
    {
      kind: "amended",
      shortLabel: "संशोधित",
      question: "संपत्ति कर की समय-पूर्व छूट और विलंब जुर्माना कितना है?",
    },
    {
      kind: "insufficient_evidence",
      shortLabel: "अपर्याप्त साक्ष्य",
      question: "मैं अपना पासपोर्ट कैसे नवीनीकृत करूं या कल का मौसम कैसा रहेगा?",
    },
  ],
  TA: [
    {
      kind: "verified",
      shortLabel: "சரிபார்க்கப்பட்டது",
      question: "ஆழ்துளை கிணறு அனுமதி கட்டணம் மற்றும் மழைநீர் சேகரிப்பு விதி என்ன?",
    },
    {
      kind: "amended",
      shortLabel: "திருத்தப்பட்டது",
      question: "சொத்து வரி முன்கூட்டிய தள்ளுபடி மற்றும் தாமத அபராதம் என்ன?",
    },
    {
      kind: "insufficient_evidence",
      shortLabel: "போதுமான சான்றில்லை",
      question: "கடவுச்சீட்டை எவ்வாறு புதுப்பிப்பது அல்லது நாளைய வானிலை என்ன?",
    },
  ],
  KN: [
    {
      kind: "verified",
      shortLabel: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
      question: "ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಶುಲ್ಕ ಮತ್ತು ಮಳೆನೀರು ಕೊಯ್ಲು ನಿಯಮವೇನು?",
    },
    {
      kind: "amended",
      shortLabel: "ತಿದ್ದುಪಡಿ",
      question: "ಆಸ್ತಿ ತೆರಿಗೆ ಮುಂಗಡ ರಿಯಾಯಿತಿ ಮತ್ತು ವಿಳಂಬ ದಂಡ ಎಷ್ಟು?",
    },
    {
      kind: "insufficient_evidence",
      shortLabel: "ಸಾಕಷ್ಟು ಪುರಾವೆಗಳಿಲ್ಲ",
      question: "ಪಾಸ್‌ಪೋರ್ಟ್ ನವೀಕರಣ ಹೇಗೆ ಮಾಡುವುದು ಅಥವಾ ನಾಳಿನ ಹವಾಮಾನ ಹೇಗಿದೆ?",
    },
  ],
};

export const MOCK_ADMIN_DOCUMENTS: AdminDocument[] = [
  {
    id: "doc-ptax-2026",
    title: "Property Tax Revision Circular No. 42/2026",
    effective_date: "2026-04-01",
    status: "active",
    amendment_relation: "amends",
    supersedes_id: "doc-ptax-2025",
    clause_count: 14,
  },
  {
    id: "doc-ptax-2025",
    title: "Property Tax Rebate & Assessment Circular No. 18/2025",
    effective_date: "2025-04-01",
    status: "superseded",
    amendment_relation: "none",
    supersedes_id: null,
    clause_count: 12,
  },
  {
    id: "doc-water-2025",
    title: "Groundwater & Borewell Licensing Circular No. 09/2025",
    effective_date: "2025-07-15",
    status: "active",
    amendment_relation: "none",
    supersedes_id: null,
    clause_count: 19,
  },
];

export const MOCK_EVAL_METRICS: EvalMetrics = {
  top3_retrieval: 94.0,
  claim_faithfulness: 98.0,
  exact_quote_match: 96.0,
  total_questions: 50,
  updated_at: "2026-04-12T10:30:00Z",
};

export const MOCK_HEALTH_STATUS: HealthStatus = {
  db: "ok",
  chroma: "ok",
  redis: "ok",
  gemini_configured: true,
};

function buildVerifiedResponse(lang: LangCode): QueryResponse {
  const localized: Record<LangCode, { answer: string; action_step: string; follow_ups: string[] }> = {
    EN: {
      answer:
        "A residential borewell permit carries a non-refundable application fee of ₹1,500 [1]. Approval is strictly conditional on installing a functional rainwater harvesting recharge pit on plots larger than 200 sq. m. before drilling commences [2].",
      action_step:
        "Submit Form GW-2 with your plot survey plan and rainwater pit drawing at the Ward Water Works counter or online civic portal, and pay the ₹1,500 challan before drilling.",
      follow_ups: [
        "What documents are needed for Form GW-2?",
        "Does the rainwater harvesting rule apply to commercial plots?",
      ],
    },
    TE: {
      answer:
        "నివాస బోర్‌వెల్ అనుమతి కోసం తిరిగి చెల్లించబడని దరఖాస్తు ఫీజు ₹1,500గా నిర్ణయించబడింది [1]. 200 చ.మీ. కంటే పెద్ద ప్లాట్లలో డ్రిల్లింగ్ ప్రారంభించే ముందు వర్షపు నీటి సంరక్షణ రీచార్జ్ పిట్ తప్పనిసరిగా నిర్మించాలి [2].",
      action_step:
        "మీ ప్లాట్ సర్వే ప్లాన్ మరియు రీచార్జ్ పిట్ డ్రాయింగ్‌తో ఫారం GW-2ను వార్డ్ వాటర్ వర్క్స్ కౌంటర్‌లో సమర్పించి, ₹1,500 చలాన్ చెల్లించండి.",
      follow_ups: [
        "ఫారం GW-2కు ఏ పత్రాలు అవసరం?",
        "వాణిజ్య ప్లాట్లకు కూడా ఇదే నియమం వర్తిస్తుందా?",
      ],
    },
    HI: {
      answer:
        "आवासीय बोरवेल परमिट के लिए ₹1,500 का गैर-वापसी योग्य आवेदन शुल्क निर्धारित है [1]। 200 वर्ग मीटर से बड़े भूखंडों पर खुदाई शुरू करने से पहले कार्यात्मक वर्षा जल संचयन रिचार्ज पिट बनाना अनिवार्य है [2]।",
      action_step:
        "अपने प्लॉट के सर्वे प्लान और रिचार्ज पिट ड्राइंग के साथ वार्ड जल कार्य काउंटर पर फॉर्म GW-2 जमा करें और खुदाई से पहले ₹1,500 का चालान भुगतान करें।",
      follow_ups: [
        "फॉर्म GW-2 के लिए कौन से दस्तावेज़ चाहिए?",
        "क्या वाणिज्यिक भूखंडों पर भी यही नियम लागू होता है?",
      ],
    },
    TA: {
      answer:
        "குடியிருப்பு ஆழ்துளை கிணறு அனுமதிக்கு ₹1,500 திரும்பப் பெற முடியாத விண்ணப்பக் கட்டணம் வசூலிக்கப்படுகிறது [1]. 200 ச.மீ.க்கு மேற்பட்ட மனைகளில் துளையிடத் தொடங்குவதற்கு முன் மழைநீர் சேகரிப்பு தொட்டி அமைப்பது கட்டாயம் [2].",
      action_step:
        "மனை அளவீட்டு வரைபடம் மற்றும் மழைநீர் சேகரிப்பு திட்டத்துடன் படிவம் GW-2ஐ வார்டு குடிநீர் அலுவலகத்தில் சமர்ப்பித்து ₹1,500 கட்டணத்தைச் செலுத்தவும்.",
      follow_ups: [
        "படிவம் GW-2க்கு என்ன ஆவணங்கள் தேவை?",
        "வணிக மனைகளுக்கும் இந்த விதி பொருந்துமா?",
      ],
    },
    KN: {
      answer:
        "ವಸತಿ ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿಗೆ ₹1,500 ಮರುಪಾವತಿಯಾಗದ ಅರ್ಜಿ ಶುಲ್ಕವನ್ನು ನಿಗದಿಪಡಿಸಲಾಗಿದೆ [1]. 200 ಚ.ಮೀ.ಗಿಂತ ದೊಡ್ಡ ನಿವೇಶನಗಳಲ್ಲಿ ಕೊರೆಯುವ ಮೊದಲು ಮಳೆನೀರು ಕೊಯ್ಲು ರೀಚಾರ್ಜ್ ಪಿಟ್ ನಿರ್ಮಾಣ ಕಡ್ಡಾಯವಾಗಿದೆ [2].",
      action_step:
        "ನಿಮ್ಮ ನಿವೇಶನದ ಸರ್ವೆ ನಕ್ಷೆ ಮತ್ತು ರೀಚಾರ್ಜ್ ಪಿಟ್ ವಿನ್ಯಾಸದೊಂದಿಗೆ ಫಾರ್ಮ್ GW-2 ಅನ್ನು ವಾರ್ಡ್ ನೀರು ಸರಬರಾಜು ಕೌಂಟರ್‌ನಲ್ಲಿ ಸಲ್ಲಿಸಿ ₹1,500 ಚಲನ್ ಪಾವತಿಸಿ.",
      follow_ups: [
        "ಫಾರ್ಮ್ GW-2 ಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?",
        "ವಾಣಿಜ್ಯ ನಿವೇಶನಗಳಿಗೂ ಈ ನಿಯಮ ಅನ್ವಯಿಸುತ್ತದೆಯೇ?",
      ],
    },
  };

  return {
    ...localized[lang],
    status: "verified",
    citations: [
      {
        id: "cit-water-1",
        document_title: "Groundwater & Borewell Licensing Circular No. 09/2025",
        clause_ref: "Section 4.1(a)",
        page: 3,
        effective_date: "2025-07-15",
        doc_status: "active",
        verbatim_quote:
          "Every residential applicant seeking permission to sink a new borewell shall remit a non-refundable scrutiny and permit fee of Rs. 1,500/- via the municipal treasury challan.",
      },
      {
        id: "cit-water-2",
        document_title: "Groundwater & Borewell Licensing Circular No. 09/2025",
        clause_ref: "Section 6.2",
        page: 5,
        effective_date: "2025-07-15",
        doc_status: "active",
        verbatim_quote:
          "No drilling permission shall be released for any plot exceeding 200 square metres unless a functional rainwater harvesting recharge structure of minimum 1.5m x 1.5m x 2.0m is certified in the site plan.",
      },
    ],
    cached: false,
    remaining_quota: 19,
  };
}

function buildAmendedResponse(lang: LangCode): QueryResponse {
  const localized: Record<LangCode, { answer: string; action_step: string; follow_ups: string[] }> = {
    EN: {
      answer:
        "The early-bird property tax rebate was raised from 5% to 7% for full payments made on or before April 30 under the 2026 revision circular [1]. Late payments after June 30 now incur a 2% simple monthly interest penalty [1], superseding the earlier 5% rebate and 1.5% penalty rule from 2025 [2].",
      action_step:
        "Pay your full annual property tax assessment before April 30 to claim the active 7% rebate. Ignore the older 2025 circular notice showing 5%.",
      follow_ups: [
        "Does the 7% rebate apply to partial half-yearly payments?",
        "How is interest calculated if I pay on July 10?",
      ],
    },
    TE: {
      answer:
        "2026 సవరణ సర్క్యులర్ ప్రకారం, ఏప్రిల్ 30 లోపు పూర్తి ఆస్తి పన్ను చెల్లిస్తే ముందస్తు రాయితీ 5% నుండి 7%కి పెంచబడింది [1]. జూన్ 30 తర్వాత ఆలస్య చెల్లింపులపై నెలకు 2% వడ్డీ జరిమానా వర్తిస్తుంది [1]. ఇది 2025 నాటి పాత 5% రాయితీ మరియు 1.5% జరిమానా నియమాన్ని రద్దు చేసింది [2].",
      action_step:
        "ప్రస్తుతం అమలులో ఉన్న 7% రాయితీ పొందడానికి ఏప్రిల్ 30 లోపు మీ పూర్తి వార్షిక ఆస్తి పన్నును చెల్లించండి.",
      follow_ups: [
        "సగం సంవత్సరపు చెల్లింపులకు 7% రాయితీ వర్తిస్తుందా?",
        "జూలై 10న చెల్లిస్తే వడ్డీ ఎలా లెక్కిస్తారు?",
      ],
    },
    HI: {
      answer:
        "2026 संशोधन परिपत्र के अनुसार 30 अप्रैल तक पूर्ण संपत्ति कर भुगतान पर समय-पूर्व छूट को 5% से बढ़ाकर 7% कर दिया गया है [1]। 30 जून के बाद विलंबित भुगतान पर अब 2% मासिक साधारण ब्याज जुर्माना लगेगा [1], जो 2025 के पुराने 5% छूट और 1.5% जुर्माने के नियम का स्थान लेता है [2]।",
      action_step:
        "लागू 7% छूट प्राप्त करने के लिए 30 अप्रैल से पहले अपना पूरा वार्षिक संपत्ति कर ऑनलाइन या नगर निगम काउंटर पर जमा करें।",
      follow_ups: [
        "क्या अर्धवार्षिक भुगतान पर 7% छूट मिलेगी?",
        "10 जुलाई को भुगतान करने पर ब्याज की गणना कैसे होगी?",
      ],
    },
    TA: {
      answer:
        "2026 திருத்த சுற்றறிக்கையின்படி, ஏப்ரல் 30க்குள் முழு சொத்து வரி செலுத்துவோருக்கு முன்கூட்டிய தள்ளுபடி 5%-லிருந்து 7%-ஆக உயர்த்தப்பட்டுள்ளது [1]. ஜூன் 30க்குப் பிறகு தாமதமான கட்டணங்களுக்கு மாதம் 2% அபராத வட்டி விதிக்கப்படும் [1], இது 2025 பழைய விதியை மாற்றுகிறது [2].",
      action_step:
        "நடைமுறையில் உள்ள 7% தள்ளுபடியைப் பெற ஏப்ரல் 30க்குள் முழு ஆண்டு சொத்து வரியையும் செலுத்துங்கள்.",
      follow_ups: [
        "அரையாண்டு கட்டணத்திற்கு 7% தள்ளுபடி பொருந்துமா?",
        "ஜூலை 10 அன்று செலுத்தினால் வட்டி எவ்வாறு கணக்கிடப்படும்?",
      ],
    },
    KN: {
      answer:
        "2026 ರ ತಿದ್ದುಪಡಿ ಸುತ್ತೋಲೆಯಂತೆ, ಏಪ್ರಿಲ್ 30 ರೊಳಗೆ ಪೂರ್ಣ ಆಸ್ತಿ ತೆರಿಗೆ ಪಾವತಿಸಿದರೆ ಮುಂಗಡ ರಿಯಾಯಿತಿಯನ್ನು 5% ರಿಂದ 7% ಕ್ಕೆ ಹೆಚ್ಚಿಸಲಾಗಿದೆ [1]. ಜೂನ್ 30 ರ ನಂತರ ವಿಳಂಬ ಪಾವತಿಗೆ ತಿಂಗಳಿಗೆ 2% ಸರಳ ಬಡ್ಡಿ ದಂಡ ವಿಧಿಸಲಾಗುತ್ತದೆ [1]. ಇದು 2025 ರ ಹಳೆಯ ನಿಯಮವನ್ನು ರದ್ದುಗೊಳಿಸಿದೆ [2].",
      action_step:
        "ಪ್ರಸ್ತುತ ಜಾರಿಯಲ್ಲಿರುವ 7% ರಿಯಾಯಿತಿಯನ್ನು ಪಡೆಯಲು ಏಪ್ರಿಲ್ 30 ರೊಳಗೆ ಪೂರ್ಣ ವಾರ್ಷಿಕ ಆಸ್ತಿ ತೆರಿಗೆ ಪಾವತಿಸಿ.",
      follow_ups: [
        "ಅರ್ಧವಾರ್ಷಿಕ ಪಾವತಿಗೆ 7% ರಿಯಾಯಿತಿ ಅನ್ವಯಿಸುತ್ತದೆಯೇ?",
        "ಜುಲೈ 10 ರಂದು ಪಾವತಿಸಿದರೆ ಬಡ್ಡಿ ಲೆಕ್ಕಾಚಾರ ಹೇಗೆ?",
      ],
    },
  };

  return {
    ...localized[lang],
    status: "amended",
    citations: [
      {
        id: "cit-ptax-2026",
        document_title: "Property Tax Revision Circular No. 42/2026",
        clause_ref: "Clause 2.1",
        page: 1,
        effective_date: "2026-04-01",
        doc_status: "active",
        verbatim_quote:
          "In partial modification of Circular No. 18/2025, taxpayers discharging the entire annual demand on or before 30 April shall be eligible for an early-bird rebate of 7% (seven per cent). Demands remaining unpaid after 30 June shall attract simple interest at 2% per month.",
      },
      {
        id: "cit-ptax-2025",
        document_title: "Property Tax Rebate & Assessment Circular No. 18/2025",
        clause_ref: "Clause 3.4",
        page: 2,
        effective_date: "2025-04-01",
        doc_status: "superseded",
        verbatim_quote:
          "An early-bird rebate of 5% shall be granted for full annual property tax payments received on or before 30 April. Overdue balances beyond 30 June shall accrue a late penalty of 1.5% per month.",
      },
    ],
    cached: true,
    remaining_quota: 18,
  };
}

function buildRefusalResponse(lang: LangCode): QueryResponse {
  const localized: Record<LangCode, { answer: string; action_step: string; follow_ups: string[] }> = {
    EN: {
      answer:
        "I cannot verify an answer to this question from the indexed municipal circulars. This topic falls outside the official local-body circulars stored in CivicVerify.",
      action_step:
        "Check the relevant central government or weather portal directly, or ask a question about property tax, borewell permits, or trade licenses.",
      follow_ups: [
        "What is the borewell permit fee?",
        "What is the property tax early-bird rebate?",
      ],
    },
    TE: {
      answer:
        "ఇండెక్స్ చేయబడిన మున్సిపల్ సర్క్యులర్ల నుండి ఈ ప్రశ్నకు నేను ధృవీకరించిన సమాధానం ఇవ్వలేను. ఈ అంశం CivicVerifyలో ఉన్న అధికారిక సర్క్యులర్ల పరిధిలోకి రాదు.",
      action_step:
        "సంబంధిత కేంద్ర ప్రభుత్వ లేదా వాతావరణ పోర్టల్‌ను సంప్రదించండి, లేదా ఆస్తి పన్ను, బోర్‌వెల్ అనుమతుల గురించి అడగండి.",
      follow_ups: [
        "బోర్‌వెల్ అనుమతి ఫీజు ఎంత?",
        "ఆస్తి పన్ను ముందస్తు రాయితీ ఎంత?",
      ],
    },
    HI: {
      answer:
        "अनुक्रमित नगर निगम परिपत्रों में इस प्रश्न का कोई सत्यापित उत्तर उपलब्ध नहीं है। यह विषय CivicVerify में संग्रहीत आधिकारिक परिपत्रों के दायरे से बाहर है।",
      action_step:
        "संबंधित केंद्र सरकार या मौसम पोर्टल की सीधे जांच करें, या संपत्ति कर और बोरवेल परमिट से जुड़ा प्रश्न पूछें।",
      follow_ups: [
        "बोरवेल परमिट शुल्क कितना है?",
        "संपत्ति कर की समय-पूर्व छूट कितनी है?",
      ],
    },
    TA: {
      answer:
        "குறியிடப்பட்ட நகராட்சி சுற்றறிக்கைகளில் இந்தக் கேள்விக்குச் சரிபார்க்கப்பட்ட பதில் இல்லை. இந்தத் தலைப்பு CivicVerify-இல் உள்ள அதிகாரப்பூர்வ சுற்றறிக்கைகளுக்கு அப்பாற்பட்டது.",
      action_step:
        "சம்பந்தப்பட்ட மத்திய அரசு அல்லது வானிலை தளத்தைப் பார்க்கவும், அல்லது சொத்து வரி, ஆழ்துளை கிணறு அனுமதி பற்றி கேட்கவும்.",
      follow_ups: [
        "ஆழ்துளை கிணறு அனுமதி கட்டணம் என்ன?",
        "சொத்து வரி முன்கூட்டிய தள்ளுபடி என்ன?",
      ],
    },
    KN: {
      answer:
        "ಸೂಚ್ಯಂಕಗೊಳಿಸಿದ ನಗರಸಭೆ ಸುತ್ತೋಲೆಗಳಿಂದ ಈ ಪ್ರಶ್ನೆಗೆ ಪರಿಶೀಲಿಸಿದ ಉತ್ತರವನ್ನು ನೀಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಈ ವಿಷಯವು CivicVerify ಯಲ್ಲಿರುವ ಅಧಿಕೃತ ಸುತ್ತೋಲೆಗಳ ವ್ಯಾಪ್ತಿಯ ಹೊರಗಿದೆ.",
      action_step:
        "ಸಂಬಂಧಿತ ಕೇಂದ್ರ ಸರ್ಕಾರ ಅಥವಾ ಹವಾಮಾನ ಪೋರ್ಟಲ್ ಅನ್ನು ನೇರವಾಗಿ ಪರಿಶೀಲಿಸಿ, ಅಥವಾ ಆಸ್ತಿ ತೆರಿಗೆ ಮತ್ತು ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿಗಳ ಬಗ್ಗೆ ಕೇಳಿ.",
      follow_ups: [
        "ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಶುಲ್ಕ ಎಷ್ಟು?",
        "ಆಸ್ತಿ ತೆರಿಗೆ ಮುಂಗಡ ರಿಯಾಯಿತಿ ಎಷ್ಟು?",
      ],
    },
  };

  return {
    ...localized[lang],
    status: "insufficient_evidence",
    citations: [],
    cached: false,
    remaining_quota: 17,
  };
}

export function getMockQueryResponse(question: string, lang: LangCode): QueryResponse {
  const q = question.toLowerCase();
  if (
    q.includes("property") ||
    q.includes("tax") ||
    q.includes("rebate") ||
    q.includes("penalty") ||
    q.includes("ఆస్తి") ||
    q.includes("संपत्ति") ||
    q.includes("சொத்து") ||
    q.includes("ಆಸ್ತಿ")
  ) {
    return buildAmendedResponse(lang);
  }
  if (
    q.includes("passport") ||
    q.includes("weather") ||
    q.includes("పాస్") ||
    q.includes("पासपोर्ट") ||
    q.includes("கடவுச்சீட்ட") ||
    q.includes("ಪಾಸ್") ||
    q.includes("cricket") ||
    q.includes("recipe")
  ) {
    return buildRefusalResponse(lang);
  }
  return buildVerifiedResponse(lang);
}
