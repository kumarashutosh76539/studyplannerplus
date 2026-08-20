import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  GraduationCap,
  Atom,
  FlaskConical,
  Calculator,
  PenLine,
  Globe2,
  Ruler,
  Lightbulb,
  Sigma,
} from "lucide-react";

/**
 * Ambient "classroom" motion layer for the landing hero:
 * floating academic icons + drifting formulas + a self-drawing
 * notebook rule / graph line. Purely decorative.
 */

const ICONS = [
  { Icon: BookOpen, left: "6%", top: "18%", size: 30, delay: 0, dur: 9 },
  { Icon: Atom, left: "16%", top: "68%", size: 26, delay: 1.2, dur: 11 },
  { Icon: FlaskConical, left: "84%", top: "22%", size: 28, delay: 0.6, dur: 10 },
  { Icon: Calculator, left: "90%", top: "62%", size: 24, delay: 1.8, dur: 12 },
  { Icon: GraduationCap, left: "48%", top: "10%", size: 32, delay: 0.3, dur: 10.5 },
  { Icon: Globe2, left: "72%", top: "80%", size: 26, delay: 2.1, dur: 9.5 },
  { Icon: Ruler, left: "27%", top: "34%", size: 22, delay: 1.5, dur: 12.5 },
  { Icon: Lightbulb, left: "63%", top: "42%", size: 22, delay: 0.9, dur: 11.5 },
  { Icon: Sigma, left: "36%", top: "84%", size: 24, delay: 2.4, dur: 10 },
  { Icon: PenLine, left: "10%", top: "46%", size: 22, delay: 2.8, dur: 13 },
];

const FORMULAS = ["E = mc²", "a² + b² = c²", "∫ f(x) dx", "H₂O", "πr²", "F = ma", "sin²θ + cos²θ = 1", "pH = -log[H⁺]"];

export default function EduMotifs() {
  const reduce = useReducedMotion();

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Notebook ruling */}
      <div
        className="absolute inset-0 opacity-[0.13] dark:opacity-[0.09]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0 33px, hsl(var(--primary) / 0.55) 33px 34px)",
          maskImage: "radial-gradient(ellipse at center, black 25%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 25%, transparent 78%)",
        }}
      />

      {/* Self-drawing "progress" graph line */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 400" preserveAspectRatio="none">
        <motion.path
          d="M0,330 C120,320 160,250 240,240 C330,228 360,180 460,168 C560,156 620,96 800,60"
          fill="none"
          stroke="hsl(var(--primary) / 0.35)"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: reduce ? 0 : 3.2, ease: "easeInOut", delay: 0.4 }}
        />
      </svg>

      {/* Floating academic icons */}
      {ICONS.map(({ Icon, left, top, size, delay, dur }, i) => (
        <motion.div
          key={i}
          className="absolute text-primary/35 dark:text-primary/30"
          style={{ left, top }}
          initial={{ opacity: 0, y: 14, scale: 0.85 }}
          animate={
            reduce
              ? { opacity: 0.6, y: 0, scale: 1 }
              : { opacity: [0, 0.7, 0.55, 0.7], y: [14, -14, 6, 14], rotate: [-6, 6, -3, -6], scale: 1 }
          }
          transition={{ duration: dur, delay, repeat: reduce ? 0 : Infinity, ease: "easeInOut" }}
        >
          <Icon style={{ width: size, height: size }} strokeWidth={1.6} />
        </motion.div>
      ))}

      {/* Drifting formulas */}
      {FORMULAS.map((f, i) => (
        <motion.span
          key={f}
          className="absolute font-mono text-[11px] md:text-sm font-semibold text-accent/45 dark:text-accent/40 whitespace-nowrap"
          style={{ left: `${(i * 13 + 5) % 88}%`, top: `${(i * 21 + 12) % 82}%` }}
          initial={{ opacity: 0, y: 10 }}
          animate={reduce ? { opacity: 0.4 } : { opacity: [0, 0.75, 0], y: [10, -26, -46] }}
          transition={{ duration: 9 + i, delay: i * 1.1, repeat: reduce ? 0 : Infinity, ease: "easeOut" }}
        >
          {f}
        </motion.span>
      ))}
    </div>
  );
}
