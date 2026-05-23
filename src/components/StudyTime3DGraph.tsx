import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/components/ThemeProvider";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, subWeeks, subMonths, addDays, eachDayOfInterval, differenceInCalendarDays } from "date-fns";
import { Loader2, BarChart3, Clock, CalendarDays } from "lucide-react";

type Period = "daily" | "weekly" | "monthly";

interface Props {
  examId: string;
  examDate: string;
  period: Period;
}

interface BarDatum {
  label: string;
  minutes: number;
}

const BAR_COUNT_BY_PERIOD: Record<Period, number> = { daily: 7, weekly: 6, monthly: 6 };

const AnimatedBar = ({
  x,
  targetHeight,
  color,
  label,
  valueLabel,
  textColor,
}: {
  x: number;
  targetHeight: number;
  color: string;
  label: string;
  valueLabel: string;
  textColor: string;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [height, setHeight] = useState(0.001);

  useFrame((_, delta) => {
    setHeight((prev) => {
      const next = prev + (targetHeight - prev) * Math.min(1, delta * 4);
      return Math.abs(next - targetHeight) < 0.005 ? targetHeight : next;
    });
  });

  const safeH = Math.max(0.02, height);
  return (
    <group position={[x, 0, 0]}>
      <mesh ref={meshRef} position={[0, safeH / 2, 0]} castShadow>
        <boxGeometry args={[0.7, safeH, 0.7]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.25} />
      </mesh>
      <Text
        position={[0, safeH + 0.22, 0]}
        fontSize={0.18}
        color={textColor}
        anchorX="center"
        anchorY="middle"
      >
        {valueLabel}
      </Text>
      <Text
        position={[0, -0.18, 0.45]}
        rotation={[-Math.PI / 4, 0, 0]}
        fontSize={0.16}
        color={textColor}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
};

const Floor = ({ width, color }: { width: number; color: string }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
    <planeGeometry args={[width + 2, 4]} />
    <meshStandardMaterial color={color} roughness={1} />
  </mesh>
);

const Scene = ({
  bars,
  daysLeft,
  isDark,
}: {
  bars: BarDatum[];
  daysLeft: number;
  isDark: boolean;
}) => {
  const maxMinutes = Math.max(60, ...bars.map((b) => b.minutes));
  const spacing = 1.2;
  const startX = -((bars.length - 1) * spacing) / 2;

  // Color gradient by intensity
  const colorFor = (m: number) => {
    if (m === 0) return isDark ? "#334155" : "#cbd5e1";
    const ratio = m / maxMinutes;
    // indigo to accent gradient
    const c1 = new THREE.Color(isDark ? "#4338ca" : "#6366f1");
    const c2 = new THREE.Color(isDark ? "#14b8a6" : "#14b8a6");
    return "#" + c1.clone().lerp(c2, ratio).getHexString();
  };

  const floorColor = isDark ? "#1e293b" : "#f1f5f9";
  const textColor = isDark ? "#e2e8f0" : "#1e293b";

  return (
    <>
      <ambientLight intensity={isDark ? 0.5 : 0.7} />
      <directionalLight
        position={[6, 8, 4]}
        intensity={isDark ? 0.8 : 1.1}
        castShadow
      />
      <pointLight position={[-4, 4, 2]} intensity={0.3} color={isDark ? "#6366f1" : "#a5b4fc"} />

      <Floor width={bars.length * spacing} color={floorColor} />

      {bars.map((b, i) => {
        const h = (b.minutes / maxMinutes) * 3.2;
        const hours = (b.minutes / 60).toFixed(b.minutes >= 60 ? 1 : 2);
        const valueLabel = b.minutes >= 60 ? `${hours}h` : `${b.minutes}m`;
        return (
          <AnimatedBar
            key={b.label + i}
            x={startX + i * spacing}
            targetHeight={h}
            color={colorFor(b.minutes)}
            label={b.label}
            valueLabel={b.minutes > 0 ? valueLabel : "0"}
            textColor={textColor}
          />
        );
      })}

      {/* Days-left marker */}
      <Text
        position={[0, 3.9, 0]}
        fontSize={0.28}
        color={daysLeft <= 30 ? "#ef4444" : isDark ? "#a5b4fc" : "#4f46e5"}
        anchorX="center"
        anchorY="middle"
      >
        {daysLeft >= 0 ? `${daysLeft} days to exam` : "Exam passed"}
      </Text>
    </>
  );
};

const StudyTime3DGraph = ({ examId, examDate, period }: Props) => {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [sessions, setSessions] = useState<{ started_at: string; duration_minutes: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !examId) return;
    const load = async () => {
      setLoading(true);
      const since = subDays(new Date(), 200).toISOString();
      const { data } = await supabase
        .from("study_sessions")
        .select("started_at, duration_minutes")
        .eq("user_id", user.id)
        .eq("exam_id", examId)
        .gte("started_at", since)
        .order("started_at", { ascending: true });
      setSessions(((data || []) as any) as { started_at: string; duration_minutes: number }[]);
      setLoading(false);
    };
    load();
  }, [user, examId]);

  const bars: BarDatum[] = useMemo(() => {
    const now = new Date();
    const buckets: { label: string; from: Date; to: Date }[] = [];
    const count = BAR_COUNT_BY_PERIOD[period];

    if (period === "daily") {
      for (let i = count - 1; i >= 0; i--) {
        const d = subDays(now, i);
        const from = new Date(d); from.setHours(0, 0, 0, 0);
        const to = new Date(d); to.setHours(23, 59, 59, 999);
        buckets.push({ label: format(d, "EEE"), from, to });
      }
    } else if (period === "weekly") {
      for (let i = count - 1; i >= 0; i--) {
        const ref = subWeeks(now, i);
        const from = startOfWeek(ref, { weekStartsOn: 1 });
        const to = endOfWeek(ref, { weekStartsOn: 1 });
        buckets.push({ label: `W${format(from, "w")}`, from, to });
      }
    } else {
      for (let i = count - 1; i >= 0; i--) {
        const ref = subMonths(now, i);
        const from = startOfMonth(ref);
        const to = endOfMonth(ref);
        buckets.push({ label: format(from, "MMM"), from, to });
      }
    }

    return buckets.map((b) => {
      const minutes = sessions.reduce((sum, s) => {
        const d = new Date(s.started_at);
        if (d >= b.from && d <= b.to) return sum + (s.duration_minutes || 0);
        return sum;
      }, 0);
      return { label: b.label, minutes };
    });
  }, [sessions, period]);

  const daysLeft = useMemo(() => {
    if (!examDate) return 0;
    return differenceInCalendarDays(new Date(examDate), new Date());
  }, [examDate]);

  const totalMinutes = bars.reduce((s, b) => s + b.minutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  return (
    <Card className="border-0 shadow-md overflow-hidden">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-display font-bold flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-primary" /> Study Time ({period})
          </p>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {totalHours}h</span>
            <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {daysLeft >= 0 ? `${daysLeft}d left` : "Past"}</span>
          </div>
        </div>
        <div
          className="relative w-full rounded-xl overflow-hidden"
          style={{
            height: 280,
            background: isDark
              ? "linear-gradient(160deg, hsl(222 47% 8%), hsl(222 47% 12%))"
              : "linear-gradient(160deg, hsl(220 30% 97%), hsl(220 25% 92%))",
          }}
        >
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : totalMinutes === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
              <Clock className="h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-xs text-muted-foreground">No study time logged for this period yet.</p>
              <p className="text-[10px] text-muted-foreground/70 mt-1">Start a study session to see your 3D progress chart.</p>
            </div>
          ) : (
            <Canvas
              shadows
              dpr={[1, 2]}
              camera={{ position: [0, 3.2, 7], fov: 45 }}
              gl={{ antialias: true, alpha: true }}
            >
              <Scene bars={bars} daysLeft={daysLeft} isDark={isDark} />
              <OrbitControls
                enablePan={false}
                enableZoom={true}
                minDistance={5}
                maxDistance={12}
                minPolarAngle={Math.PI / 6}
                maxPolarAngle={Math.PI / 2.1}
              />
            </Canvas>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground text-center">Drag to rotate · Pinch to zoom</p>
      </CardContent>
    </Card>
  );
};

export default StudyTime3DGraph;
