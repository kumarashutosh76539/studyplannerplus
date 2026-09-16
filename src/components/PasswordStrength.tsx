import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { getPasswordError } from "@/lib/passwordPolicy";

interface PasswordStrengthProps {
  password: string;
}

const PasswordStrength = ({ password }: PasswordStrengthProps) => {
  const { score, label, color, guidance } = useMemo(() => {
    if (!password) return { score: 0, label: "", color: "bg-muted", guidance: "" };
    let s = 0;
    if (password.length >= 8) s++;
    if (/[a-z]/.test(password)) s++;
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
    const error = getPasswordError(password);
    return {
      score: (s / 5) * 100,
      label: error ? levels[idx].label : "Strong",
      color: error ? levels[idx].color : "bg-green-500",
      guidance: error ?? "Password meets all requirements.",
    };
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
        <span className="max-w-[72%] text-right text-[10px] text-muted-foreground">{guidance}</span>
      </div>
    </div>
  );
};

export default PasswordStrength;
