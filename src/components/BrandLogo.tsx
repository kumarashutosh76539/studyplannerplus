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
 * StudyPlanner+ brand mark.
 * Geometry: a rounded "knowledge tile" holding an open book whose pages rise
 * into a progress graph, capped by a plus spark — planning + growth.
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
          <stop stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-bar`} x1="32" y1="18" x2="32" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* tile */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${uid}-tile)`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${uid}-sheen)`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.5" />

      {/* open book base */}
      <path
        d="M13 42.5V22.8c0-1.2 1-2.1 2.2-2 4.6.4 8.6 1.7 11.9 3.9.6.4 1 1.1 1 1.8v18.2c0 1.3-1.4 2.1-2.5 1.5-3.1-1.7-6.7-2.7-10.8-3-1-.1-1.8-.8-1.8-1.7Z"
        fill="#fff"
        fillOpacity="0.95"
      />
      <path
        d="M51 42.5V22.8c0-1.2-1-2.1-2.2-2-4.6.4-8.6 1.7-11.9 3.9-.6.4-1 1.1-1 1.8v18.2c0 1.3 1.4 2.1 2.5 1.5 3.1-1.7 6.7-2.7 10.8-3 1-.1 1.8-.8 1.8-1.7Z"
        fill="#fff"
        fillOpacity="0.72"
      />

      {/* rising progress bars on the left page */}
      <rect x="17.5" y="35" width="3.2" height="6" rx="1.6" fill="hsl(var(--primary))" fillOpacity="0.55" />
      <rect x="22.5" y="31" width="3.2" height="10" rx="1.6" fill="hsl(var(--primary))" fillOpacity="0.8" />

      {/* plus spark */}
      <g>
        {animated ? (
          <motion.g
            initial={{ scale: 0.85, opacity: 0.8 }}
            animate={{ scale: [0.9, 1.05, 0.9], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "46px", originY: "18px" }}
          >
            <circle cx="46" cy="18" r="8.5" fill="hsl(var(--accent))" stroke="#fff" strokeWidth="2.5" />
            <path d="M46 14.2v7.6M42.2 18h7.6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          </motion.g>
        ) : (
          <>
            <circle cx="46" cy="18" r="8.5" fill="hsl(var(--accent))" stroke="#fff" strokeWidth="2.5" />
            <path d="M46 14.2v7.6M42.2 18h7.6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
      </g>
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
            AI Exam Prep
          </span>
        )}
      </span>
    )}
  </div>
);

export default BrandLogo;
