import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/components/ThemeProvider";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, subWeeks, subMonths, differenceInCalendarDays, parseISO } from "date-fns";
import { Loader2, BarChart3, Target, CalendarDays } from "lucide-react";

type Period = "daily" | "weekly" | "monthly";

interface Props {
  examId: string;
  examDate: string;
  period: Period;
}

interface BarDatum {
  label: string;
  completed: number;
  total: number;
  pct: number;
}

const REST_DAY_PATTERNS = /^(rest\s*day|rest|off\s*day|holiday|no\s*study|break|day\s*off)/i;
const REST_DAY_CONTAINS = /(विश्राम|आराम\s*दिन|छुट्टी|no\s*study)/i;

const BAR_COUNT_BY_PERIOD: Record<Period, number> = { daily: 7, weekly: 6, monthly: 6 };

const AnimatedBar = ({
  x,
  targetHeight,
  color,
  label,
  valueLabel,
  subLabel,
  textColor,
}: {
  x: number;
  targetHeight: number;
  color: string;
  label: string;
  valueLabel: string;
  subLabel: string;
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
      <Text position={[0, safeH + 0.28, 0]} fontSize={0.2} color={textColor} anchorX="center" anchorY="middle">
        {valueLabel}
      </Text>
      <Text position={[0, safeH + 0.08, 0]} fontSize={0.13} color={textColor} anchorX="center" anchorY="middle">
        {subLabel}
      </Text>
      <Text position={[0, -0.18, 0.45]} rotation={[-Math.PI / 4, 0, 0]} fontSize={0.16} color={textColor} anchorX="center" anchorY="middle">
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

const Scene = ({ bars, daysLeft, isDark }: { bars: BarDatum[]; daysLeft: number; isDark: boolean }) => {
  const spacing = 1.2;
  const startX = -((bars.length - 1) * spacing) / 2;

  // Color by completion: red < 40, amber 40-70, teal > 70
  const colorFor = (pct: number, total: number) => {
    if (total === 0) return isDark ? "#334155" : "#cbd5e1";
    if (pct < 40) return "#ef4444";
    if (pct < 70) return "#f59e0b";
    return "#14b8a6";
  };

  const floorColor = isDark ? "#1e293b" : "#f1f5f9";
  const textColor = isDark ? "#e2e8f0" : "#1e293b";

  return (
    <>
      <ambientLight intensity={isDark ? 0.5 : 0.7} />
      <directionalLight position={[6, 8, 4]} intensity={isDark ? 0.8 : 1.1} castShadow />
      <pointLight position={[-4, 4, 2]} intensity={0.3} color={isDark ? "#6366f1" : "#a5b4fc"} />

      <Floor width={bars.length * spacing} color={floorColor} />

      {bars.map((b, i) => {
        const h = (b.pct / 100) * 3.2;
        return (
          <AnimatedBar
            key={b.label + i}
            x={startX + i * spacing}
            targetHeight={h}
            color={colorFor(b.pct, b.total)}
            label={b.label}
            valueLabel={b.total > 0 ? `${b.pct}%` : "—"}
            subLabel={b.total > 0 ? `${b.completed}/${b.total}` : "no plan"}
            textColor={textColor}
          />
        );
      })}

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
  const [tasks, setTasks] = useState<{ task_date: string; status: string; topic: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !examId) return;
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("daily_tasks")
        .select("task_date, status, topic")
        .eq("user_id", user.id)
        .eq("exam_id", examId);
      const filtered = (data || []).filter((t: any) => {
        const tp = (t.topic || "").trim();
        return !REST_DAY_PATTERNS.test(tp) && !REST_DAY_CONTAINS.test(tp);
      });
      setTasks(filtered as any);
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
      let total = 0, completed = 0;
      tasks.forEach((t) => {
        const d = parseISO(t.task_date);
        if (d >= b.from && d <= b.to) {
          total++;
          if (t.status === "completed") completed++;
        }
      });
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { label: b.label, completed, total, pct };
    });
  }, [tasks, period]);

  const daysLeft = useMemo(() => {
    if (!examDate) return 0;
    return differenceInCalendarDays(new Date(examDate), new Date());
  }, [examDate]);

  const totalCompleted = bars.reduce((s, b) => s + b.completed, 0);
  const totalPlanned = bars.reduce((s, b) => s + b.total, 0);
  const overallPct = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;

  return (
    <Card className="border-0 shadow-md overflow-hidden">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-display font-bold flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-primary" /> Study Progress ({period})
          </p>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><Target className="h-3 w-3" /> {overallPct}% ({totalCompleted}/{totalPlanned})</span>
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
          ) : totalPlanned === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
              <Target className="h-8 w-8 text-muted-foreground/40 mb-2" />
              <p className="text-xs text-muted-foreground">No scheduled topics in this period yet.</p>
              <p className="text-[10px] text-muted-foreground/70 mt-1">Generate your study plan to see your 3D progress chart.</p>
            </div>
          ) : (
            <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 3.2, 7], fov: 45 }} gl={{ antialias: true, alpha: true }}>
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
        <div className="flex items-center justify-center gap-3 text-[9px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-destructive" /> &lt;40%</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ background: "#f59e0b" }} /> 40-70%</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ background: "#14b8a6" }} /> &gt;70%</span>
          <span className="opacity-70">· Drag to rotate</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default StudyTime3DGraph;
