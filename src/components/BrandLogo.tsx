import { motion } from "framer-motion";

interface BrandLogoProps {
  className?: string;
  /** pixel size of the mark */
  size?: number;
  withWordmark?: boolean;
  animated?: boolean;
  tagline?: boolean;
}

/**
 * StudyPlanner+ brand mark — a pure S·P monogram.
 * The S sweeps across the tile and threads behind the stem of the P,
 * so the two letters read as one continuous, interlocked ligature.
 */
export const LogoMark = ({ size = 36, className = "", animated = false }: { size?: number; className?: string; animated?: boolean }) => {
  const uid = `spl-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="StudyPlanner+ logo"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-tile`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="hsl(var(--primary))" />
          <stop offset="0.55" stopColor="hsl(var(--secondary))" />
          <stop offset="1" stopColor="hsl(var(--primary))" />
        </linearGradient>
        <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* notch where the S passes behind the P stem */}
        <mask id={`${uid}-weave`}>
          <rect x="0" y="0" width="64" height="64" fill="#fff" />
          <rect x="26.5" y="26" width="9" height="13" rx="2" fill="#000" />
        </mask>
      </defs>

      {/* tile */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${uid}-tile)`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${uid}-sheen)`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="#fff" strokeOpacity="0.24" strokeWidth="1.5" />

      {/* S — sweeping spine, woven behind the P stem */}
      <g mask={`url(#${uid}-weave)`}>
        <path
          d="M38 18.5c-2.4-2.9-6-4.4-10-4.4-6.2 0-10.4 3.1-10.4 7.7 0 4.7 4.2 6.5 10.6 7.7 6.6 1.2 11 3.2 11 8.2 0 5-4.7 8.2-11.2 8.2-4.8 0-8.8-1.7-11.2-4.8"
          stroke="#fff"
          strokeOpacity="0.98"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>

      {/* P — stem plus bowl, sitting over the S */}
      <path
        d="M31 52V21.5h9.6a7.6 7.6 0 0 1 0 15.2H31"
        stroke="#fff"
        strokeOpacity="0.92"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* accent counter inside the P bowl */}
      {animated ? (
        <motion.circle
          cx="40.4"
          cy="29.1"
          r="2.6"
          fill="hsl(var(--accent))"
          initial={{ opacity: 0.7 }}
          animate={{ opacity: [0.65, 1, 0.65], r: [2.3, 2.9, 2.3] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
      ) : (
        <circle cx="40.4" cy="29.1" r="2.6" fill="hsl(var(--accent))" />
      )}
    </svg>
  );
};

const BrandLogo = ({ className = "", size = 36, withWordmark = true, animated = false, tagline = false }: BrandLogoProps) => (
  <div className={`flex items-center gap-2.5 ${className}`}>
    <span className="relative inline-flex">
      {animated && (
        <span className="absolute inset-0 rounded-[30%] bg-primary/40 blur-lg animate-pulse" aria-hidden="true" />
      )}
      <LogoMark size={size} animated={animated} className="relative drop-shadow-sm" />
    </span>
    {withWordmark && (
      <span className="leading-none">
        <span className="block font-display font-extrabold tracking-tight text-[17px] md:text-[18px] text-foreground">
          Study<span className="gradient-text">Planner</span>
          <span className="text-accent">+</span>
        </span>
        {tagline && (
          <span className="block text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-foreground mt-1">
            Smart Exam Prep
          </span>
        )}
      </span>
    )}
  </div>
);

export default BrandLogo;
