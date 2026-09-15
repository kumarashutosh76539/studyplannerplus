import { ArrowLeft, ShieldCheck, Scale, Copyright as CopyrightIcon, Lock, Gavel, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";
import { useLanguage } from "@/contexts/LanguageContext";

const Section = ({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) => (
  <section className="bg-card rounded-2xl border border-border/60 p-5 md:p-6 shadow-sm">
    <div className="flex items-center gap-2.5 mb-3">
      <span className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
        <Icon className="h-4.5 w-4.5 text-primary" />
      </span>
      <h2 className="font-display font-bold text-foreground text-base md:text-lg">{title}</h2>
    </div>
    <div className="text-sm text-muted-foreground leading-relaxed space-y-2.5">{children}</div>
  </section>
);

const CopyrightPage = () => {
  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title={"Copyright & Intellectual Property | StudyPlanner+"}
        description={"Copyright notice, intellectual property rights, trademark and legal protection covering the StudyPlanner+ platform, its concept, workflow, content and software."}
        path={"/copyright"}
      />
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-display font-bold">{t("Copyright & Legal Protection", "कॉपीराइट और कानूनी संरक्षण")}</h1>
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => setLanguage(language === "english" ? "hindi" : "english")}>
          {language === "english" ? "हिंदी" : "English"}
        </Button>
      </div>

      <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-4">
        <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-secondary/10 p-5 md:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary mb-2">{t("Official Notice", "आधिकारिक सूचना")}</p>
          <p className="text-lg md:text-xl font-display font-black text-foreground leading-snug">
            © {year} StudyPlanner+. {t("All rights reserved.", "सर्वाधिकार सुरक्षित।")}
          </p>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {t(
              "StudyPlanner+ — including its name, logo, concept, design, user interface, study-planning workflow, scheduling logic, quiz and mock-test system, generated learning content, source code, databases and documentation — is the exclusive intellectual property of the owner of StudyPlanner+ and is protected under Indian and international law.",
              "StudyPlanner+—जिसमें इसका नाम, लोगो, संकल्पना, डिज़ाइन, उपयोगकर्ता इंटरफ़ेस, अध्ययन-योजना कार्यप्रवाह, समय-सारिणी तर्क, क्विज़ एवं मॉक टेस्ट प्रणाली, तैयार शिक्षण सामग्री, स्रोत कोड, डेटाबेस और दस्तावेज़ शामिल हैं—StudyPlanner+ के स्वामी की विशिष्ट बौद्धिक संपदा है और भारतीय तथा अंतरराष्ट्रीय कानूनों के अंतर्गत संरक्षित है।"
            )}
          </p>
          <p className="text-[11px] text-muted-foreground mt-3">{t("Last updated", "अंतिम अद्यतन")}: {new Date().toLocaleDateString(language === "hindi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>

        <Section icon={CopyrightIcon} title={t("1. Ownership of Work", "1. रचनाओं का स्वामित्व")}>
          <p>
            {t("All original works published on this platform—including text, layout, graphics, icons, illustrations, screenshots, audio, question banks, study notes, plan templates, brand assets and software code—are owned by StudyPlanner+.", "इस प्लेटफ़ॉर्म पर प्रकाशित सभी मौलिक रचनाएँ—पाठ, विन्यास, ग्राफ़िक्स, चिह्न, चित्र, स्क्रीनशॉट, ऑडियो, प्रश्न-संग्रह, अध्ययन नोट्स, योजना प्रारूप, ब्रांड सामग्री और सॉफ़्टवेयर कोड—StudyPlanner+ के स्वामित्व में हैं।")}
          </p>
          <p>
            {t("Copyright exists automatically from creation under Section 13 of the Copyright Act, 1957; registration is not required for ownership or enforcement.", "कॉपीराइट अधिनियम, 1957 की धारा 13 के अंतर्गत रचना के निर्माण के क्षण से ही कॉपीराइट लागू होता है; स्वामित्व या प्रवर्तन के लिए पंजीकरण अनिवार्य नहीं है।")}
          </p>
        </Section>

        <Section icon={ShieldCheck} title={t("2. Idea, Concept & Workflow Are Reserved", "2. विचार, संकल्पना और कार्यप्रवाह सुरक्षित हैं")}>
          <p>
            {t("The StudyPlanner+ product concept and complete workflow—including exam selection, syllabus structuring, adaptive scheduling, revision cycles, daily topics, score-based completion, retries, mock-test analytics and weak-topic insights—constitute proprietary know-how, confidential business methods and trade secrets.", "StudyPlanner+ की उत्पाद संकल्पना और संपूर्ण कार्यप्रवाह—परीक्षा चयन, पाठ्यक्रम संरचना, अनुकूल समय-सारिणी, पुनरावृत्ति चक्र, दैनिक विषय, अंक-आधारित पूर्णता, पुनः प्रयास, मॉक टेस्ट विश्लेषण और कमजोर विषयों की जानकारी—स्वामित्वयुक्त ज्ञान, गोपनीय व्यावसायिक विधियाँ और व्यापार रहस्य हैं।")}
          </p>
          <p>
            {t("Copying, cloning, re-implementing, reverse-engineering, decompiling, scraping, framing, white-labelling, or creating a derivative or substantially similar product or service is prohibited without the owner's prior written licence.", "स्वामी की पूर्व लिखित अनुमति के बिना इस प्लेटफ़ॉर्म की नकल, क्लोनिंग, पुनः निर्माण, रिवर्स-इंजीनियरिंग, डीकम्पाइलिंग, डेटा स्क्रैपिंग, फ़्रेमिंग, व्हाइट-लेबलिंग या इससे मिलता-जुलता उत्पाद अथवा सेवा बनाना पूर्णतः निषिद्ध है।")}
          </p>
        </Section>

        <Section icon={Scale} title={t("3. Governing Acts & Rules", "3. लागू अधिनियम और नियम")}>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{t("The Copyright Act, 1957 (including Sections 13, 14, 51, 55, 63, 63B, 65A and 65B) and Copyright Rules, 2013.", "कॉपीराइट अधिनियम, 1957 (धारा 13, 14, 51, 55, 63, 63B, 65A और 65B सहित) तथा कॉपीराइट नियम, 2013।")}</li>
            <li>{t("The Trade Marks Act, 1999 protects the StudyPlanner+ name, logo and brand identity.", "ट्रेड मार्क्स अधिनियम, 1999 StudyPlanner+ के नाम, लोगो और ब्रांड पहचान की रक्षा करता है।")}</li>
            <li>{t("The Patents Act, 1970 and Designs Act, 2000 apply where relevant to technical implementation and visual design.", "पेटेंट अधिनियम, 1970 और डिज़ाइन अधिनियम, 2000 तकनीकी कार्यान्वयन तथा दृश्य डिज़ाइन पर जहाँ लागू हों, प्रभावी हैं।")}</li>
            <li>{t("The Information Technology Act, 2000 and applicable IT Rules cover unauthorised access, data extraction, fraud and unlawful disclosure.", "सूचना प्रौद्योगिकी अधिनियम, 2000 और लागू आईटी नियम अनधिकृत पहुँच, डेटा निष्कर्षण, धोखाधड़ी और अवैध प्रकटीकरण पर लागू होते हैं।")}</li>
            <li>{t("The Digital Personal Data Protection Act, 2023 governs lawful processing and protection of personal data.", "डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 व्यक्तिगत डेटा के वैध प्रसंस्करण और सुरक्षा को नियंत्रित करता है।")}</li>
            <li>{t("The Indian Contract Act, 1872, Bharatiya Nyaya Sanhita, 2023, Consumer Protection Act, 2019 and E-Commerce Rules, 2020 apply where relevant.", "भारतीय संविदा अधिनियम, 1872, भारतीय न्याय संहिता, 2023, उपभोक्ता संरक्षण अधिनियम, 2019 और ई-कॉमर्स नियम, 2020 जहाँ प्रासंगिक हों, लागू होते हैं।")}</li>
            <li>{t("International protection includes the Berne Convention, WIPO Copyright Treaty, TRIPS Agreement and applicable DMCA procedures.", "अंतरराष्ट्रीय संरक्षण में बर्न कन्वेंशन, डब्ल्यूआईपीओ कॉपीराइट संधि, ट्रिप्स समझौता और लागू डीएमसीए प्रक्रियाएँ शामिल हैं।")}</li>
          </ul>
        </Section>

        <Section icon={Lock} title={t("4. Limited Licence to Users", "4. उपयोगकर्ताओं को सीमित लाइसेंस")}>
          <p>
            {t("Registered users receive a personal, non-exclusive, non-transferable and revocable licence to use StudyPlanner+ only for their own exam preparation. No ownership is transferred.", "पंजीकृत उपयोगकर्ताओं को केवल अपनी परीक्षा तैयारी के लिए StudyPlanner+ उपयोग करने का व्यक्तिगत, गैर-विशिष्ट, अहस्तांतरणीय और वापस लिया जा सकने वाला लाइसेंस मिलता है। इससे कोई स्वामित्व हस्तांतरित नहीं होता।")}
          </p>
          <p>{t("Without written permission, you may not:", "लिखित अनुमति के बिना आप निम्न कार्य नहीं कर सकते:")}</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{t("copy, publish, distribute, sell, rent or sublicense any part of the platform or its content;", "प्लेटफ़ॉर्म या उसकी सामग्री के किसी भाग की नकल, प्रकाशन, वितरण, बिक्री, किराया या उप-लाइसेंस;")}</li>
            <li>{t("use automated tools, bots or scripts to extract syllabi, plans, notes, questions or data;", "पाठ्यक्रम, योजनाएँ, नोट्स, प्रश्न या डेटा निकालने के लिए स्वचालित उपकरण, बॉट या स्क्रिप्ट का उपयोग;")}</li>
            <li>{t("share, resell or commercially exploit study material, quizzes or mock tests;", "अध्ययन सामग्री, क्विज़ या मॉक टेस्ट साझा, पुनर्विक्रय या व्यावसायिक रूप से उपयोग;")}</li>
            <li>{t("remove or alter copyright, trademark or ownership notices; or", "कॉपीराइट, ट्रेडमार्क या स्वामित्व सूचना हटाना या बदलना; अथवा")}</li>
            <li>{t("use the brand, logo or screenshots to imply endorsement or affiliation.", "समर्थन या संबद्धता दिखाने के लिए ब्रांड, लोगो या स्क्रीनशॉट का उपयोग।")}</li>
          </ul>
        </Section>

        <Section icon={Gavel} title={t("5. Enforcement & Remedies", "5. प्रवर्तन और उपचार")}>
          <p>
            {t("Infringement may lead to injunctions, seizure, damages, account of profits, criminal prosecution, platform or app-store takedowns, domain complaints and recovery of legal costs.", "उल्लंघन की स्थिति में निषेधाज्ञा, जब्ती, क्षतिपूर्ति, लाभ का हिसाब, आपराधिक अभियोजन, प्लेटफ़ॉर्म या ऐप-स्टोर से हटाने की कार्रवाई, डोमेन शिकायत और कानूनी खर्च की वसूली की जा सकती है।")}
          </p>
          <p>
            {t("Access logs, audit trails, version history and timestamped records may be retained as electronic evidence under applicable Indian evidence law.", "प्रवेश अभिलेख, लेखा-परीक्षण क्रम, संस्करण इतिहास और समय-मुद्रित रिकॉर्ड लागू भारतीय साक्ष्य कानून के अंतर्गत इलेक्ट्रॉनिक साक्ष्य के रूप में सुरक्षित रखे जा सकते हैं।")}
          </p>
        </Section>

        <Section icon={AlertTriangle} title={t("6. Third-Party Content & Fair Dealing", "6. तृतीय-पक्ष सामग्री और उचित उपयोग")}>
          <p>
            {t("Exam, board and organisation names are used only for identification. StudyPlanner+ is independent and is not affiliated with, endorsed by or sponsored by any examination authority. Their marks belong to their respective owners.", "परीक्षा, बोर्ड और संस्थाओं के नाम केवल पहचान के लिए उपयोग किए जाते हैं। StudyPlanner+ एक स्वतंत्र तैयारी मंच है और किसी परीक्षा प्राधिकरण से संबद्ध, समर्थित या प्रायोजित नहीं है। उनके चिह्न उनके संबंधित स्वामियों के हैं।")}
          </p>
          <p>
            {t("Limited quotation for private study, research, criticism or review is permitted under Section 52 of the Copyright Act, 1957 with clear attribution.", "कॉपीराइट अधिनियम, 1957 की धारा 52 के अंतर्गत निजी अध्ययन, शोध, आलोचना या समीक्षा हेतु सीमित उद्धरण स्पष्ट श्रेय के साथ अनुमत है।")}
          </p>
        </Section>

        <Section icon={ShieldCheck} title={t("7. Reporting Infringement / Permissions", "7. उल्लंघन की सूचना / अनुमति")}>
          <p>
            {t("To report infringement, notify us about content affecting your rights, or request a licence, contact us through the Contact page. Include the URL, work description and proof of ownership. Verified complaints are handled within a reasonable time under applicable law.", "उल्लंघन की सूचना देने, आपके अधिकारों को प्रभावित करने वाली सामग्री बताने या लाइसेंस माँगने के लिए संपर्क पेज से हमसे संपर्क करें। यूआरएल, रचना का विवरण और स्वामित्व प्रमाण शामिल करें। सत्यापित शिकायतों पर लागू कानून के अनुसार उचित समय में कार्रवाई की जाती है।")}
          </p>
        </Section>

        <div className="rounded-2xl border border-border/60 bg-muted/40 p-4 text-[11px] text-muted-foreground leading-relaxed">
          {t("This page is a statement of rights and is not legal advice. Disputes are subject to Indian law and the jurisdiction of competent courts at the owner's place of business.", "यह पृष्ठ अधिकारों का विवरण है, कानूनी सलाह नहीं। विवाद भारतीय कानून और स्वामी के व्यवसाय-स्थान के सक्षम न्यायालयों के क्षेत्राधिकार के अधीन होंगे।")}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/terms")}>{t("Terms & Conditions", "नियम और शर्तें")}</Button>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/privacy-policy")}>{t("Privacy Policy", "गोपनीयता नीति")}</Button>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/contact")}>{t("Contact", "संपर्क")}</Button>
        </div>
      </div>
    </div>
  );
};

export default CopyrightPage;
