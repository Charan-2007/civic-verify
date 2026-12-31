import type { ActionRoadmap, LangCode, QueryResponse } from "@/types/api";

/**
 * Provides clean step-by-step Citizen Action Roadmap points when the backend
 * response does not include `action_roadmap` (e.g., cached responses,
 * older localStorage history, or before backend redeploys).
 */
export function resolveActionRoadmap(
  response: QueryResponse,
  lang: LangCode,
  question?: string,
): ActionRoadmap | null {
  if (response.status === "insufficient_evidence") return null;
  if (
    response.action_roadmap &&
    (response.action_roadmap.steps?.length > 0 ||
      response.action_roadmap.documents_needed?.length > 0)
  ) {
    return response.action_roadmap;
  }

  const haystack = `${question ?? ""} ${response.answer} ${response.action_step} ${response.citations.map((c) => c.document_title).join(" ")}`.toLowerCase();

  const isBorewell =
    haystack.includes("borewell") ||
    haystack.includes("water") ||
    haystack.includes("rainwater") ||
    haystack.includes("బోర్") ||
    haystack.includes("నీటి") ||
    haystack.includes("बोरवेल") ||
    haystack.includes("जल") ||
    haystack.includes("ஆழ்துளை") ||
    haystack.includes("ಬೋರ್");

  const isTax =
    haystack.includes("property tax") ||
    haystack.includes("rebate") ||
    haystack.includes("penalty") ||
    haystack.includes("ఆస్తి పన్ను") ||
    haystack.includes("రాయితీ") ||
    haystack.includes("संपत्ति कर") ||
    haystack.includes("छूट") ||
    haystack.includes("சொத்து வரி") ||
    haystack.includes("ಆಸ್ತಿ ತೆರಿಗೆ");

  const isTrade =
    haystack.includes("trade license") ||
    haystack.includes("shop") ||
    haystack.includes("ట్రేడ్") ||
    haystack.includes("ट्रेड") ||
    haystack.includes("வர்த்தக") ||
    haystack.includes("ವ್ಯಾಪಾರ");

  if (isBorewell) {
    const map: Record<LangCode, ActionRoadmap> = {
      EN: {
        office_to_consult: "Municipal Water Supply & Engineering Department (or Ward Sachivalayam)",
        documents_needed: [
          "Property ownership document or registered sale deed",
          "Site plan / plot measurement proof (to verify 200 sq.m. rainwater harvesting rule)",
          "Owner ID proof (Aadhaar / Voter ID)",
          "Filled borewell permit application form",
        ],
        estimated_cost: "Rs. 2,500 permit fee + refundable inspection deposit (verify latest fee from the active circular at the counter).",
        steps: [
          "Confirm your plot size and ensure a functional rainwater harvesting recharge pit is planned or built if the plot is 200 sq.m. or larger.",
          "Collect the borewell permit application form from the Water Supply office or municipal portal.",
          "Attach your site plan, ownership proof, ID proof, and rainwater harvesting compliance details.",
          "Submit the application and pay the prescribed application fee and inspection deposit.",
          "Complete the municipal site inspection and obtain written approval before starting drilling.",
        ],
      },
      TE: {
        office_to_consult: "మునిసిపల్ నీటి సరఫరా & ఇంజనీరింగ్ విభాగం (లేదా వార్డు సచివాలయం)",
        documents_needed: [
          "ఆస్తి యాజమాన్య పత్రం / రిజిస్టర్డ్ సేల్ డీడ్",
          "సైట్ ప్లాన్ / ప్లాట్ కొలత పత్రం (200 చ.మీ. వర్షపు నీటి సంరక్షణ నియమం కోసం)",
          "యజమాని గుర్తింపు పత్రం (ఆధార్ / ఓటరు కార్డు)",
          "పూర్తి చేసిన బోర్‌వెల్ అనుమతి దరఖాస్తు ఫారం",
        ],
        estimated_cost: "రూ. 2,500 అనుమతి ఫీజు + తిరిగి పొందే తనిఖీ డిపాజిట్ (తాజా ఫీజును కౌంటర్‌లో నిర్ధారించండి).",
        steps: [
          "మీ ప్లాట్ 200 చ.మీ. లేదా అంతకంటే ఎక్కువ ఉంటే వర్షపు నీటి సంరక్షణ గుంట (RWH) ఏర్పాటు చేయండి.",
          "నీటి సరఫరా కార్యాలయం లేదా మునిసిపల్ పోర్టల్ నుండి దరఖాస్తు ఫారం పొందండి.",
          "సైట్ ప్లాన్, యాజమాన్య పత్రాలు, గుర్తింపు కార్డు మరియు RWH వివరాలను జతచేయండి.",
          "దరఖాస్తును సమర్పించి నిర్దేశిత ఫీజు మరియు తనిఖీ డిపాజిట్ చెల్లించండి.",
          "అధికారుల సైట్ తనిఖీ పూర్తి చేసి లిఖితపూర్వక అనుమతి పొందిన తర్వాతే డ్రిల్లింగ్ ప్రారంభించండి.",
        ],
      },
      HI: {
        office_to_consult: "नगरपालिका जल आपूर्ति एवं इंजीनियरिंग विभाग (या वार्ड कार्यालय)",
        documents_needed: [
          "संपत्ति स्वामित्व प्रमाण / रजिस्ट्री दस्तावेज़",
          "साइट प्लान / प्लॉट माप प्रमाण (200 वर्ग मी. वर्षा जल संचयन नियम हेतु)",
          "मालिक का पहचान पत्र (आधार / वोटर आईडी)",
          "भरा हुआ बोरवेल परमिट आवेदन पत्र",
        ],
        estimated_cost: "₹2,500 आवेदन शुल्क + वापसी योग्य निरीक्षण जमा (काउंटर पर नवीनतम शुल्क की पुष्टि करें)।",
        steps: [
          "यदि आपका प्लॉट 200 वर्ग मीटर या अधिक है, तो वर्षा जल संचयन रीचार्ज पिट की व्यवस्था सुनिश्चित करें।",
          "जल आपूर्ति विभाग या नगरपालिका पोर्टल से बोरवेल परमिट आवेदन पत्र प्राप्त करें।",
          "साइट प्लान, स्वामित्व प्रमाण, पहचान पत्र और वर्षा जल संचयन विवरण संलग्न करें।",
          "आवेदन जमा करें और निर्धारित शुल्क तथा निरीक्षण जमा का भुगतान करें।",
          "विभागीय स्थल निरीक्षण पूरा होने और लिखित स्वीकृति मिलने के बाद ही बोरिंग शुरू करें।",
        ],
      },
      TA: {
        office_to_consult: "நகராட்சி குடிநீர் வழங்கல் மற்றும் பொறியியல் துறை (அல்லது வார்டு அலுவலகம்)",
        documents_needed: [
          "சொத்து உரிமை ஆவணம் / பதிவு பத்திரம்",
          "மனை வரைபடம் (200 ச.மீ. மழைநீர் சேகரிப்பு விதிக்காக)",
          "உரிமையாளர் அடையாள அட்டை (ஆதார் / வாக்காளர் அட்டை)",
          "பூர்த்தி செய்யப்பட்ட ஆழ்துளை கிணறு விண்ணப்பம்",
        ],
        estimated_cost: "ரூ. 2,500 விண்ணப்பக் கட்டணம் + திருப்பித் தரப்படும் ஆய்வு வைப்புத் தொகை (அலுவலகத்தில் உறுதிப்படுத்தவும்).",
        steps: [
          "மனை 200 ச.மீ. அல்லது அதற்கு மேல் இருந்தால் மழைநீர் சேகரிப்பு குழியைத் திட்டமிடுங்கள் அல்லது அமைக்கவும்.",
          "குடிநீர் வழங்கல் அலுவலகம் அல்லது இணையதளத்திலிருந்து விண்ணப்பப் படிவத்தைப் பெறுங்கள்.",
          "மனை வரைபடம், உரிமை ஆவணம், அடையாள அட்டை மற்றும் மழைநீர் சேகரிப்பு விவரங்களை இணைக்கவும்.",
          "விண்ணப்பத்தைச் சமர்ப்பித்து உரிய கட்டணம் மற்றும் வைப்புத் தொகையைச் செலுத்தவும்.",
          "நகராட்சி கள ஆய்விற்குப் பிறகு எழுத்துப்பூர்வ அனுமதி பெற்ற பின்னரே பணியைத் தொடங்குங்கள்.",
        ],
      },
      KN: {
        office_to_consult: "ಪುರಸಭೆ ನೀರು ಸರಬರಾಜು ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ವಿಭಾಗ (ಅಥವಾ ವಾರ್ಡ್ ಕಚೇರಿ)",
        documents_needed: [
          "ಆಸ್ತಿ ಮಾಲೀಕತ್ವ ದಾಖಲೆ / ನೋಂದಾಯಿತ ಪತ್ರ",
          "ಸೈಟ್ ಪ್ಲಾನ್ / ನಿವೇಶನ ಅಳತೆ ದಾಖಲೆ (200 ಚ.ಮೀ. ಮಳೆನೀರು ಕೊಯ್ಲು ನಿಯಮಕ್ಕಾಗಿ)",
          "ಮಾಲೀಕರ ಗುರುತಿನ ಚೀಟಿ (ಆಧಾರ್ / ವೋಟರ್ ಐಡಿ)",
          "ಭರ್ತಿ ಮಾಡಿದ ಬೋರ್‌ವೆಲ್ ಪರವಾನಗಿ ಅರ್ಜಿ",
        ],
        estimated_cost: "ರೂ. 2,500 ಅರ್ಜಿ ಶುಲ್ಕ + ಮರುಪಾವತಿ ಮಾಡಬಹುದಾದ ತಪಾಸಣೆ ಠೇವಣಿ (ಕಚೇರಿಯಲ್ಲಿ ದೃಢಪಡಿಸಿ).",
        steps: [
          "ನಿವೇಶನ 200 ಚ.ಮೀ. ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿದ್ದರೆ ಮಳೆನೀರು ಕೊಯ್ಲು ಗುಂಡಿಯನ್ನು ನಿರ್ಮಿಸಲು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
          "ನೀರು ಸರಬರಾಜು ಕಚೇರಿ ಅಥವಾ ಪುರಸಭೆ ಪೋರ್ಟಲ್‌ನಿಂದ ಅರ್ಜಿ ನಮೂನೆಯನ್ನು ಪಡೆಯಿರಿ.",
          "ಸೈಟ್ ಪ್ಲಾನ್, ಮಾಲೀಕತ್ವ ದಾಖಲೆ, ಗುರುತಿನ ಚೀಟಿ ಮತ್ತು ಮಳೆನೀರು ಕೊಯ್ಲು ವಿವರಗಳನ್ನು ಲಗತ್ತಿಸಿ.",
          "ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸಿ ನಿಗದಿತ ಶುಲ್ಕ ಮತ್ತು ತಪಾಸಣೆ ಠೇವಣಿಯನ್ನು ಪಾವತಿಸಿ.",
          "ಸ್ಥಳ ತಪಾಸಣೆ ಮುಗಿದು ಲಿಖಿತ ಅನುಮೋದನೆ ಪಡೆದ ನಂತರವೇ ಡ್ರಿಲ್ಲಿಂಗ್ ಪ್ರಾರಂಭಿಸಿ.",
        ],
      },
    };
    return map[lang];
  }

  if (isTax) {
    const map: Record<LangCode, ActionRoadmap> = {
      EN: {
        office_to_consult: "Municipal Revenue Office / Ward Sachivalayam / Official Property Tax Portal",
        documents_needed: [
          "Property Tax Assessment Number (PTIN)",
          "Previous year property tax receipt",
          "Owner ID proof (Aadhaar / Voter ID)",
        ],
        estimated_cost: "Based on assessed base property tax (check whether rebate window is closed or late penalty applies).",
        steps: [
          "Open the official municipal tax portal and look up your demand using your PTIN.",
          "Check the current circular effective date and confirm whether any rebate window is open or closed.",
          "Review the net payable amount including any applicable late penalty.",
          "Complete payment online or at the Municipal Revenue counter.",
          "Download and save the stamped digital receipt for future reference.",
        ],
      },
      TE: {
        office_to_consult: "మునిసిపల్ రెవెన్యూ కార్యాలయం / వార్డు సచివాలయం / అధికారిక ఆస్తి పన్ను పోర్టల్",
        documents_needed: [
          "ఆస్తి పన్ను అసెస్‌మెంట్ నంబర్ (PTIN)",
          "గత సంవత్సరం ఆస్తి పన్ను రసీదు",
          "యజమాని గుర్తింపు పత్రం (ఆధార్ / ఓటరు కార్డు)",
        ],
        estimated_cost: "అసెస్ చేసిన ఆస్తి పన్ను ఆధారంగా (రాయితీ గడువు లేదా ఆలస్య జరిమానాను పోర్టల్‌లో తనిఖీ చేయండి).",
        steps: [
          "అధికారిక మునిసిపల్ పోర్టల్ తెరిచి మీ PTIN నంబర్ ద్వారా బకాయి వివరాలు చూడండి.",
          "రాయితీ గడువు ఇంకా తెరిచి ఉందో లేదో తాజా సర్క్యులర్ ప్రకారం నిర్ధారించుకోండి.",
          "ఆలస్య జరిమానా ఉంటే కలుపుకొని చెల్లించాల్సిన మొత్తం పరిశీలించండి.",
          "ఆన్‌లైన్‌లో లేదా మునిసిపల్ రెవెన్యూ కౌంటర్‌లో చెల్లింపు పూర్తి చేయండి.",
          "స్టాంప్ చేసిన డిజిటల్ రసీదును డౌన్‌లోడ్ చేసి భద్రపరుచుకోండి.",
        ],
      },
      HI: {
        office_to_consult: "नगरपालिका राजस्व कार्यालय / वार्ड कार्यालय / आधिकारिक संपत्ति कर पोर्टल",
        documents_needed: [
          "संपत्ति कर मूल्यांकन संख्या (PTIN)",
          "पिछले वर्ष की संपत्ति कर रसीद",
          "मालिक का पहचान पत्र (आधार / वोटर आईडी)",
        ],
        estimated_cost: "निर्धारित मूल संपत्ति कर के अनुसार (पोर्टल पर छूट अवधि या विलंब शुल्क जांचें)।",
        steps: [
          "आधिकारिक नगरपालिका पोर्टल खोलें और अपने PTIN से बकाया मांग जांचें।",
          "जांचें कि प्रारंभिक भुगतान छूट की समयसीमा खुली है या बंद हो चुकी है।",
          "यदि कोई विलंब शुल्क लागू हो तो कुल देय राशि की समीक्षा करें।",
          "ऑनलाइन या नगरपालिका राजस्व काउंटर पर भुगतान पूरा करें।",
          "मुद्रित/डिजिटल रसीद डाउनलोड कर सुरक्षित रखें।",
        ],
      },
      TA: {
        office_to_consult: "நகராட்சி வருவாய் அலுவலகம் / வார்டு அலுவலகம் / அதிகாரப்பூர்வ சொத்து வரி தளம்",
        documents_needed: [
          "சொத்து வரி மதிப்பீட்டு எண் (PTIN)",
          "கடந்த ஆண்டு சொத்து வரி ரசீது",
          "உரிமையாளர் அடையாள அட்டை (ஆதார் / வாக்காளர் அட்டை)",
        ],
        estimated_cost: "மதிப்பிடப்பட்ட அடிப்படை சொத்து வரியின் அடிப்படையில் (தள்ளுபடி அல்லது தாமத அபராதத்தைச் சரிபார்க்கவும்).",
        steps: [
          "அதிகாரப்பூர்வ நகராட்சி தளத்தில் உங்கள் PTIN எண்ணை உள்ளிட்டு நிலுவைத் தொகையைப் பாருங்கள்.",
          "தள்ளுபடி காலக்கெடு முடிந்துவிட்டதா என்பதைத் தற்போதைய சுற்றறிக்கையில் சரிபார்க்கவும்.",
          "தாமத அபராதம் இருந்தால் மொத்த செலுத்த வேண்டிய தொகையைச் சரிபார்க்கவும்.",
          "ஆன்லைனில் அல்லது வருவாய் கவுண்டரில் கட்டணத்தைச் செலுத்தவும்.",
          "டிஜிட்டல் ரசீதைப் பதிவிறக்கம் செய்து பாதுகாக்கவும்.",
        ],
      },
      KN: {
        office_to_consult: "ಪುರಸಭೆ ಕಂದಾಯ ಕಚೇರಿ / ವಾರ್ಡ್ ಕಚೇರಿ / ಅಧಿಕೃತ ಆಸ್ತಿ ತೆರಿಗೆ ಪೋರ್ಟಲ್",
        documents_needed: [
          "ಆಸ್ತಿ ತೆರಿಗೆ ಮೌಲ್ಯಮಾಪನ ಸಂಖ್ಯೆ (PTIN)",
          "ಹಿಂದಿನ ವರ್ಷದ ಆಸ್ತಿ ತೆರಿಗೆ ರಶೀದಿ",
          "ಮಾಲೀಕರ ಗುರುತಿನ ಚೀಟಿ (ಆಧಾರ್ / ವೋಟರ್ ಐಡಿ)",
        ],
        estimated_cost: "ಮೌಲ್ಯಮಾಪನ ಮಾಡಿದ ಆಸ್ತಿ ತೆರಿಗೆ ಆಧಾರದ ಮೇಲೆ (ರಿಯಾಯಿತಿ ಅವಧಿ ಅಥವಾ ದಂಡವನ್ನು ಪರಿಶೀಲಿಸಿ).",
        steps: [
          "ಅಧಿಕೃತ ಪುರಸಭೆ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನಿಮ್ಮ PTIN ಮೂಲಕ ಬಾಕಿ ತೆರಿಗೆ ವಿವರಗಳನ್ನು ನೋಡಿ.",
          "ರಿಯಾಯಿತಿ ಅವಧಿ ತೆರೆದಿದೆಯೇ ಅಥವಾ ಮುಗಿದಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.",
          "ಅನ್ವಯವಾಗುವ ವಿಳಂಬ ದಂಡ ಸೇರಿದಂತೆ ಒಟ್ಟು ಪಾವತಿಸಬೇಕಾದ ಮೊತ್ತವನ್ನು ಪರಿಶೀಲಿಸಿ.",
          "ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಅಥವಾ ಕಂದಾಯ ಕೌಂಟರ್‌ನಲ್ಲಿ ಪಾವತಿ ಪೂರ್ಣಗೊಳಿಸಿ.",
          "ಡಿಜಿಟಲ್ ರಶೀದಿಯನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಉಳಿಸಿ.",
        ],
      },
    };
    return map[lang];
  }

  if (isTrade) {
    const map: Record<LangCode, ActionRoadmap> = {
      EN: {
        office_to_consult: "Municipal Trade Licensing Cell / Official Municipal Portal",
        documents_needed: [
          "Shop rental agreement or ownership proof",
          "Owner ID proof and business address proof",
          "Previous trade license (for renewals) & fire safety self-declaration",
        ],
        estimated_cost: "Based on shop floor area per the active circular (confirm any late renewal fee online).",
        steps: [
          "Check your shop's floor area bracket and applicable annual fee in the active circular.",
          "Prepare ID, premises proof, and fire safety self-declaration (if required).",
          "Submit the new or renewal application on the municipal portal.",
          "Pay the prescribed license fee and download your QR-verified digital certificate.",
        ],
      },
      TE: {
        office_to_consult: "మునిసిపల్ ట్రేడ్ లైసెన్సింగ్ సెల్ / అధికారిక మునిసిపల్ పోర్టల్",
        documents_needed: [
          "దుకాణం అద్దె ఒప్పందం లేదా యాజమాన్య పత్రం",
          "యజమాని గుర్తింపు మరియు వ్యాపార చిరునామా పత్రం",
          "పాత ట్రేడ్ లైసెన్స్ (పునరుద్ధరణకు) & అగ్నిమాపక భద్రతా ప్రకటన",
        ],
        estimated_cost: "సక్రియ సర్క్యులర్ ప్రకారం దుకాణం విస్తీర్ణం ఆధారంగా వార్షిక ఫీజు.",
        steps: [
          "సక్రియ సర్క్యులర్‌లో మీ దుకాణం విస్తీర్ణం మరియు వర్తించే వార్షిక ఫీజును తనిఖీ చేయండి.",
          "గుర్తింపు కార్డు, ప్రాంగణ పత్రాలు మరియు భద్రతా ప్రకటనను సిద్ధం చేయండి.",
          "మునిసిపల్ పోర్టల్‌లో కొత్త లేదా పునరుద్ధరణ దరఖాస్తును సమర్పించండి.",
          "ఫీజు చెల్లించి QR-ధృవీకరించబడిన డిజిటల్ లైసెన్స్ సర్టిఫికెట్‌ను డౌన్‌లోడ్ చేయండి.",
        ],
      },
      HI: {
        office_to_consult: "नगरपालिका ट्रेड लाइसेंसिंग सेल / आधिकारिक नगरपालिका पोर्टल",
        documents_needed: [
          "दुकान का किरायानामा या स्वामित्व प्रमाण",
          "मालिक का पहचान पत्र एवं व्यवसाय पते का प्रमाण",
          "पिछला ट्रेड लाइसेंस (नवीनीकरण हेतु) और अग्नि सुरक्षा स्व-घोषणा",
        ],
        estimated_cost: "सक्रिय परिपत्र के अनुसार दुकान के क्षेत्रफल पर आधारित वार्षिक शुल्क।",
        steps: [
          "सक्रिय परिपत्र में अपनी दुकान के क्षेत्रफल के अनुसार लागू वार्षिक शुल्क देखें।",
          "पहचान पत्र, परिसर दस्तावेज़ और आवश्यक स्व-घोषणा तैयार करें।",
          "नगरपालिका पोर्टल पर नया या नवीनीकरण आवेदन जमा करें।",
          "निर्धारित शुल्क का भुगतान करें और QR-सत्यापित डिजिटल प्रमाणपत्र डाउनलोड करें।",
        ],
      },
      TA: {
        office_to_consult: "நகராட்சி வர்த்தக உரிமப் பிரிவு / அதிகாரப்பூர்வ நகராட்சி தளம்",
        documents_needed: [
          "கடை வாடகை ஒப்பந்தம் அல்லது உரிமை ஆவணம்",
          "உரிமையாளர் அடையாள அட்டை & வணிக முகவரிச் சான்று",
          "பழைய வர்த்தக உரிமம் (புதுப்பித்தலுக்கு) மற்றும் தீ பாதுகாப்பு அறிவிப்பு",
        ],
        estimated_cost: "நடப்பு சுற்றறிக்கையின்படி கடை பரப்பளவுக்கான ஆண்டுக் கட்டணம்.",
        steps: [
          "நடப்பு சுற்றறிக்கையில் உங்கள் கடையின் பரப்பளவிற்கான கட்டணத்தைச் சரிபார்க்கவும்.",
          "அடையாளம், இட ஆவணம் மற்றும் பாதுகாப்பு சுய அறிவிப்பைத் தயாரிக்கவும்.",
          "நகராட்சி தளத்தில் புதிய அல்லது புதுப்பித்தல் விண்ணப்பத்தைச் சமர்ப்பிக்கவும்.",
          "கட்டணம் செலுத்தி QR-சரிபார்க்கப்பட்ட டிஜிட்டல் உரிமத்தைப் பதிவிறக்கவும்.",
        ],
      },
      KN: {
        office_to_consult: "ಪುರಸಭೆ ವ್ಯಾಪಾರ ಪರವಾನಗಿ ವಿಭಾಗ / ಅಧಿಕೃತ ಪುರಸಭೆ ಪೋರ್ಟಲ್",
        documents_needed: [
          "ಅಂಗಡಿ ಬಾಡಿಗೆ ಒಪ್ಪಂದ ಅಥವಾ ಮಾಲೀಕತ್ವ ದಾಖಲೆ",
          "ಮಾಲೀಕರ ಗುರುತಿನ ಚೀಟಿ ಮತ್ತು ವ್ಯವಹಾರ ವಿಳಾಸ ದಾಖಲೆ",
          "ಹಿಂದಿನ ವ್ಯಾಪಾರ ಪರವಾನಗಿ (ನವೀಕರಣಕ್ಕೆ) ಮತ್ತು ಅಗ್ನಿ ಸುರಕ್ಷತಾ ಘೋಷಣೆ",
        ],
        estimated_cost: "ಸಕ್ರಿಯ ಸುತ್ತೋಲೆಯ ಪ್ರಕಾರ ಅಂಗಡಿ ವಿಸ್ತೀರ್ಣಕ್ಕೆ ತಕ್ಕಂತೆ ವಾರ್ಷಿಕ ಶುಲ್ಕ.",
        steps: [
          "ಸಕ್ರಿಯ ಸುತ್ತೋಲೆಯಲ್ಲಿ ನಿಮ್ಮ ಅಂಗಡಿಯ ವಿಸ್ತೀರ್ಣದ ವಾರ್ಷಿಕ ಶುಲ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ.",
          "ಗುರುತಿನ ಚೀಟಿ, ಸ್ಥಳ ದಾಖಲೆ ಮತ್ತು ಅಗತ್ಯ ಸ್ವ-ಘೋಷಣೆಯನ್ನು ಸಿದ್ಧಪಡಿಸಿ.",
          "ಪುರಸಭೆ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಹೊಸ ಅಥವಾ ನವೀಕರಣ ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸಿ.",
          "ಶುಲ್ಕ ಪಾವತಿಸಿ QR-ಪರಿಶೀಲಿಸಿದ ಡಿಜಿಟಲ್ ಪ್ರಮಾಣಪತ್ರವನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.",
        ],
      },
    };
    return map[lang];
  }

  // Generic fallback for any other municipal circular
  return {
    office_to_consult: "Local Municipal Ward Office / Official Municipal Portal",
    documents_needed: [
      "Owner / applicant ID proof (Aadhaar / Voter ID)",
      "Relevant property or application reference number",
    ],
    estimated_cost: "Verify exact fee at the municipal office counter or official portal.",
    steps: [
      response.action_step,
      "Carry the cited circular reference and your supporting ID/property documents.",
      "Confirm the active fee and deadline at the ward office or official portal.",
      "Collect and keep your stamped acknowledgement or digital receipt.",
    ],
  };
}
