import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  applyOptimizedOrders,
  computeOptimizedOrders,
  loadRouteOptimizationShipments,
  type RouteShipment,
} from "@/pages/user-dashboard/services/routeOptimizationService";

export function RouteOptimizationPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<RouteShipment[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const data = await loadRouteOptimizationShipments(user.id, 2000);
        if (!cancelled) setRows(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const byCity = useMemo(() => {
    const map = new Map<string, RouteShipment[]>();
    for (const r of rows) {
      if (!map.has(r.city)) map.set(r.city, []);
      map.get(r.city)!.push(r);
    }
    // Sort cities by volume desc
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [rows]);

  return (
    <div className="space-y-6">
      <Card className="rounded-xl border-white/[0.08] bg-white/[0.04] backdrop-blur-md">
        <CardHeader>
          <CardTitle className="font-display text-foreground">Route Optimization</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            This is a <strong>simulation</strong> that optimizes delivery sequence <strong>within the same city only</strong>.
            For each city, shipments are sorted by pincode ascending and assigned an <code>optimized_route_order</code>.
          </p>
          <div>
            <Button
              size="sm"
              className="btn-violet-gradient rounded-lg"
              disabled={loading || saving || rows.length === 0}
              onClick={async () => {
                if (!user?.id) return;
                setSaving(true);
                try {
                  const updates = computeOptimizedOrders(rows);
                  const ok = await applyOptimizedOrders(updates);
                  if (!ok) return;
                  // Update local view
                  const nextOrder = new Map<string, number>();
                  for (const u of updates) nextOrder.set(u.id, u.optimized_route_order);
                  setRows((prev) =>
                    prev.map((r) => ({
                      ...r,
                      optimizedRouteOrder: nextOrder.get(r.addressId) ?? r.optimizedRouteOrder,
                    })),
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? "Optimizing…" : "Run optimization"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl border-white/[0.08] bg-white/[0.04] backdrop-blur-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-display text-foreground">Optimized Delivery Sequence</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading shipments…</div>
          ) : byCity.length === 0 ? (
            <div className="text-sm text-muted-foreground">No shipment data available. Generate labels in Quick Delivery first.</div>
          ) : (
            <div className="space-y-6">
              {byCity.map(([city, group]) => {
                const sorted = [...group].sort((a, b) => {
                  const oa = a.optimizedRouteOrder ?? Number.MAX_SAFE_INTEGER;
                  const ob = b.optimizedRouteOrder ?? Number.MAX_SAFE_INTEGER;
                  if (oa !== ob) return oa - ob;
                  return Number(a.pincode) - Number(b.pincode);
                });
                return (
                  <div key={city} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-medium">{city}</div>
                      <div className="text-xs text-muted-foreground">{group.length} shipments</div>
                    </div>
                    <div className="grid gap-2">
                      {sorted.slice(0, 25).map((r) => (
                        <div key={r.addressId} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm hover:bg-violet-500/5 transition-colors">
                          <div className="min-w-0">
                            <div className="truncate font-medium">{r.name || "—"}</div>
                            <div className="truncate text-xs text-muted-foreground">{r.phone || "—"} · {r.pincode}</div>
                          </div>
                          <div className="shrink-0 text-xs font-semibold">
                            #{r.optimizedRouteOrder ?? "—"}
                          </div>
                        </div>
                      ))}
                      {sorted.length > 25 && (
                        <div className="text-xs text-muted-foreground">
                          Showing first 25. Run optimization and use filters/export for full sequence if needed.
                        </div>
                      )}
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

