interface BrandLogoProps {
  className?: string;
  /** pixel size of the mark */
  size?: number;
  withWordmark?: boolean;
  animated?: boolean;
  tagline?: boolean;
}

/**
 * StudyPlanner+ brand mark. The same source artwork is used for the
 * installed app, browser icon, notifications, and every in-app placement.
 */
export const LogoMark = ({ size = 36, className = "", animated = false }: { size?: number; className?: string; animated?: boolean }) => {
  return (
    <img
      src="/logo.svg"
      alt="StudyPlanner+"
      width={size}
      height={size}
      className={`${animated ? "animate-logo-float" : ""} ${className}`.trim()}
    />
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
