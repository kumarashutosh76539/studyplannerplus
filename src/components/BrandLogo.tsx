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
 * Geometry: a rounded "knowledge tile" holding an interlocking S·P monogram
 * standing on an open book, capped by a plus spark — study + planning + growth.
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
      </defs>

      {/* tile */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${uid}-tile)`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${uid}-sheen)`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.5" />

      {/* S · P monogram */}
      <path
        d="M28.5 19.4c-1.7-2.4-4.5-3.7-7.6-3.7-4.4 0-7.3 2.2-7.3 5.5 0 3.5 3.2 4.7 7.6 5.6 4.7.9 7.8 2.2 7.8 5.9 0 3.6-3.3 5.9-8 5.9-3.5 0-6.4-1.3-8.1-3.7"
        stroke="#fff"
        strokeOpacity="0.97"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M36.4 38.5V15.7h7.8a6.9 6.9 0 0 1 0 13.8h-7.8"
        stroke="#fff"
        strokeOpacity="0.8"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* open book base */}
      <path d="M9.5 44c5.8-3.2 12.6-3 17.3.8v10.4c-4.7-3.8-11.5-4-17.3-.8V44Z" fill="#fff" fillOpacity="0.95" />
      <path d="M54.5 44c-5.8-3.2-12.6-3-17.3.8v10.4c4.7-3.8 11.5-4 17.3-.8V44Z" fill="#fff" fillOpacity="0.72" />
      <rect x="30.9" y="44.6" width="2.2" height="10.6" rx="1.1" fill="#fff" fillOpacity="0.55" />

      {/* plus spark */}
      <g>
        {animated ? (
          <motion.g
            initial={{ scale: 0.85, opacity: 0.8 }}
            animate={{ scale: [0.9, 1.06, 0.9], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "52px", originY: "13px" }}
          >
            <circle cx="52" cy="13" r="7" fill="hsl(var(--accent))" stroke="#fff" strokeWidth="2.4" />
            <path d="M52 9.8v6.4M48.8 13h6.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          </motion.g>
        ) : (
          <>
            <circle cx="52" cy="13" r="7" fill="hsl(var(--accent))" stroke="#fff" strokeWidth="2.4" />
            <path d="M52 9.8v6.4M48.8 13h6.4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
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
            Smart Exam Prep
          </span>
        )}
      </span>
    )}
  </div>
);

export default BrandLogo;
