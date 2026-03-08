/**
 * Analytics module – business intelligence only.
 * Charts: template usage (pie), export type (bar), error trend (line).
 * Never mixes with batch logic.
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getAnalyticsStats,
  getErrorTrend,
  getTopCities,
} from "@/modules/analytics";
import type { AnalyticsStats } from "@/modules/analytics";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from "recharts";

const COLORS = ["#8B5CF6", "#A78BFA", "#7C3AED", "#6D28D9", "#C4B5FD", "#22c55e"];
const tooltipStyle = {
  backgroundColor: "hsl(240 10% 18%)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: "8px",
};

export function AnalyticsPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AnalyticsStats | null>(null);
  const [errorTrend, setErrorTrend] = useState<{ name: string; error: number }[]>([]);
  const [topCities, setTopCities] = useState<{ city: string; percent: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const [s, trend, cities] = await Promise.all([
          getAnalyticsStats(user.id),
          getErrorTrend(user.id),
          getTopCities(user.id),
        ]);
        if (!cancelled) {
          setStats(s);
          setErrorTrend(trend);
          setTopCities(cities);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [user?.id]);

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        Loading analytics…
      </div>
    );
  }

  const templatePie = stats
    ? [
        { name: stats.mostUsedTemplate, value: 1 },
        { name: "Other", value: Math.max(0, stats.exportStats.excel + stats.exportStats.pdf - 1) },
      ].filter((d) => d.value > 0)
    : [];

  const exportBar = stats
    ? [
        { name: "Excel", count: stats.exportStats.excel },
        { name: "PDF", count: stats.exportStats.pdf },
      ]
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <Card className="rounded-xl border-white/[0.08] bg-white/[0.04] backdrop-blur-md">
        <CardHeader>
          <CardTitle className="font-display text-foreground">Analytics</CardTitle>
          <p className="text-sm text-muted-foreground mt-0.5">
            Business intelligence. Labels, batches, errors, templates, exports.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Total labels", value: stats?.totalLabelsGenerated ?? 0 },
              { label: "Total batches", value: stats?.totalBatchesCreated ?? 0 },
              { label: "Failed addresses", value: stats?.failedAddressesCount ?? 0 },
              { label: "Most used template", value: stats?.mostUsedTemplate ?? "—" },
              { label: "Exports (Excel / PDF)", value: stats ? `${stats.exportStats.excel} / ${stats.exportStats.pdf}` : "—" },
            ].map((m, i) => (
              <motion.div
                key={m.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-4"
              >
                <div className="text-xs text-muted-foreground">{m.label}</div>
                <div className="text-lg font-semibold text-foreground mt-1">{m.value}</div>
              </motion.div>
            ))}
          </div>

          {errorTrend.length > 0 && (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-4">
              <div className="font-medium text-foreground mb-3">Error trend</div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={errorTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(240 5% 65%)" }} />
                    <YAxis tickFormatter={(v) => `${v}%`} tick={{ fill: "hsl(240 5% 65%)" }} />
                    <RechartsTooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: unknown) => [`${Number(v).toFixed(1)}%`, "Error rate"]}
                    />
                    <Line type="monotone" dataKey="error" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6">
            {exportBar.some((d) => d.count > 0) && (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-4">
                <div className="font-medium text-foreground mb-3">Export type</div>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={exportBar}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="name" tick={{ fill: "hsl(240 5% 65%)" }} />
                      <YAxis allowDecimals={false} tick={{ fill: "hsl(240 5% 65%)" }} />
                      <RechartsTooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
            {topCities.length > 0 && (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-4">
                <div className="font-medium text-foreground mb-3">Top cities</div>
                <div className="text-sm text-muted-foreground">
                  {topCities.map((c) => `${c.city} (${c.percent.toFixed(0)}%)`).join(", ")}
                </div>
              </div>
            )}
          </div>

          {!stats?.totalLabelsGenerated && !stats?.totalBatchesCreated && (
            <div className="text-sm text-muted-foreground py-12 text-center">
              No data yet. Process batches or generate labels to see analytics.
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
