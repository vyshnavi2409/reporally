const STATES = [
  'Telangana',
  'Andhra Pradesh',
  'Uttar Pradesh',
  'Bihar',
  'Maharashtra',
  'Tamil Nadu',
  'Karnataka',
  'Rajasthan',
  'Madhya Pradesh',
  'Gujarat',
  'West Bengal',
  'Delhi',
  'Kerala',
  'Punjab',
  'Haryana',
  'Odisha',
  'Jharkhand',
  'Assam',
];

const STATE_ALIASES = {
  'తెలంగాణ': 'Telangana',
  'तेलंगाना': 'Telangana',
  'ఆంధ్రప్రదేశ్': 'Andhra Pradesh',
  'ఆంధ్ర': 'Andhra Pradesh',
  'उत्तर प्रदेश': 'Uttar Pradesh',
  'up': 'Uttar Pradesh',
  'ts': 'Telangana',
  'ap': 'Andhra Pradesh',
  'महाराष्ट्र': 'Maharashtra',
  'बिहार': 'Bihar',
  'तमिलनाडु': 'Tamil Nadu',
  'कर्नाटक': 'Karnataka',
};

export function detectLanguageFromText(text = '') {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  if (/\b(mera|meri|kisan|paani|bijli|nahi|hai|hoon|hu|shikayat|yojana|milenge|karo|gaon)\b/i.test(text)) {
    return 'hi-IN';
  }
  return 'en-IN';
}

function extractNumberBefore(text, patterns) {
  for (const regex of patterns) {
    const m = text.match(regex);
    if (m && m[1]) {
      const cleaned = m[1].replace(/,/g, '');
      const num = Number(cleaned);
      if (!Number.isNaN(num)) return num;
    }
  }
  return null;
}

export function parseFallbackInput({ text = '', language = '' }) {
  const trimmed = (text || '').trim();
  const lower = trimmed.toLowerCase();
  const detectedLanguage = language || detectLanguageFromText(trimmed);

  const isComplaint =
    /(complaint|grievance|shikayat|darj|broken|outage|pothole|garbage|leak|not coming|not received|nahi aa raha|kharab|ఫిర్యాదు|సమస్య|నీరు రావడం|కరెంటు లేదు|शिकायत|खराब|नहीं आ रहा)/i.test(
      trimmed
    );

  const intent = isComplaint ? 'file_complaint' : 'scheme_discovery';
  const extractedProfile = {};

  // Age extraction (English, Hindi/Hinglish, Telugu)
  const age = extractNumberBefore(trimmed, [
    /(?:age|umr|umar)\s*(?:is|:)?\s*(\d{1,2})/i,
    /(\d{1,2})\s*(?:years?\s*old|yrs?|saal|sal|సంవత్సరాలు|ఏళ్లు|साल|वर्ष)/i,
    /(?:నాకు|వయస్సు)\s*(\d{1,2})/,
    /(?:मेरी उम्र|उम्र)\s*(\d{1,2})/,
  ]);
  if (age && age >= 1 && age <= 115) extractedProfile.age = age;

  // State extraction
  for (const st of STATES) {
    if (lower.includes(st.toLowerCase())) {
      extractedProfile.state = st;
      break;
    }
  }
  if (!extractedProfile.state) {
    for (const [alias, canonical] of Object.entries(STATE_ALIASES)) {
      if (trimmed.includes(alias) || new RegExp(`\\b${alias}\\b`, 'i').test(trimmed)) {
        extractedProfile.state = canonical;
        break;
      }
    }
  }

  // Area type
  if (/(rural|village|gaon|gramin|గ్రామీణ|గ్రామం|పల్లె|गाँव|ग्रामीण)/i.test(trimmed)) {
    extractedProfile.areaType = 'rural';
  } else if (/(urban|city|town|ward|municipal|పట్టణ|నగరం|शहर|शहरी|वार्ड)/i.test(trimmed)) {
    extractedProfile.areaType = 'urban';
  }

  // Gender & marital status
  if (/(widow|vidhwa|వితంతువు|विधवा)/i.test(trimmed)) {
    extractedProfile.gender = 'female';
    extractedProfile.maritalStatus = 'widow';
  } else if (/(female|woman|mahila|lady|pregnant|గర్భిణీ|మహిళ|महिला|औरत|गर्भवती)/i.test(trimmed)) {
    extractedProfile.gender = 'female';
  } else if (/(^|\s)(male|man|purush|పురుషుడు|पुरुष)(\s|$)/i.test(trimmed)) {
    extractedProfile.gender = 'male';
  }

  if (/(pregnant|expecting|గర్భిణీ|గర్భవతి|गर्भवती)/i.test(trimmed)) {
    extractedProfile.isPregnant = true;
    extractedProfile.gender = 'female';
  }

  // Occupation
  if (/(farmer|kisan|cultivator|రైతు|రైతును|किसान|खेती)/i.test(trimmed)) {
    extractedProfile.occupation = 'farmer';
  } else if (/(student|college|studying|విద్యార్థి|చదువుతున్నాను|छात्र|पढ़ाई)/i.test(trimmed)) {
    extractedProfile.occupation = 'student';
  } else if (/(street vendor|hawker|thela|వీధి వ్యాపారి|रेहड़ी)/i.test(trimmed)) {
    extractedProfile.occupation = 'street_vendor';
  } else if (/(artisan|carpenter|tailor|potter|weaver|చేతివృత్తి|कारीगर)/i.test(trimmed)) {
    extractedProfile.occupation = 'artisan';
  } else if (/(daily wage|labour|mazdoor|కూలి|मजदूर)/i.test(trimmed)) {
    extractedProfile.occupation = 'daily_wage';
  } else if (/(shop|business|self.?employed|dukan|వ్యాపారం|दुकान|व्यापार)/i.test(trimmed)) {
    extractedProfile.occupation = 'self_employed';
  }

  // Land ownership (acres / hectares / bigha)
  const acres = extractNumberBefore(trimmed, [
    /(\d+(?:\.\d+)?)\s*(?:acres?|ekad|ఎకరాల|ఎకరం|एकड़)/i,
  ]);
  const hectares = extractNumberBefore(trimmed, [
    /(\d+(?:\.\d+)?)\s*(?:hectares?|ha|హెక్టార్ల|हेक्टेयर)/i,
  ]);
  if (hectares !== null) {
    extractedProfile.ownsLandHectares = Number(hectares.toFixed(2));
  } else if (acres !== null) {
    extractedProfile.ownsLandHectares = Number((acres * 0.4047).toFixed(2));
  }

  // Income parsing (lakh / thousand / raw)
  const lakhMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|లక్షల|లక్ష|लाख)/i);
  const kMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand|hazaar|వేల|हजार)\b/i);
  const inrMatch = trimmed.match(/(?:income|ఆదాయం|आय|salary|earn(?:ing)?|kamai)[^\d]{0,25}([\d,]{4,8})/i)
    || trimmed.match(/([\d,]{4,8})\s*(?:rupees|rs|inr|రూపాయలు|रुपये)/i);

  if (lakhMatch) {
    extractedProfile.annualIncomeINR = Math.round(Number(lakhMatch[1]) * 100000);
  } else if (kMatch) {
    extractedProfile.annualIncomeINR = Math.round(Number(kMatch[1]) * 1000);
  } else if (inrMatch) {
    extractedProfile.annualIncomeINR = Number(inrMatch[1].replace(/,/g, ''));
  }

  // Category & special flags
  if (/\bSC\b/i.test(trimmed)) extractedProfile.category = 'SC';
  else if (/\bST\b/i.test(trimmed)) extractedProfile.category = 'ST';
  else if (/\bOBC\b/i.test(trimmed)) extractedProfile.category = 'OBC';
  else if (/\bEWS\b/i.test(trimmed)) extractedProfile.category = 'EWS';
  else if (/\bGeneral\b/i.test(trimmed)) extractedProfile.category = 'General';

  if (/\bBPL\b|below poverty|antyodaya|తెల్ల రేషన్|బీపీఎల్|बीपीएल/i.test(trimmed)) {
    extractedProfile.isBPL = true;
  }
  if (/(disab|divyang|handicap|దివ్యాంగ|వికలాంగ|दिव्यांग)/i.test(trimmed)) {
    extractedProfile.hasDisability = true;
  }
  if (/(girl child|daughter|ఆడపిల్ల|కూతురు|बेटी)/i.test(trimmed)) {
    extractedProfile.hasGirlChild = true;
    const gAge = extractNumberBefore(trimmed, [/(?:daughter|girl|కూతురు|बेटी)[^\d]{0,15}(\d{1,2})/i]);
    if (gAge !== null) extractedProfile.girlChildAge = gAge;
  }

  // Complaint field extraction
  let complaint = null;
  if (isComplaint) {
    const wardMatch = trimmed.match(/(?:ward\s*(?:no\.?|number)?\s*\d+[^,.]*|వార్డు\s*\d+[^,.]*|वार्ड\s*\d+[^,.]*)/i);
    const durMatch = trimmed.match(/(\d+\s*(?:days?|weeks?|months?|రోజులుగా|వారాలుగా|दिनों|सप्ताह|महीने))/i);
    complaint = {
      issueSummary: trimmed,
      location: wardMatch ? wardMatch[0].trim() : extractedProfile.state || '',
      duration: durMatch ? durMatch[1].trim() : '',
    };
  }

  return {
    transcript: trimmed,
    detectedLanguage,
    intent,
    extractedProfile,
    complaint,
    engineMode: 'deterministic-fallback',
  };
}

export function buildGroundedReply({ language, intent, evaluation, complaintResult }) {
  const lang = language || 'en-IN';
  const eligible = evaluation?.eligible || [];
  const insufficient = evaluation?.insufficient || [];

  if (intent === 'file_complaint' && complaintResult) {
    if (lang === 'te-IN') {
      return `మీ ఫిర్యాదును "${complaintResult.department.departmentName}" కు రూట్ చేశాము (SLA: ${complaintResult.department.slaDays} రోజులు). సిద్ధత స్కోరు: ${complaintResult.readinessScore}/100. దయచేసి వివరాలు సరిచూసి అధికారిక పోర్టల్ (${complaintResult.department.officialPortal}) ద్వారా సమర్పించండి లేదా PDF డౌన్‌లోడ్ చేసుకోండి.`;
    }
    if (lang === 'hi-IN') {
      return `आपकी शिकायत "${complaintResult.department.departmentName}" के लिए तैयार है (SLA: ${complaintResult.department.slaDays} दिन)। तैयारी स्कोर: ${complaintResult.readinessScore}/100। कृपया विवरण जांचें और आधिकारिक पोर्टल (${complaintResult.department.officialPortal}) पर जमा करें या PDF डाउनलोड करें।`;
    }
    return `Your complaint draft has been routed to ${complaintResult.department.departmentName} (Citizen Charter SLA: ${complaintResult.department.slaDays} days). Readiness Score: ${complaintResult.readinessScore}/100. Please review and confirm before submitting via ${complaintResult.department.officialPortal}.`;
  }

  const topNames = eligible.slice(0, 4).map((e) => e.scheme.shortName).join(', ');
  const nextQ = evaluation?.recommendedNextQuestions?.[0];

  if (lang === 'te-IN') {
    const base =
      eligible.length > 0
        ? `నియమాల ఆధారంగా మీరు ${eligible.length} పథకాలకు అర్హులు కావచ్చు: ${topNames}.`
        : `ప్రస్తుత వివరాల ప్రకారం ${insufficient.length} పథకాల అర్హత తనిఖీ చేయడానికి మరికొంత సమాచారం అవసరం.`;
    const followUp = nextQ ? ` తదుపరి ప్రశ్న: ${nextQ.te}` : '';
    return `${base}${followUp}`;
  }

  if (lang === 'hi-IN') {
    const base =
      eligible.length > 0
        ? `नियमों की जांच के अनुसार आप ${eligible.length} योजनाओं के लिए संभावित रूप से पात्र हैं: ${topNames}।`
        : `आपकी पात्रता की पुष्टि के लिए ${insufficient.length} योजनाओं में कुछ और जानकारी चाहिए।`;
    const followUp = nextQ ? ` अगला प्रश्न: ${nextQ.hi}` : '';
    return `${base}${followUp}`;
  }

  const base =
    eligible.length > 0
      ? `Based on verified rule checks, you appear potentially eligible for ${eligible.length} scheme(s): ${topNames}.`
      : `I checked all ${evaluation?.summary?.totalSchemes || 19} verified schemes and need a few more details for ${insufficient.length} scheme(s).`;
  const followUp = nextQ ? ` Next question: ${nextQ.en}` : '';
  return `${base}${followUp}`;
}
