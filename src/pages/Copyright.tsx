import { ArrowLeft, ShieldCheck, Scale, Copyright as CopyrightIcon, Lock, Gavel, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Seo from "@/components/Seo";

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
        <h1 className="text-lg font-display font-bold">Copyright & Legal Protection</h1>
      </div>

      <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-4">
        <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-secondary/10 p-5 md:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary mb-2">Official Notice</p>
          <p className="text-lg md:text-xl font-display font-black text-foreground leading-snug">
            © {year} StudyPlanner+. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            StudyPlanner+ — including its name, logo, concept, design, user interface, study-planning workflow,
            scheduling logic, quiz and mock-test system, generated learning content, source code, databases and
            documentation — is the exclusive intellectual property of the owner of StudyPlanner+ and is protected
            under Indian and international law.
          </p>
          <p className="text-[11px] text-muted-foreground mt-3">Last updated: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>

        <Section icon={CopyrightIcon} title="1. Ownership of Work">
          <p>
            All original works published on this platform — text, layout, graphics, icons, illustrations,
            screenshots, audio, question banks, study notes, plan templates, brand assets and software code —
            are original works of authorship owned by StudyPlanner+.
          </p>
          <p>
            Copyright subsists automatically from the moment of creation under Section 13 of the Copyright Act,
            1957; registration is not a precondition to ownership or enforcement.
          </p>
        </Section>

        <Section icon={ShieldCheck} title="2. Idea, Concept & Workflow Are Reserved">
          <p>
            The StudyPlanner+ product concept and its end-to-end workflow — exam selection, automatic syllabus
            structuring, day-wise adaptive scheduling with rest days and revision cycles, daily topic delivery,
            score-gated topic completion, retry and rescheduling rules, mock-test analytics, streaks and weak-topic
            insights — constitute proprietary know-how, confidential business methods and trade secrets.
          </p>
          <p>
            Copying, cloning, re-implementing, reverse-engineering, decompiling, scraping, framing, white-labelling
            or creating a derivative or substantially similar product or service based on this platform, in whole or
            in part, is strictly prohibited without prior written licence from the owner.
          </p>
        </Section>

        <Section icon={Scale} title="3. Governing Acts & Rules">
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong className="text-foreground">The Copyright Act, 1957</strong> (as amended, incl. 2012) — Sections 13, 14, 51 (infringement), 55 (civil remedies), 63 &amp; 63B (criminal offences, imprisonment up to 3 years and fine), 65A/65B (circumvention of technological protection measures and rights management information).</li>
            <li><strong className="text-foreground">The Copyright Rules, 2013</strong> — procedure for registration, licensing and takedown.</li>
            <li><strong className="text-foreground">The Trade Marks Act, 1999</strong> — protection of the "StudyPlanner+" name, wordmark, logo and brand identity; Sections 29 (infringement) and 134/135 (suits and reliefs), plus passing-off at common law.</li>
            <li><strong className="text-foreground">The Patents Act, 1970</strong> and <strong className="text-foreground">The Designs Act, 2000</strong> — to the extent applicable to technical implementation and visual design of the interface.</li>
            <li><strong className="text-foreground">The Information Technology Act, 2000</strong> — Sections 43 &amp; 66 (unauthorised access, data extraction, damage to computer resource), 66C/66D (identity and impersonation fraud), 72A (disclosure of information in breach of contract), 79 read with the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.</li>
            <li><strong className="text-foreground">The Digital Personal Data Protection Act, 2023</strong> — lawful processing and protection of user personal data.</li>
            <li><strong className="text-foreground">The Indian Contract Act, 1872</strong> — Section 27 and enforceability of the Terms of Use, licence conditions and confidentiality undertakings.</li>
            <li><strong className="text-foreground">The Bharatiya Nyaya Sanhita, 2023</strong> — provisions relating to cheating, criminal breach of trust and forgery, where applicable.</li>
            <li><strong className="text-foreground">The Consumer Protection Act, 2019</strong> and <strong className="text-foreground">Consumer Protection (E-Commerce) Rules, 2020</strong> — fair digital commerce obligations.</li>
            <li><strong className="text-foreground">International:</strong> the Berne Convention, the WIPO Copyright Treaty and the TRIPS Agreement extend this protection to all member countries; DMCA notices apply to infringing copies hosted in the United States.</li>
          </ul>
        </Section>

        <Section icon={Lock} title="4. Limited Licence to Users">
          <p>
            Registered users receive a personal, non-exclusive, non-transferable, revocable licence to use
            StudyPlanner+ solely for their own exam preparation. This licence does not transfer any ownership.
          </p>
          <p>You may not, without written permission:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>reproduce, republish, distribute, sell, rent or sub-licence any part of the platform or its content;</li>
            <li>use automated tools, bots or scripts to extract syllabi, plans, notes, questions or any data;</li>
            <li>share, resell or commercially exploit generated study material, quizzes or mock tests;</li>
            <li>remove, obscure or alter any copyright, trademark or ownership notice;</li>
            <li>use the brand name, logo or screenshots to imply endorsement or affiliation.</li>
          </ul>
        </Section>

        <Section icon={Gavel} title="5. Enforcement & Remedies">
          <p>
            Infringement will be pursued to the fullest extent of law. Available remedies include permanent and
            interim injunctions, Anton Piller and John Doe orders, seizure of infringing material, damages and
            account of profits, statutory criminal prosecution, platform and app-store takedown notices, domain
            complaints under the INDRP/UDRP, and recovery of legal costs.
          </p>
          <p>
            All access is logged. Server logs, audit trails, version history and timestamped records are maintained
            as admissible electronic evidence under Section 65B of the Indian Evidence Act, 1872 / the corresponding
            provisions of the Bharatiya Sakshya Adhiniyam, 2023.
          </p>
        </Section>

        <Section icon={AlertTriangle} title="6. Third-Party Content & Fair Dealing">
          <p>
            Exam names, board names and organisation names (for example UPSC, SSC, NTA, CBSE) are used only for
            identification and descriptive purposes. StudyPlanner+ is an independent preparation platform and is not
            affiliated with, endorsed by or sponsored by any examination authority. All such marks remain the
            property of their respective owners.
          </p>
          <p>
            Limited quotation for private study, research, criticism or review is permitted under Section 52 of the
            Copyright Act, 1957, provided clear attribution to StudyPlanner+ is given.
          </p>
        </Section>

        <Section icon={ShieldCheck} title="7. Reporting Infringement / Permissions">
          <p>
            To report infringement of our rights, to notify us of content that infringes your rights, or to request
            a licence or written permission, contact us through the in-app support channel on the Contact page.
            Please include the URL, a description of the work, and proof of ownership. Verified complaints are
            actioned within a reasonable time as required under the IT Rules, 2021.
          </p>
        </Section>

        <div className="rounded-2xl border border-border/60 bg-muted/40 p-4 text-[11px] text-muted-foreground leading-relaxed">
          This page is a statement of rights and is not legal advice. Disputes are subject to the applicable laws of
          India and to the exclusive jurisdiction of the competent courts at the owner's place of business.
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/terms")}>Terms & Conditions</Button>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/privacy-policy")}>Privacy Policy</Button>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => navigate("/contact")}>Contact</Button>
        </div>
      </div>
    </div>
  );
};

export default CopyrightPage;
