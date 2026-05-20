const AuroraBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
    {/* Animated gradient blobs */}
    <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-primary/30 blur-3xl animate-aurora-1" />
    <div className="absolute top-1/3 -right-32 w-[520px] h-[520px] rounded-full bg-accent/30 blur-3xl animate-aurora-2" />
    <div className="absolute -bottom-40 left-1/4 w-[460px] h-[460px] rounded-full bg-secondary/25 blur-3xl animate-aurora-3" />

    {/* Subtle grid */}
    <div
      className="absolute inset-0 opacity-[0.07]"
      style={{
        backgroundImage:
          "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)",
        backgroundSize: "44px 44px",
        maskImage: "radial-gradient(ellipse at center, black 35%, transparent 75%)",
        WebkitMaskImage: "radial-gradient(ellipse at center, black 35%, transparent 75%)",
      }}
    />
  </div>
);

export default AuroraBackground;
