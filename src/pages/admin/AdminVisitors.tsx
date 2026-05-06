import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Eye, Users as UsersIcon, TrendingUp, Globe } from "lucide-react";
import { format, subDays, startOfDay } from "date-fns";

interface Stats {
  totalViews: number;
  uniqueVisitors: number;
  views24h: number;
  uniqueVisitors24h: number;
  views7d: number;
  uniqueVisitors7d: number;
  topPaths: { path: string; count: number }[];
  daily: { date: string; views: number; uniques: number }[];
}

const AdminVisitors = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const since30 = subDays(new Date(), 30).toISOString();
      const { data, error } = await supabase
        .from("page_views")
        .select("visitor_id, path, created_at")
        .gte("created_at", since30)
        .order("created_at", { ascending: false })
        .limit(50000);

      if (error || !data) {
        setLoading(false);
        return;
      }

      const now = Date.now();
      const ms24h = 24 * 60 * 60 * 1000;
      const ms7d = 7 * ms24h;

      const uniques = new Set<string>();
      const uniques24h = new Set<string>();
      const uniques7d = new Set<string>();
      const pathCounts = new Map<string, number>();
      const dailyMap = new Map<string, { views: number; visitors: Set<string> }>();

      let views24h = 0;
      let views7d = 0;

      for (const r of data) {
        const t = new Date(r.created_at).getTime();
        uniques.add(r.visitor_id);
        if (now - t <= ms24h) { views24h++; uniques24h.add(r.visitor_id); }
        if (now - t <= ms7d) { views7d++; uniques7d.add(r.visitor_id); }
        pathCounts.set(r.path, (pathCounts.get(r.path) || 0) + 1);

        const dayKey = format(startOfDay(new Date(r.created_at)), "yyyy-MM-dd");
        if (!dailyMap.has(dayKey)) dailyMap.set(dayKey, { views: 0, visitors: new Set() });
        const d = dailyMap.get(dayKey)!;
        d.views++;
        d.visitors.add(r.visitor_id);
      }

      const topPaths = [...pathCounts.entries()]
        .map(([path, count]) => ({ path, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      const daily: { date: string; views: number; uniques: number }[] = [];
      for (let i = 13; i >= 0; i--) {
        const dayKey = format(startOfDay(subDays(new Date(), i)), "yyyy-MM-dd");
        const d = dailyMap.get(dayKey);
        daily.push({
          date: format(subDays(new Date(), i), "MMM d"),
          views: d?.views || 0,
          uniques: d?.visitors.size || 0,
        });
      }

      setStats({
        totalViews: data.length,
        uniqueVisitors: uniques.size,
        views24h,
        uniqueVisitors24h: uniques24h.size,
        views7d,
        uniqueVisitors7d: uniques7d.size,
        topPaths,
        daily,
      });
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (!stats) {
    return <p className="text-center text-muted-foreground py-8">No visitor data yet</p>;
  }

  const cards = [
    { label: "Page Views (24h)", value: stats.views24h, icon: Eye, color: "text-primary" },
    { label: "Visitors (24h)", value: stats.uniqueVisitors24h, icon: UsersIcon, color: "text-secondary" },
    { label: "Page Views (7d)", value: stats.views7d, icon: TrendingUp, color: "text-accent" },
    { label: "Visitors (7d)", value: stats.uniqueVisitors7d, icon: Globe, color: "text-success" },
    { label: "Total Views (30d)", value: stats.totalViews, icon: Eye, color: "text-primary" },
    { label: "Unique Visitors (30d)", value: stats.uniqueVisitors, icon: UsersIcon, color: "text-secondary" },
  ];

  const maxDaily = Math.max(1, ...stats.daily.map(d => d.views));

  return (
    <div>
      <h2 className="text-xl font-display font-bold mb-4">Visitor Counter</h2>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        {cards.map((c) => (
          <Card key={c.label} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <c.icon className={`h-5 w-5 ${c.color}`} />
              </div>
              <p className="text-2xl font-display font-black">{c.value.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-0 shadow-sm mb-6">
        <CardContent className="p-4">
          <h3 className="font-display font-bold text-sm mb-3">Last 14 Days</h3>
          <div className="flex items-end gap-1 h-32">
            {stats.daily.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1 group">
                <div className="text-[9px] text-muted-foreground opacity-0 group-hover:opacity-100 transition">{d.views}</div>
                <div
                  className="w-full bg-primary/80 rounded-t-sm hover:bg-primary transition"
                  style={{ height: `${(d.views / maxDaily) * 100}%`, minHeight: d.views > 0 ? "2px" : "0" }}
                  title={`${d.date}: ${d.views} views, ${d.uniques} visitors`}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2">
            {stats.daily.filter((_, i) => i % 2 === 0).map((d) => (
              <span key={d.date} className="text-[9px] text-muted-foreground">{d.date}</span>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <h3 className="font-display font-bold text-sm mb-3">Top Pages (30d)</h3>
          {stats.topPaths.length === 0 ? (
            <p className="text-sm text-muted-foreground">No page views yet</p>
          ) : (
            <div className="space-y-2">
              {stats.topPaths.map((p, i) => (
                <div key={p.path} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs text-muted-foreground w-5">{i + 1}.</span>
                    <span className="text-sm font-mono truncate">{p.path}</span>
                  </div>
                  <span className="text-sm text-muted-foreground flex-shrink-0">{p.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminVisitors;
