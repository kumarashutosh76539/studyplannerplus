interface ExamMarqueeProps {
  items: string[];
  reverse?: boolean;
}

/** Infinite scrolling ribbon of exam names — adds movement without noise. */
const ExamMarquee = ({ items, reverse = false }: ExamMarqueeProps) => {
  const row = [...items, ...items];
  return (
    <div className="relative overflow-hidden py-1 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
      <div
        className={`flex w-max gap-2.5 ${reverse ? "animate-marquee-reverse" : "animate-marquee"}`}
        style={{ animationDuration: `${Math.max(24, items.length * 2.2)}s` }}
      >
        {row.map((exam, i) => (
          <span
            key={`${exam}-${i}`}
            className="whitespace-nowrap rounded-full border border-border/60 bg-card/80 px-3.5 py-1.5 text-[11px] md:text-xs font-bold text-foreground/80 shadow-sm backdrop-blur"
          >
            {exam}
          </span>
        ))}
      </div>
    </div>
  );
};

export default ExamMarquee;
