import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface PasswordStrengthProps {
  password: string;
}

const PasswordStrength = ({ password }: PasswordStrengthProps) => {
  const { score, label, color } = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "bg-muted" };
    let s = 0;
    if (password.length >= 6) s++;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;

    const levels = [
      { label: "Very Weak", color: "bg-destructive" },
      { label: "Weak", color: "bg-destructive" },
      { label: "Fair", color: "bg-yellow-500" },
      { label: "Good", color: "bg-primary" },
      { label: "Strong", color: "bg-green-500" },
    ];
    const idx = Math.min(s, 4);
    return { score: (s / 5) * 100, label: levels[idx].label, color: levels[idx].color };
  }, [password]);

  if (!password) return null;

  return (
    <div className="space-y-1.5">
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-300", color)}
          style={{ width: `${score}%` }}
        />
      </div>
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-muted-foreground font-medium">{label}</span>
        <span className="text-[10px] text-muted-foreground">Min: 8 chars, uppercase, number, symbol</span>
      </div>
    </div>
  );
};

export default PasswordStrength;
