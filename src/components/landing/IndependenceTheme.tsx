/**
 * Independence Day (15 August) festive layer for the landing page.
 * Active only for a short window — 14 Aug 00:00 to 16 Aug 23:59 IST.
 */

export const isIndependenceWindow = (now: Date = new Date()) => {
  // Convert to IST regardless of the visitor's timezone
  const ist = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60000);
  const month = ist.getMonth(); // 7 = August
  const day = ist.getDate();
  return month === 7 && day >= 14 && day <= 16;
};

/** Thin tricolour ribbon that sits under the sticky header */
export const TricolorStrip = () => (
  <div
    aria-hidden="true"
    className="h-1 w-full"
    style={{
      background:
        "linear-gradient(90deg, hsl(var(--saffron)) 0%, hsl(var(--saffron)) 33%, hsl(0 0% 100%) 33%, hsl(0 0% 100%) 66%, hsl(var(--india-green)) 66%, hsl(var(--india-green)) 100%)",
    }}
  />
);

/** Ashoka Chakra rendered as pure SVG so it stays crisp at any size */
export const AshokaChakra = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--chakra-blue))" strokeWidth="6" />
    <circle cx="50" cy="50" r="7" fill="hsl(var(--chakra-blue))" />
    {Array.from({ length: 24 }).map((_, i) => (
      <line
        key={i}
        x1="50"
        y1="50"
        x2="50"
        y2="6"
        stroke="hsl(var(--chakra-blue))"
        strokeWidth="2.5"
        transform={`rotate(${i * 15} 50 50)`}
      />
    ))}
  </svg>
);

/** Soft saffron / white / green wash + drifting festive motes behind the hero */
export const IndependenceHeroDecor = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    <div
      className="absolute -top-32 left-1/2 -translate-x-1/2 w-[140vw] h-[420px] blur-3xl opacity-40 dark:opacity-25"
      style={{
        background:
          "radial-gradient(60% 60% at 25% 40%, hsl(var(--saffron) / 0.55), transparent 70%), radial-gradient(60% 60% at 75% 40%, hsl(var(--india-green) / 0.5), transparent 70%)",
      }}
    />
    <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
    {[
      { l: "12%", d: "0s", c: "var(--saffron)", s: 10 },
      { l: "28%", d: "1.6s", c: "var(--india-green)", s: 7 },
      { l: "46%", d: "3.1s", c: "var(--chakra-blue)", s: 8 },
      { l: "64%", d: "0.8s", c: "var(--saffron)", s: 6 },
      { l: "82%", d: "2.4s", c: "var(--india-green)", s: 9 },
      { l: "92%", d: "4s", c: "var(--saffron)", s: 6 },
    ].map((p, i) => (
      <span
        key={i}
        className="absolute rounded-full animate-float-slow opacity-60"
        style={{
          left: p.l,
          top: `${15 + (i % 3) * 22}%`,
          width: p.s,
          height: p.s,
          background: `hsl(${p.c})`,
          animationDelay: p.d,
          animationDuration: `${5 + i}s`,
        }}
      />
    ))}
  </div>
);

/** Celebration banner shown above the hero headline */
export const IndependenceBanner = ({ lang }: { lang: "en" | "hi" }) => (
  <div className="inline-flex items-center gap-2.5 rounded-full border border-border/60 bg-card/70 backdrop-blur-md px-4 py-1.5 shadow-sm">
    <AshokaChakra className="h-4 w-4 animate-[spin_12s_linear_infinite]" />
    <span className="text-[11px] sm:text-xs font-extrabold tracking-tight">
      <span style={{ color: "hsl(var(--saffron))" }}>
        {lang === "hi" ? "स्वतंत्रता" : "Happy"}
      </span>{" "}
      <span className="text-foreground">
        {lang === "hi" ? "दिवस" : "Independence"}
      </span>{" "}
      <span style={{ color: "hsl(var(--india-green))" }}>
        {lang === "hi" ? "की शुभकामनाएँ" : "Day"}
      </span>
      <span className="text-muted-foreground font-bold"> · 15 Aug</span>
    </span>
  </div>
);
