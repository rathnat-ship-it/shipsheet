import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parseCSV, parseRawText, parseXLSX, isLikelyCSV, isLikelyExcel, type ParsedOrder } from "@/utils/orderParser";
import { processBatch, type BatchResult, type ProcessedItem } from "@/services/batchProcessor";
import { updateShipment, updateLatestBatchSummaryPaperSaved } from "@/services/shipmentService";
import { applySuggestion, type Suggestion } from "@/utils/autocorrect";
import { Upload, FileSpreadsheet, MessageSquare, Loader2, AlertCircle, Copy, BadgeAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { COURIER_OPTIONS, type CourierId } from "@/config/courierFormats";
import { generateExcelBlob, downloadBlob } from "@/modules/export";
import { recordExport } from "@/modules/history";
import { optimizeLabels, type LabelsPerPage } from "@/utils/labelOptimizer";
import { computeCityDistribution, computePincodeClusters, computeTopCities } from "@/utils/clustering";
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function UploadAndProcessOrders() {
  const { user } = useAuth();
  const [pasteText, setPasteText] = useState("");
  const [parsed, setParsed] = useState<ParsedOrder[]>([]);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<BatchResult | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [courier, setCourier] = useState<CourierId>("delhivery");
  const [labelsPerPage, setLabelsPerPage] = useState<LabelsPerPage>(2);
  const [savingPaper, setSavingPaper] = useState(false);
  const [exporting, setExporting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const incompleteCount = useMemo(() => parsed.filter((o) => o.incomplete).length, [parsed]);

  const handleFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    if (file.size === 0) {
      setParsed([]);
      e.target.value = "";
      return;
    }
    try {
      if (isLikelyCSV(file)) {
        const text = await file.text();
        setParsed(parseCSV(text));
      } else if (isLikelyExcel(file)) {
        const orders = await parseXLSX(file);
        setParsed(orders);
      } else {
        const text = await file.text();
        setParsed(parseCSV(text));
      }
    } catch {
      setParsed([]);
    }
    e.target.value = "";
  }, []);

  const handlePasteRaw = useCallback(() => {
    setResult(null);
    setParsed(parseRawText(pasteText));
  }, [pasteText]);

  const handleProcess = useCallback(async () => {
    if (!user?.id || parsed.length === 0) return;
    setProcessing(true);
    setResult(null);
    try {
      const batchResult = await processBatch(user.id, parsed);
      if (mountedRef.current) setResult(batchResult);
    } catch {
      if (mountedRef.current) setResult(null);
    } finally {
      if (mountedRef.current) setProcessing(false);
    }
  }, [user?.id, parsed]);

  const labelStats = useMemo(() => {
    const total = result?.totalShipments ?? 0;
    return optimizeLabels(total, labelsPerPage);
  }, [result?.totalShipments, labelsPerPage]);

  const clustering = useMemo(() => {
    const items = (result?.processed ?? []).map((p) => ({
      city: p.order.city,
      pincode: p.order.pincode,
      state: p.order.state,
    }));
    return {
      topCities: computeTopCities(items, 3),
      cityPie: computeCityDistribution(items).slice(0, 8),
      pincodeBars: computePincodeClusters(items, 10),
    };
  }, [result?.processed]);

  const COLORS = ["#7C3AED", "#d946ef", "#2563eb", "#06b6d4", "#f97316", "#22c55e", "#e11d48", "#64748b"];

  const handleDownloadCourierExcel = useCallback(async () => {
    if (!result || !user?.id) return;
    setExporting(true);
    try {
      const rows = result.processed.map((p) => ({
        name: p.order.name,
        phone: p.order.phone,
        address: p.order.address,
        city: p.order.city,
        state: p.order.state,
        pincode: p.order.pincode,
        riskCategory: p.riskCategory,
        failureProbability: p.failureProbability,
      }));
      const blob = await generateExcelBlob(courier, rows);
      downloadBlob(blob, `ShipSheet_${courier}_${new Date().toISOString().slice(0, 10)}.xlsx`);
      await recordExport(user.id, {
        batchName: "Batch",
        templateUsed: `${labelsPerPage}_per_page`,
        courierFormat: courier,
        labelsCount: result.totalShipments,
        exportType: "excel",
      });
    } catch {
      // swallow export errors
    } finally {
      setExporting(false);
    }
  }, [result, courier, user?.id, labelsPerPage]);

  const handleApplyPaperSaved = useCallback(async () => {
    if (!user?.id || !result) return;
    setSavingPaper(true);
    try {
      await updateLatestBatchSummaryPaperSaved(user.id, labelStats.paperSavedPercent);
    } catch {
      // ignore
    } finally {
      setSavingPaper(false);
    }
  }, [user?.id, result, labelStats.paperSavedPercent]);

  const handleAcceptSuggestion = useCallback(
    async (item: ProcessedItem, suggestion: Suggestion) => {
      if (!item.shipmentId) return;
      setAcceptingId(item.shipmentId);
      try {
        const update: Record<string, string> = {};
        if (suggestion.field === "state") update.state = suggestion.suggested;
        if (suggestion.field === "city") update.city = suggestion.suggested;
        const ok = await updateShipment(item.shipmentId, update);
        if (!ok) return;
        setResult((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            processed: prev.processed.map((p) => {
              if (p.shipmentId !== item.shipmentId) return p;
              const remaining = (p.suggestions || []).filter(
                (s) => !(s.field === suggestion.field && s.original === suggestion.original && s.suggested === suggestion.suggested)
              );
              return { ...p, order: applySuggestion(p.order, suggestion), suggestions: remaining.length > 0 ? remaining : null };
            }),
          };
        });
      } finally {
        setAcceptingId(null);
      }
    },
    []
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display flex items-center gap-2">
          <Upload className="w-5 h-5" />
          Upload & Process Orders
        </CardTitle>
        <CardDescription>
          Upload CSV/XLSX or paste raw order text (WhatsApp / Instagram DM format). We parse phone, pincode, name, address, city & state.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Tabs defaultValue="file">
          <TabsList>
            <TabsTrigger value="file">CSV / Excel</TabsTrigger>
            <TabsTrigger value="paste">Paste text</TabsTrigger>
          </TabsList>
          <TabsContent value="file" className="space-y-4 pt-4">
            <div className="flex flex-wrap items-center gap-4">
              <Label className="cursor-pointer">
                <span className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm hover:bg-accent">
                  <FileSpreadsheet className="w-4 h-4" />
                  Choose CSV or XLSX
                </span>
                <input type="file" accept=".csv,.xlsx,.xls" className="sr-only" onChange={handleFile} />
              </Label>
            </div>
          </TabsContent>
          <TabsContent value="paste" className="space-y-4 pt-4">
            <Textarea
              placeholder="Paste raw orders (one per block or line)..."
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={6}
              className="resize-y"
            />
            <Button onClick={handlePasteRaw} variant="secondary">
              <MessageSquare className="w-4 h-4 mr-2" />
              Parse pasted text
            </Button>
          </TabsContent>
        </Tabs>

        {parsed.length > 0 && (
          <>
            <p className="text-sm text-muted-foreground">
              Parsed <strong>{parsed.length}</strong> order(s). Incomplete: {incompleteCount}.
            </p>
            <Button onClick={handleProcess} disabled={processing || !user?.id}>
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing…
                </>
              ) : (
                "Process batch"
              )}
            </Button>
          </>
        )}

        {result && (
          <div className="space-y-4 rounded-lg border border-border p-4">
            <h4 className="font-display font-semibold">Batch summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <p className="text-lg font-semibold">{result.totalShipments}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Duplicate rate</p>
                <p className="text-lg font-semibold">{result.duplicateRate.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Error rate</p>
                <p className="text-lg font-semibold">{result.errorRate.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">High risk %</p>
                <p className="text-lg font-semibold text-destructive">{result.highRiskPercentage.toFixed(1)}%</p>
              </div>
            </div>
            <div className="max-h-80 overflow-auto space-y-2">
              {result.processed.map((item, i) => (
                <div
                  key={item.shipmentId ?? `${item.order.phone}-${item.order.pincode}-${i}`}
                  className={cn(
                    "rounded-md border p-3 text-sm",
                    item.duplicate && "border-amber-500/50 bg-amber-500/5",
                    item.riskCategory === "high" && "border-destructive/30 bg-destructive/5"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{item.order.name || "—"}</span>
                    {item.duplicate && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-xs">
                        <Copy className="w-3 h-3" /> Duplicate
                      </span>
                    )}
                    {item.riskCategory === "high" && (
                      <span className="inline-flex items-center gap-1 rounded bg-destructive/20 px-1.5 py-0.5 text-xs text-destructive">
                        <AlertCircle className="w-3 h-3" /> High risk
                      </span>
                    )}
                    {item.incomplete && (
                      <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-xs">
                        Incomplete
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground mt-1">{item.order.phone} · {item.order.pincode}</p>
                  {item.suggestions && item.suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-primary/10 text-primary px-1.5 py-0.5 text-xs font-medium">
                        <BadgeAlert className="w-3 h-3" /> Suggested Correction
                      </span>
                      {item.suggestions.map((s, j) => (
                        <Button
                          key={`${s.field}-${s.original}-${s.suggested}-${j}`}
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          disabled={acceptingId === item.shipmentId}
                          onClick={() => handleAcceptSuggestion(item, s)}
                        >
                          {s.field}: {s.original} → {s.suggested}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              <div className="rounded-md border p-4 space-y-3">
                <h5 className="font-display font-semibold">Courier export (Excel)</h5>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <Select value={courier} onValueChange={(v) => setCourier(v as CourierId)}>
                    <SelectTrigger className="sm:w-56">
                      <SelectValue placeholder="Select courier" />
                    </SelectTrigger>
                    <SelectContent>
                      {COURIER_OPTIONS.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleDownloadCourierExcel} disabled={exporting}>
                    {exporting ? "Preparing…" : "Download formatted Excel"}
                  </Button>
                </div>
              </div>

              <div className="rounded-md border p-4 space-y-3">
                <h5 className="font-display font-semibold">Label optimization</h5>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <Select value={String(labelsPerPage)} onValueChange={(v) => setLabelsPerPage(Number(v) as LabelsPerPage)}>
                    <SelectTrigger className="sm:w-56">
                      <SelectValue placeholder="Labels per page" />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4].map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n} label{n === 1 ? "" : "s"} per page
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleApplyPaperSaved} disabled={savingPaper || !user?.id}>
                    {savingPaper ? "Saving…" : "Save paper saved %"}
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground">
                  Pages used: <strong>{labelStats.totalPages}</strong> · Grid: {labelStats.grid.rows}×{labelStats.grid.cols} ·{" "}
                  <span className="text-foreground font-medium">Estimated Paper Saved: {labelStats.paperSavedPercent.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              <div className="rounded-md border p-4 space-y-3">
                <h5 className="font-display font-semibold">City distribution</h5>
                {clustering.cityPie.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No data yet.</p>
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={clustering.cityPie} dataKey="value" nameKey="name" outerRadius={80} stroke="none" label>
                          {clustering.cityPie.map((_, idx) => (
                            <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {clustering.topCities.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Top cities:{" "}
                    <span className="text-foreground">
                      {clustering.topCities.map((c) => `${c.city} (${c.percent.toFixed(0)}%)`).join(", ")}
                    </span>
                  </p>
                )}
              </div>

              <div className="rounded-md border p-4 space-y-3">
                <h5 className="font-display font-semibold">Pincode clusters</h5>
                {clustering.pincodeBars.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No data yet.</p>
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={clustering.pincodeBars}>
                        <XAxis dataKey="pincode" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill="#7C3AED" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
