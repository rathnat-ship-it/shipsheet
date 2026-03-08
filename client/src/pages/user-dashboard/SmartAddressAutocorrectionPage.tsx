import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { BadgeAlert, Check, X, ExternalLink } from "lucide-react";
import {
  acceptSuggestion,
  loadAndPersistAutocorrections,
  rejectSuggestion,
  type AutocorrectionItem,
} from "@/pages/user-dashboard/services/smartAutocorrectionService";
import { loadGeoClustering, type GeoClusteringResult } from "@/pages/user-dashboard/services/geoClusteringService";
import { getShipmentsWithAddresses } from "@/services/shipmentService";
import { detectAddressErrors, formatAddressForDisplay } from "@/utils/addressErrorDetection";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { Link } from "react-router-dom";

const CHART_COLORS = ["#5B21B6", "#7C3AED", "#8B5CF6", "#A78BFA", "#C4B5FD", "#DDD6FE", "#EDE9FE", "#F5F3FF"];

export function SmartAddressAutocorrectionPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AutocorrectionItem[]>([]);
  const [geoData, setGeoData] = useState<GeoClusteringResult | null>(null);
  const [errorReportRows, setErrorReportRows] = useState<Array<{
    id: string;
    address: string;
    issue: string;
    suggestedFix: string;
  }>>([]);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const [rows, geo] = await Promise.all([
          loadAndPersistAutocorrections(user.id, 120),
          loadGeoClustering(user.id, 5000),
        ]);
        if (!cancelled) {
          setItems(rows);
          setGeoData(geo);
        }

        const shipments = await getShipmentsWithAddresses(user.id, 200);
        const report: typeof errorReportRows = [];
        for (const s of shipments) {
          const errs = detectAddressErrors({
            recipientName: s.name,
            phone: s.phone,
            addressLine: s.address,
            city: s.city,
            state: s.state,
            pincode: s.pincode,
          });
          for (const e of errs) {
            report.push({
              id: `${s.id}-${e.field}`,
              address: formatAddressForDisplay(s),
              issue: e.message,
              suggestedFix: e.suggestedFix,
            });
          }
        }
        if (!cancelled) setErrorReportRows(report);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const actionable = useMemo(() => items.filter((i) => i.suggestion && !i.address.autocorrected), [items]);
  const hasShipmentData = (geoData?.totals?.shipments ?? 0) > 0;
  const topCityText = geoData?.totals?.top3Cities?.[0]
    ? `${geoData.totals.top3Cities[0].city} (${geoData.totals.top3Cities[0].percent.toFixed(0)}%)`
    : "—";
  const totalCities = geoData?.charts?.cityDistribution?.length ?? 0;

  return (
    <div className="space-y-6">
      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="font-display text-foreground">Address Intelligence</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Analytics and corrections from your Quick Delivery shipment data. Generate labels in Quick Delivery to populate this page.
          </p>
        </CardContent>
      </Card>

      {/* Analytics */}
      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display text-foreground">Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : !hasShipmentData ? (
            <div className="text-sm text-muted-foreground py-8 text-center">
              No shipment data available. Generate labels in Quick Delivery first.
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-muted/30 p-4">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Total Cities</div>
                  <div className="mt-1 text-2xl font-bold text-foreground">{totalCities}</div>
                </div>
                <div className="rounded-xl border border-border bg-muted/30 p-4">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Top Shipping City</div>
                  <div className="mt-1 text-lg font-semibold text-foreground truncate">{topCityText}</div>
                </div>
                <div className="rounded-xl border border-border bg-muted/30 p-4">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Pincode Clusters</div>
                  <div className="mt-1 text-2xl font-bold text-foreground">
                    {geoData?.charts?.pincodeClusters?.length ?? 0}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-3">City Distribution</h4>
                  {!geoData?.charts?.cityDistribution?.length ? (
                    <div className="text-sm text-muted-foreground h-64 flex items-center justify-center rounded-xl border border-dashed border-border">
                      No city data
                    </div>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={geoData.charts.cityDistribution}
                            dataKey="value"
                            nameKey="name"
                            outerRadius={80}
                            stroke="none"
                            label
                          >
                            {geoData.charts.cityDistribution.map((_, idx) => (
                              <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "8px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-3">Pincode Clusters</h4>
                  {!geoData?.charts?.pincodeClusters?.length ? (
                    <div className="text-sm text-muted-foreground h-64 flex items-center justify-center rounded-xl border border-dashed border-border">
                      No pincode data
                    </div>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={geoData.charts.pincodeClusters}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.5)" />
                          <XAxis dataKey="pincode" tick={{ fontSize: 10 }} />
                          <YAxis allowDecimals={false} />
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "8px",
                            }}
                          />
                          <Bar dataKey="count" fill="hsl(262 83% 58%)" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Address Error Report */}
      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display text-foreground">Address Error Report</CardTitle>
          <p className="text-sm text-muted-foreground mt-0.5">
            Detected issues in shipment addresses. Fix in Quick Delivery.
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : errorReportRows.length === 0 ? (
            <div className="text-sm text-muted-foreground py-8 text-center">
              No address errors detected. {!hasShipmentData && "Generate labels in Quick Delivery first."}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                      Address
                    </th>
                    <th className="text-left font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                      Detected Issue
                    </th>
                    <th className="text-left font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                      Suggested Fix
                    </th>
                    <th className="text-right font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {errorReportRows.map((row) => (
                    <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 max-w-[200px] truncate text-foreground" title={row.address}>
                        {row.address}
                      </td>
                      <td className="px-4 py-3 text-amber-600 dark:text-amber-400">{row.issue}</td>
                      <td className="px-4 py-3 text-muted-foreground">{row.suggestedFix}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to="/user-dashboard/quick-delivery">
                          <Button variant="outline" size="sm" className="gap-1">
                            <ExternalLink className="w-3 h-3" />
                            Fix in Quick Delivery
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Suggested corrections (autocorrection) */}
      <Card className="rounded-xl border-card-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display text-foreground">Suggested Address Corrections</CardTitle>
          <p className="text-sm text-muted-foreground mt-0.5">
            State/city validation and pincode-state mismatch corrections.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading shipments…</div>
          ) : actionable.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6">
              {items.length === 0
                ? "No shipment data available. Generate labels in Quick Delivery to see suggestions here."
                : "No suggestions found for recent shipments."}
            </div>
          ) : (
            <div className="space-y-3">
              {actionable.map((item) => {
                const s = item.suggestion!;
                const shipment = item.shipment;
                return (
                  <div key={item.address.id} className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate text-foreground">{shipment.name || "—"}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {shipment.phone || "—"} · {shipment.pincode || "—"} · {shipment.city || "—"}, {shipment.state || "—"}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded bg-primary/10 text-primary px-2 py-1 text-xs font-medium">
                        <BadgeAlert className="w-3 h-3" /> Suggested Correction
                      </span>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="text-xs uppercase tracking-wider text-muted-foreground">Original</div>
                        <div className="mt-2 text-sm">
                          <div>City: {shipment.city || "—"}</div>
                          <div>State: {shipment.state || "—"}</div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="text-xs uppercase tracking-wider text-muted-foreground">Suggested</div>
                        <div className="mt-2 text-sm">
                          <div>City: {s.correctedCity || shipment.city || "—"}</div>
                          <div>State: {s.correctedState || shipment.state || "—"}</div>
                          <div className="mt-2 text-xs text-muted-foreground">{s.reason}</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="gap-2 bg-primary hover:bg-primary/90"
                        disabled={savingId === item.address.id}
                        onClick={async () => {
                          setSavingId(item.address.id);
                          try {
                            const ok = await acceptSuggestion({
                              shipmentId: shipment.id,
                              addressId: item.address.id,
                              suggestion: s,
                            });
                            if (!ok) return;
                            setItems((prev) =>
                              prev.map((p) =>
                                p.address.id === item.address.id
                                  ? {
                                      ...p,
                                      address: { ...p.address, autocorrected: true, suggestions: null },
                                      shipment: {
                                        ...p.shipment,
                                        city: s.correctedCity || p.shipment.city,
                                        state: s.correctedState || p.shipment.state,
                                      },
                                    }
                                  : p,
                              ),
                            );
                          } finally {
                            setSavingId(null);
                          }
                        }}
                      >
                        <Check className="w-4 h-4" />
                        Accept Suggestion
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        disabled={savingId === item.address.id}
                        onClick={async () => {
                          setSavingId(item.address.id);
                          try {
                            const ok = await rejectSuggestion({ addressId: item.address.id });
                            if (!ok) return;
                            setItems((prev) =>
                              prev.map((p) =>
                                p.address.id === item.address.id
                                  ? { ...p, address: { ...p.address, suggestions: null }, suggestion: null }
                                  : p,
                              ),
                            );
                          } finally {
                            setSavingId(null);
                          }
                        }}
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
