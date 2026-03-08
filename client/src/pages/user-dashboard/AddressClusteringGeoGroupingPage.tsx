import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { loadGeoClustering, type GeoClusteringResult } from "@/pages/user-dashboard/services/geoClusteringService";

export function AddressClusteringGeoGroupingPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<GeoClusteringResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const res = await loadGeoClustering(user.id, 5000);
        if (!cancelled) setData(res);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const COLORS = ["#7C3AED", "#d946ef", "#2563eb", "#06b6d4", "#f97316", "#22c55e", "#e11d48", "#64748b"];

  const topCitiesText = useMemo(() => {
    const top = data?.totals.top3Cities ?? [];
    if (top.length === 0) return "—";
    return top.map((c) => `${c.city} (${c.percent.toFixed(0)}%)`).join(", ");
  }, [data?.totals.top3Cities]);

  return (
    <div className="space-y-6">
      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-display text-foreground">Address Clustering & Geo Grouping</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Uses <strong>processed shipment data</strong> only. Groups by city, pincode, and region (derived from state).
        </CardContent>
      </Card>

      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display text-foreground">Summary</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div>
            <div className="text-xs text-muted-foreground">Shipments</div>
            <div className="text-lg font-semibold">{loading ? "—" : (data?.totals.shipments ?? 0)}</div>
          </div>
          <div className="md:col-span-2">
            <div className="text-xs text-muted-foreground">Top 3 dominant cities</div>
            <div className="text-sm font-medium text-foreground">{loading ? "—" : topCitiesText}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Pincode concentration %</div>
            <div className="text-lg font-semibold">
              {loading ? "—" : `${(data?.totals.pincodeConcentrationPercent ?? 0).toFixed(1)}%`}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Pincode-state mismatch %</div>
            <div className="text-lg font-semibold">
              {loading ? "—" : `${(data?.totals.pincodeStateMismatchPercent ?? 0).toFixed(1)}%`}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-xl border-card-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display text-foreground">City distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !data?.charts.cityDistribution.length ? (
              <div className="text-sm text-muted-foreground">No shipment data available. Generate labels in Quick Delivery first.</div>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.charts.cityDistribution} dataKey="value" nameKey="name" outerRadius={90} stroke="none" label>
                      {data.charts.cityDistribution.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ backgroundColor: "hsl(240 10% 18%)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-card-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display text-foreground">Pincode clusters</CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !data?.charts.pincodeClusters.length ? (
              <div className="text-sm text-muted-foreground">No shipment data available. Generate labels in Quick Delivery first.</div>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.pincodeClusters}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="pincode" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <RechartsTooltip contentStyle={{ backgroundColor: "hsl(240 10% 18%)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px" }} />
                    <Bar dataKey="count" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

