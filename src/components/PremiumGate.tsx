import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "react-router-dom";
import { Crown, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface PremiumGateProps {
  children: React.ReactNode;
  feature?: string;
}

const PremiumGate = ({ children, feature }: PremiumGateProps) => {
  const { isPremium, loading } = useSubscription();
  const navigate = useNavigate();

  if (loading) return null;

  if (!isPremium) {
    return (
      <Card className="border-primary/20 my-4">
        <CardContent className="p-6 text-center space-y-3">
          <Lock className="h-10 w-10 text-muted-foreground mx-auto" />
          <h3 className="font-semibold text-lg">Premium Feature</h3>
          <p className="text-sm text-muted-foreground">
            {feature ? `"${feature}" is` : "This feature is"} available for premium members.
            Your free trial has expired.
          </p>
          <Button onClick={() => navigate("/premium")} className="gap-2">
            <Crown className="h-4 w-4" /> Upgrade to Premium
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
};

export default PremiumGate;
