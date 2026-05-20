const AuroraBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    {/* Animated gradient blobs — sizes scale per breakpoint, positions stay clear of center text */}
    <div
      className="absolute rounded-full bg-primary/30 blur-3xl animate-aurora-1
        -top-24 -left-16 w-[260px] h-[260px]
        sm:-top-28 sm:-left-20 sm:w-[360px] sm:h-[360px]
        md:-top-32 md:-left-24 md:w-[480px] md:h-[480px]"
    />
    <div
      className="absolute rounded-full bg-accent/30 blur-3xl animate-aurora-2
        top-1/4 -right-20 w-[280px] h-[280px]
        sm:top-1/3 sm:-right-24 sm:w-[400px] sm:h-[400px]
        md:-right-32 md:w-[520px] md:h-[520px]"
    />
    <div
      className="absolute rounded-full bg-secondary/25 blur-3xl animate-aurora-3
        -bottom-24 left-1/4 w-[260px] h-[260px]
        sm:-bottom-32 sm:w-[360px] sm:h-[360px]
        md:-bottom-40 md:w-[460px] md:h-[460px]"
    />

    {/* Subtle grid — coarser on mobile for performance and visual calm */}
    <div
      className="absolute inset-0 opacity-[0.06] sm:opacity-[0.07]"
      style={{
        backgroundImage:
          "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
        maskImage: "radial-gradient(ellipse at center, black 35%, transparent 75%)",
        WebkitMaskImage: "radial-gradient(ellipse at center, black 35%, transparent 75%)",
      }}
    />
  </div>
);

export default AuroraBackground;
