import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { BarChart3, BookOpen, Brain, CheckCircle2, Flame, Timer, Trophy } from "lucide-react";
import { useRef } from "react";

/**
 * Layered, parallax-tilting "app in 3D space" showcase.
 * Pure CSS/SVG 3D — no WebGL, so it stays fast on low-end phones.
 */
const HeroShowcase = ({ lang = "en" as "en" | "hi" }) => {
  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const ref = useRef<HTMLDivElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [14, -14]), { stiffness: 120, damping: 18 });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [-12, 12]), { stiffness: 120, damping: 18 });

  const onMove = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => { mx.set(0); my.set(0); };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative w-full max-w-[440px] mx-auto"
      style={{ perspective: 1200 }}
      aria-hidden="true"
    >
      {/* glow floor */}
      <div className="absolute -inset-6 rounded-[42px] bg-gradient-to-tr from-primary/25 via-secondary/15 to-accent/25 blur-3xl" />

      <motion.div
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, y: 36, rotateX: -8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        className="relative"
      >
        {/* main device card */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="relative rounded-[28px] border border-border/60 bg-card/90 backdrop-blur-xl shadow-2xl shadow-primary/20 p-4 md:p-5"
          style={{ transform: "translateZ(40px)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                {t("Today's Plan", "आज का प्लान")}
              </p>
              <p className="font-display font-black text-foreground text-lg">JEE Main 2026</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-bold text-accent">
              <Flame className="h-3 w-3" /> 42 {t("day streak", "दिन स्ट्रीक")}
            </span>
          </div>

          {/* progress ring + stats */}
          <div className="flex items-center gap-4 mb-4">
            <div className="relative h-20 w-20 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="hsl(var(--muted))" strokeWidth="4" />
                <motion.circle
                  cx="18" cy="18" r="15.5" fill="none"
                  stroke="hsl(var(--primary))" strokeWidth="4" strokeLinecap="round"
                  strokeDasharray="97.4"
                  initial={{ strokeDashoffset: 97.4 }}
                  animate={{ strokeDashoffset: 97.4 * 0.24 }}
                  transition={{ duration: 1.6, delay: 0.6, ease: "easeOut" }}
                />
              </svg>
              <span className="absolute inset-0 grid place-items-center font-display font-black text-foreground text-base">76%</span>
            </div>
            <div className="grid grid-cols-2 gap-2 flex-1">
              {[
                { icon: BookOpen, label: t("Topics", "टॉपिक"), value: "6/8" },
                { icon: Timer, label: t("Focus", "फोकस"), value: "3h 20m" },
                { icon: Brain, label: t("Quiz", "क्विज़"), value: "9/10" },
                { icon: Trophy, label: t("Mock", "मॉक"), value: "156/300" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-muted/60 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                    <s.icon className="h-3 w-3" /> {s.label}
                  </div>
                  <div className="font-display font-bold text-foreground text-sm">{s.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* task list */}
          <div className="space-y-2">
            {[
              { t: t("Rotational Motion", "घूर्णन गति"), done: true },
              { t: t("Chemical Bonding", "रासायनिक बंधन"), done: true },
              { t: t("Definite Integrals", "निश्चित समाकलन"), done: false },
            ].map((row, i) => (
              <motion.div
                key={row.t}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 + i * 0.15 }}
                className="flex items-center gap-2.5 rounded-xl border border-border/50 bg-background/70 px-3 py-2"
              >
                <CheckCircle2 className={`h-4 w-4 ${row.done ? "text-success" : "text-muted-foreground/40"}`} />
                <span className={`text-xs font-semibold ${row.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{row.t}</span>
              </motion.div>
            ))}
          </div>

          {/* mini bar chart */}
          <div className="mt-4 flex items-end gap-1.5 h-14">
            {[38, 55, 30, 72, 60, 88, 66].map((h, i) => (
              <motion.div
                key={i}
                initial={{ height: 4 }}
                animate={{ height: `${h}%` }}
                transition={{ delay: 0.9 + i * 0.07, duration: 0.6, ease: "easeOut" }}
                className="flex-1 rounded-t-md bg-gradient-to-t from-primary/40 to-primary"
              />
            ))}
          </div>
        </motion.div>

        {/* floating chips */}
        <motion.div
          animate={{ y: [0, -14, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          style={{ transform: "translateZ(90px)" }}
          className="absolute -left-5 top-16 hidden sm:flex items-center gap-2 rounded-2xl border border-border/60 bg-card/95 px-3 py-2 shadow-xl backdrop-blur"
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-secondary/15"><Brain className="h-4 w-4 text-secondary" /></span>
          <span className="text-[11px] font-bold text-foreground">{t("Smart plan ready", "स्मार्ट प्लान तैयार")}</span>
        </motion.div>

        <motion.div
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          style={{ transform: "translateZ(110px)" }}
          className="absolute -right-4 bottom-16 hidden sm:flex items-center gap-2 rounded-2xl border border-border/60 bg-card/95 px-3 py-2 shadow-xl backdrop-blur"
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-success/15"><BarChart3 className="h-4 w-4 text-success" /></span>
          <span className="text-[11px] font-bold text-foreground">+18% {t("accuracy", "सटीकता")}</span>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default HeroShowcase;
