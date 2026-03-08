import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { getUserDashboardOverview } from "@/pages/user-dashboard/services/userDashboardOverviewService";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { Activity, Copy, Layers, Package, TrendingUp } from "lucide-react";

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) ? v : 0;
}

const STAT_CARDS = [
  {
    title: "Total Shipments",
    valueKey: "totalShipments",
    icon: Package,
    hint: "All-time",
    color: "from-violet-500/20 to-purple-600/10",
    iconBg: "bg-violet-500/20",
  },
  {
    title: "Duplicate Rate",
    valueKey: "duplicateRate",
    icon: Copy,
    hint: "Avg across batches",
    color: "from-fuchsia-500/20 to-pink-600/10",
    iconBg: "bg-fuchsia-500/20",
  },
  {
    title: "Error Trend",
    valueKey: "errorTrend",
    icon: Activity,
    hint: "Last batch",
    color: "from-blue-500/20 to-cyan-600/10",
    iconBg: "bg-blue-500/20",
  },
  {
    title: "Paper Saved",
    valueKey: "paperSaved",
    icon: Layers,
    hint: "Avg",
    color: "from-emerald-500/20 to-teal-600/10",
    iconBg: "bg-emerald-500/20",
  },
  {
    title: "Total Batches",
    valueKey: "totalBatches",
    icon: TrendingUp,
    hint: "All-time",
    color: "from-amber-500/20 to-orange-600/10",
    iconBg: "bg-amber-500/20",
  },
];

export function BusinessInsightsDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Awaited<ReturnType<typeof getUserDashboardOverview>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const overview = await getUserDashboardOverview(user.id);
        if (cancelled) return;
        setData(overview);
      } catch {
        if (cancelled) return;
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const metrics = data?.metrics;
  const charts = data?.charts;
  const COLORS = ["#8B5CF6", "#A78BFA", "#7C3AED", "#6D28D9", "#C4B5FD", "#5B21B6", "#EDE9FE"];

  const getStatValue = (key: string) => {
    if (!metrics) return "—";
    switch (key) {
      case "totalShipments":
        return (metrics.totalShipmentsProcessed ?? 0).toLocaleString();
      case "duplicateRate":
        return `${safeNum(metrics.duplicateRatePercent).toFixed(1)}%`;
      case "errorTrend":
        const trend = metrics.errorTrendLast3 ?? [];
        return trend.length === 0 ? "—" : `${safeNum(trend[trend.length - 1]?.error).toFixed(1)}%`;
      case "paperSaved":
        return `${safeNum(metrics.paperSavedPercent).toFixed(1)}%`;
      case "totalBatches":
        return (metrics.totalBatchesProcessed ?? 0).toLocaleString();
      default:
        return "—";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-display text-foreground">Overview</CardTitle>
          <p className="text-sm text-muted-foreground mt-0.5">
            Key metrics and insights from your shipping activity.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {loading ? (
            <div className="text-sm text-muted-foreground py-8">Loading analytics…</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {STAT_CARDS.map((m, i) => (
                  <motion.div
                    key={m.title}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    className={`rounded-xl border border-white/[0.08] bg-gradient-to-br ${m.color} backdrop-blur p-4 shadow-lg`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-muted-foreground font-medium">{m.title}</div>
                        <div className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                          {getStatValue(m.valueKey)}
                        </div>
                        <div className="mt-2 h-1.5 w-16 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA]" />
                        </div>
                        <div className="mt-1.5 text-[11px] text-muted-foreground">{m.hint}</div>
                      </div>
                      <div
                        className={`h-10 w-10 rounded-xl ${m.iconBg} text-primary flex items-center justify-center border border-white/10`}
                      >
                        <m.icon className="h-5 w-5" />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.04] backdrop-blur p-4"
                >
                  <div className="font-medium text-foreground mb-3">City distribution</div>
                  {!charts?.cityDistribution || charts.cityDistribution.length === 0 ? (
                    <div className="text-sm text-muted-foreground h-56 flex items-center justify-center">
                      No shipment data yet.
                    </div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={charts.cityDistribution}
                            dataKey="value"
                            nameKey="name"
                            outerRadius={80}
                            stroke="none"
                            label
                          >
                            {charts.cityDistribution.map((_, idx) => (
                              <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: "hsl(240 10% 18%)",
                              border: "1px solid rgba(255,255,255,0.1)",
                              borderRadius: "8px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.04] backdrop-blur p-4 lg:col-span-2"
                >
                  <div className="font-medium text-foreground mb-3">Error trend</div>
                  {!charts?.errorTrend || charts.errorTrend.length === 0 ? (
                    <div className="text-sm text-muted-foreground h-56 flex items-center justify-center">
                      No batch history yet.
                    </div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={charts.errorTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(240 5% 65%)" }} />
                          <YAxis tickFormatter={(v) => `${v}%`} tick={{ fill: "hsl(240 5% 65%)" }} />
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: "hsl(240 10% 18%)",
                              border: "1px solid rgba(255,255,255,0.1)",
                              borderRadius: "8px",
                            }}
                            formatter={(v: unknown) => [`${safeNum(v).toFixed(1)}%`, "Error rate"]}
                          />
                          <Line type="monotone" dataKey="error" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </motion.div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.04] backdrop-blur p-4"
                >
                  <div className="font-medium text-foreground mb-3">Pincode clusters</div>
                  {!charts?.pincodeClusters || charts.pincodeClusters.length === 0 ? (
                    <div className="text-sm text-muted-foreground h-56 flex items-center justify-center">
                      No shipment data yet.
                    </div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={charts.pincodeClusters}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="pincode" tick={{ fontSize: 10, fill: "hsl(240 5% 65%)" }} />
                          <YAxis allowDecimals={false} tick={{ fill: "hsl(240 5% 65%)" }} />
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: "hsl(240 10% 18%)",
                              border: "1px solid rgba(255,255,255,0.1)",
                              borderRadius: "8px",
                            }}
                          />
                          <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.04] backdrop-blur p-4"
                >
                  <div className="font-medium text-foreground mb-3">Template usage</div>
                  {!charts?.templateUsage || charts.templateUsage.length === 0 ? (
                    <div className="text-sm text-muted-foreground h-56 flex items-center justify-center">
                      No exports yet.
                    </div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={charts.templateUsage}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(240 5% 65%)" }} />
                          <YAxis allowDecimals={false} tick={{ fill: "hsl(240 5% 65%)" }} />
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: "hsl(240 10% 18%)",
                              border: "1px solid rgba(255,255,255,0.1)",
                              borderRadius: "8px",
                            }}
                          />
                          <Bar dataKey="value" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </motion.div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
