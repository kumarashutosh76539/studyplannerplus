import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface PasswordInputProps extends Omit<React.ComponentProps<"input">, "type"> {
  className?: string;
}

const PasswordInput = ({ className, ...props }: PasswordInputProps) => {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <Lock
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-foreground/75 stroke-[2.5]"
      />
      <Input
        type={show ? "text" : "password"}
        className={cn("pl-10 pr-11", className)}
        {...props}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setShow(!show)}
        className="absolute right-1 top-1/2 z-10 h-9 w-9 -translate-y-1/2 text-foreground/75 hover:bg-muted hover:text-foreground"
        tabIndex={-1}
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-[18px] w-[18px] stroke-[2.5]" /> : <Eye className="h-[18px] w-[18px] stroke-[2.5]" />}
      </Button>
    </div>
  );
};

export default PasswordInput;
