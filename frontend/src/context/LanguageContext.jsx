import React, { createContext, useContext, useEffect, useState } from 'react';

const TRANSLATIONS = {
  en: {
    langName: 'English',
    admissionsBadge: 'Admissions',
    admissionsBar: 'Admissions Open — Explore Programs or Submit Your Online Application',
    applyNow: 'Apply Now',
    trackApp: 'Track Application',
    verifyCert: 'Verify Certificate',
    navHome: 'Home',
    navAbout: 'About',
    navAcademics: 'Academics',
    navAdmissions: 'Admissions',
    navCampus: 'Campus',
    navCommunity: 'Community',
    navContact: 'Contact',
    navErp: 'School ERP',
    portalStudent: 'Student Portal',
    portalParent: 'Parent Portal',
    portalStaff: 'Staff Portal',
    navApply: 'Application',
    heroBadge: 'Architectural Virtual Campus',
    demoBadge: 'Sample Campus Demonstration',
    heroTitle: 'Step Inside. Explore. Experience Excellence.',
    heroSubtitle: 'Discover our learning spaces, explore our facilities and experience our campus through an immersive virtual journey.',
    ctaExplore: 'Explore Our Campus',
    ctaTour: 'Start 360° Tour',
    ctaApply: 'Apply for Admission',
    walkthroughEyebrow: 'Interactive Virtual Walkthrough',
    walkthroughTitle: 'Campus Tour & Facilities',
    walkthroughHint: 'Use interactive hotspots, room pills, mouse drag (360°), or arrow keys to explore',
    walkthroughCountLabel: 'Walkthrough',
    modePano: 'Interactive 360° Panorama',
    modeGlb: '3D Architectural Model',
    modePhoto: 'Wide-Angle Architectural View',
    roomInfo: 'Room Info',
    facilitiesTitle: 'Facilities Available',
    locationPhotosTitle: 'Location Photographs',
    prevBtn: 'Prev',
    nextPrefix: 'Next',
    footerInstitution: 'Institution',
    footerAcademics: 'Academics',
    footerAdmissions: 'Admissions',
    footerLegal: 'Quick Links & Legal',
    mobileHome: 'Home',
    mobileAcademics: 'Academics',
    mobileApply: 'Apply',
    mobileContact: 'Contact',
  },
  mr: {
    langName: 'मराठी',
    admissionsBadge: 'प्रवेश',
    admissionsBar: 'प्रवेश सुरू — अभ्यासक्रम पहा किंवा ऑनलाइन अर्ज करा',
    applyNow: 'अर्ज करा',
    trackApp: 'अर्ज स्थिती पहा',
    verifyCert: 'प्रमाणपत्र पडताळा',
    navHome: 'मुख्यपृष्ठ',
    navAbout: 'आमच्याबद्दल',
    navAcademics: 'शैक्षणिक',
    navAdmissions: 'प्रवेश',
    navCampus: 'कॅम्पस',
    navCommunity: 'समुदाय',
    navContact: 'संपर्क',
    navErp: 'शाळा ईआरपी',
    portalStudent: 'विद्यार्थी पोर्टल',
    portalParent: 'पालक पोर्टल',
    portalStaff: 'शिक्षक / कर्मचारी पोर्टल',
    navApply: 'अर्ज करा',
    heroBadge: 'आर्किटेक्चरल व्हर्च्युअल कॅम्पस',
    demoBadge: 'नमुना कॅम्पस प्रात्यक्षिक',
    heroTitle: 'आत या. कॅम्पस पहा. उत्कृष्टतेचा अनुभव घ्या.',
    heroSubtitle: 'आमची शिक्षण केंद्रे, आधुनिक सुविधा आणि संपूर्ण शाळा परिसराचा थेट व्हर्च्युअल अनुभव घ्या.',
    ctaExplore: 'कॅम्पस पहा',
    ctaTour: '३६०° टूर सुरू करा',
    ctaApply: 'प्रवेशासाठी अर्ज करा',
    walkthroughEyebrow: 'इंटरअ‍ॅक्टिव्ह व्हर्च्युअल सफर',
    walkthroughTitle: 'शाळा परिसर व सुविधा सफर',
    walkthroughHint: 'एक्सप्लोर करण्यासाठी हॉटस्पॉट्स, खोली बटणे, माऊस ड्रॅग (३६०°) किंवा बाण बटणे वापरा',
    walkthroughCountLabel: 'टप्पे',
    modePano: 'इंटरअ‍ॅक्टिव्ह ३६०° पॅनोरमा',
    modeGlb: '३डी वास्तुशिल्प मॉडेल',
    modePhoto: 'वाइड-अँगल कॅम्पस दृश्य',
    roomInfo: 'माहिती',
    facilitiesTitle: 'उपलब्ध सुविधा',
    locationPhotosTitle: 'परिसराची छायाचित्रे',
    prevBtn: 'मागे',
    nextPrefix: 'पुढे',
    footerInstitution: 'संस्था',
    footerAcademics: 'शैक्षणिक',
    footerAdmissions: 'प्रवेश',
    footerLegal: 'महत्त्वाचे दुवे',
    mobileHome: 'मुख्यपृष्ठ',
    mobileAcademics: 'शैक्षणिक',
    mobileApply: 'अर्ज',
    mobileContact: 'संपर्क',
  },
  hi: {
    langName: 'हिन्दी',
    admissionsBadge: 'प्रवेश',
    admissionsBar: 'प्रवेश प्रारंभ — पाठ्यक्रम देखें या ऑनलाइन आवेदन जमा करें',
    applyNow: 'आवेदन करें',
    trackApp: 'आवेदन ट्रैक करें',
    verifyCert: 'प्रमाणपत्र सत्यापित करें',
    navHome: 'होम',
    navAbout: 'हमारे बारे में',
    navAcademics: 'शैक्षणिक',
    navAdmissions: 'प्रवेश',
    navCampus: 'परिसर',
    navCommunity: 'समुदाय',
    navContact: 'संपर्क',
    navErp: 'स्कूल ईआरपी',
    portalStudent: 'छात्र पोर्टल',
    portalParent: 'अभिभावक पोर्टल',
    portalStaff: 'स्टाफ पोर्टल',
    navApply: 'आवेदन',
    heroBadge: 'आर्किटेक्चरल वर्चुअल कैंपस',
    demoBadge: 'सैंपल कैंपस डेमो',
    heroTitle: 'अंदर आएं। कैंपस देखें। उत्कृष्टता का अनुभव करें।',
    heroSubtitle: 'हमारे आधुनिक शिक्षण कक्ष, प्रयोगशालाएँ और संपूर्ण विद्यालय परिसर की जीवंत वर्चुअल सैर करें।',
    ctaExplore: 'परिसर देखें',
    ctaTour: '360° टूर शुरू करें',
    ctaApply: 'प्रवेश के लिए आवेदन करें',
    walkthroughEyebrow: 'इंटरैक्टिव वर्चुअल वॉकथ्रू',
    walkthroughTitle: 'विद्यालय परिसर एवं सुविधाएँ',
    walkthroughHint: 'देखने के लिए हॉटस्पॉट, रूम बटन, माउस ड्रैग (360°) या एरो कुंजी का उपयोग करें',
    walkthroughCountLabel: 'कदम',
    modePano: 'इंटरैक्टिव 360° पैनोरमा',
    modeGlb: '3D आर्किटेक्चरल मॉडल',
    modePhoto: 'वाइड-एंगल परिसर दृश्य',
    roomInfo: 'जानकारी',
    facilitiesTitle: 'उपलब्ध सुविधाएँ',
    locationPhotosTitle: 'स्थान की तस्वीरें',
    prevBtn: 'पिछला',
    nextPrefix: 'अगला',
    footerInstitution: 'संस्थान',
    footerAcademics: 'शैक्षणिक',
    footerAdmissions: 'प्रवेश',
    footerLegal: 'त्वरित लिंक',
    mobileHome: 'होम',
    mobileAcademics: 'शैक्षणिक',
    mobileApply: 'आवेदन',
    mobileContact: 'संपर्क',
  },
};

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
});

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('school_lang');
      return TRANSLATIONS[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('school_lang', language);
    } catch {
      // Ignore storage error
    }
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
