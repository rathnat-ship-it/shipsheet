import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Square, SquareStack, StickyNote, FileText, FileType2, AlertCircle, ClipboardPaste } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  FromAddress,
  QuickDeliveryLabelCount,
  QuickDeliveryValidationError,
  ToAddress,
} from "@/utils/quickDeliveryTypes";
import { calculateQuickDeliveryLayout } from "@/utils/quickDeliveryLayout";
import { validateQuickDeliveryInput } from "@/utils/quickDeliveryValidation";
import { generateQuickDeliveryPdf } from "@/utils/quickDeliveryPdf";
import { generateQuickDeliveryDocx } from "@/utils/quickDeliveryDocx";
import { fetchFromAddress } from "@/services/profileService";
import { useAuth } from "@/context/AuthContext";
import { parseSingleAddress } from "@/modules/quick-delivery";
import { detectAddressErrors } from "@/utils/addressErrorDetection";
import { recordExport } from "@/modules/history";
import { insertShipment, insertAddress } from "@/services/shipmentService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { LabelPreview } from "@/modules/quickDelivery/LabelPreview";
import { Link } from "react-router-dom";

type TemplateOption = {
  id: QuickDeliveryLabelCount;
  title: string;
  short: string;
  icon: typeof Square;
};

const TEMPLATE_OPTIONS: TemplateOption[] = [
  { id: 1, title: "1 Label", short: "1", icon: Square },
  { id: 2, title: "2 Labels", short: "2", icon: SquareStack },
  { id: 3, title: "3 Labels", short: "3", icon: StickyNote },
];

function createEmptyToAddress(): ToAddress {
  return {
    recipientName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
  };
}

export function QuickDeliveryPage() {
  const [template, setTemplate] = useState<QuickDeliveryLabelCount>(1);
  const [from, setFrom] = useState<FromAddress | null>(null);
  const [toList, setToList] = useState<ToAddress[]>([createEmptyToAddress()]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [errors, setErrors] = useState<QuickDeliveryValidationError[]>([]);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [pasteTexts, setPasteTexts] = useState<string[]>([""]);

  const { user } = useAuth();

  function handlePasteParse(index: number) {
    const text = pasteTexts[index] ?? "";
    if (!text.trim()) return;
    const parsed = parseSingleAddress(text);
    setToList((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              recipientName: parsed.recipientName,
              phone: parsed.phone,
              addressLine: parsed.addressLine,
              city: parsed.city,
              state: parsed.state,
              pincode: parsed.pincode,
            }
          : item
      )
    );
  }

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoadingProfile(true);
      try {
        const addr = await fetchFromAddress(user.id);
        if (!cancelled) {
          setFrom(addr);
          const hasRequired = addr.companyName && addr.phone && addr.pincode;
          setProfileError(hasRequired ? null : "Complete your sender profile (Company, Phone, Pincode) in Profile to generate labels.");
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Failed to load sender profile.";
          setProfileError(msg);
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    setToList((prev) => {
      if (prev.length === template) return prev;
      if (prev.length < template) {
        return [...prev, ...Array.from({ length: template - prev.length }, createEmptyToAddress)];
      }
      return prev.slice(0, template);
    });
  }, [template]);

  useEffect(() => {
    setPasteTexts((prev) => {
      if (prev.length === template) return prev;
      if (prev.length < template) {
        return [...prev, ...Array.from({ length: template - prev.length }, () => "")];
      }
      return prev.slice(0, template);
    });
  }, [template]);

  const fieldErrors = useMemo(() => {
    const map = new Map<string, string>();
    errors.forEach((err) => {
      const key = err.index != null ? `${err.field}-${err.index}` : err.field;
      if (!map.has(key)) {
        map.set(key, err.message);
      }
    });
    return map;
  }, [errors]);

  const addressWarnings = useMemo(() => {
    const warnings: { index: number; message: string }[] = [];
    toList.forEach((to, i) => {
      const errs = detectAddressErrors(to);
      const first = errs[0];
      if (first) {
        warnings.push({ index: i + 1, message: `Address Error Detected: ${first.message}` });
      }
    });
    return warnings;
  }, [toList]);

  function handleToChange(index: number, field: keyof ToAddress, value: string) {
    setToList((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  }

  function validateCurrent(): boolean {
    const result = validateQuickDeliveryInput(template, from, toList);
    setErrors(result.errors);
    return result.ok;
  }

  async function persistQuickDeliveryShipments() {
    if (!user?.id) return;
    for (const to of toList) {
      const shipment = await insertShipment(user.id, {
        name: to.recipientName || null,
        phone: to.phone || null,
        address: to.addressLine || null,
        city: to.city || null,
        state: to.state || null,
        pincode: to.pincode || null,
      });
      if (shipment?.id) {
        await insertAddress(shipment.id, {
          failure_probability: 0,
          risk_category: "low",
          autocorrected: false,
          suggestions: null,
        });
      }
    }
  }

  async function handleGenerate(kind: "pdf" | "docx") {
    if (!validateCurrent() || !from || !user?.id) return;
    const layout = calculateQuickDeliveryLayout(template);
    try {
      if (kind === "pdf") {
        setExportingPdf(true);
        await generateQuickDeliveryPdf(from, toList, layout);
      } else {
        setExportingDocx(true);
        await generateQuickDeliveryDocx(from, toList, layout);
      }
      await persistQuickDeliveryShipments();
      await recordExport(user.id, {
        batchName: "Quick Delivery",
        templateUsed: `${template}_per_page`,
        courierFormat: "standard",
        labelsCount: toList.length,
        exportType: kind,
      });
    } catch {
      //
    } finally {
      setExportingPdf(false);
      setExportingDocx(false);
    }
  }

  const hasBlockingError = !!profileError;
  const isBusy = exportingPdf || exportingDocx || loadingProfile;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-1"
      >
        <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground">
          Quick Delivery Labels
        </h2>
        <p className="text-muted-foreground text-sm md:text-base">
          Generate print-ready A4 labels for Instagram and small business orders.
        </p>
      </motion.div>

      {/* Label Layout Selector */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <Label className="block text-sm font-medium text-muted-foreground mb-3">
          Label layout
        </Label>
        <div className="flex flex-wrap gap-3">
          {TEMPLATE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = opt.id === template;
            return (
              <motion.button
                key={opt.id}
                type="button"
                onClick={() => setTemplate(opt.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-center gap-3 rounded-xl border px-5 py-3.5 transition-all duration-200 ${
                  selected
                    ? "border-primary/50 bg-primary/15 text-primary shadow-lg shadow-primary/20"
                    : "border-border bg-muted/30 text-muted-foreground hover:border-primary/30 hover:bg-muted/50 hover:text-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-semibold">{opt.title}</span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Address Inputs */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="rounded-xl border-card-border bg-card shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-display">Recipient details</CardTitle>
            <p className="text-sm text-muted-foreground mt-0.5">
              Paste full addresses or enter manually. Use one box per label.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs defaultValue="paste" className="w-full">
              <TabsList className="rounded-lg bg-muted/50 p-1 border border-border">
                <TabsTrigger value="paste" className="rounded-md data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                  Paste address
                </TabsTrigger>
                <TabsTrigger value="manual" className="rounded-md data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                  Manual entry
                </TabsTrigger>
              </TabsList>
              <TabsContent value="paste" className="space-y-4 pt-4">
                {Array.from({ length: template }, (_, i) => (
                  <div key={i} className="space-y-2">
                    <Label className="text-xs text-muted-foreground">
                      Address {i + 1} of {template}
                    </Label>
                    <Textarea
                      placeholder="Paste Instagram / WhatsApp shipping address here."
                      value={pasteTexts[i] ?? ""}
                      onChange={(e) => {
                        setPasteTexts((prev) => {
                          const next = [...prev];
                          next[i] = e.target.value;
                          return next;
                        });
                      }}
                      rows={5}
                      className="glass-input resize-y min-h-[120px] text-sm font-mono rounded-lg"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePasteParse(i)}
                        className="rounded-lg border-border bg-muted/30 hover:bg-muted/50"
                      >
                        <ClipboardPaste className="w-4 h-4 mr-2" />
                        Parse & auto-fill Label {i + 1}
                      </Button>
                      {addressWarnings.some((w) => w.index === i + 1) && (
                        <span className="text-amber-500 text-xs flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {addressWarnings.find((w) => w.index === i + 1)?.message}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="manual" className="pt-4 space-y-4">
                {toList.map((to, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-border bg-muted/20 p-5 space-y-4"
                    >
                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Label {index + 1}
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Recipient name</Label>
                        <Input
                          value={to.recipientName}
                          onChange={(e) => handleToChange(index, "recipientName", e.target.value)}
                          placeholder="Customer name"
                          className="glass-input rounded-lg"
                        />
                        {fieldErrors.get(`to.recipientName-${index}`) && (
                          <p className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {fieldErrors.get(`to.recipientName-${index}`)}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Phone</Label>
                        <Input
                          value={to.phone}
                          onChange={(e) => handleToChange(index, "phone", e.target.value)}
                          placeholder="10-digit mobile"
                          className="glass-input rounded-lg"
                        />
                        {fieldErrors.get(`to.phone-${index}`) && (
                          <p className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {fieldErrors.get(`to.phone-${index}`)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Address line</Label>
                      <Input
                        value={to.addressLine}
                        onChange={(e) => handleToChange(index, "addressLine", e.target.value)}
                        placeholder="House / street / landmark"
                        className="glass-input rounded-lg"
                      />
                      {fieldErrors.get(`to.addressLine-${index}`) && (
                        <p className="text-xs text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {fieldErrors.get(`to.addressLine-${index}`)}
                        </p>
                      )}
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">City</Label>
                        <Input
                          value={to.city}
                          onChange={(e) => handleToChange(index, "city", e.target.value)}
                          placeholder="City"
                          className="glass-input rounded-lg"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">State</Label>
                        <Input
                          value={to.state}
                          onChange={(e) => handleToChange(index, "state", e.target.value)}
                          placeholder="State"
                          className="glass-input rounded-lg"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Pincode</Label>
                        <Input
                          value={to.pincode}
                          onChange={(e) => handleToChange(index, "pincode", e.target.value)}
                          placeholder="6-digit"
                          className="glass-input rounded-lg"
                        />
                        {fieldErrors.get(`to.pincode-${index}`) && (
                          <p className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {fieldErrors.get(`to.pincode-${index}`)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-[1fr_minmax(380px,1fr)]">
        {/* Live Label Preview */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="rounded-xl border-card-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-display">Live Label Preview</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">A4 · no borders · print-aligned</p>
            </CardHeader>
            <CardContent>
              <LabelPreview fromAddress={from} toAddresses={toList} layoutType={template} />
            </CardContent>
          </Card>
        </motion.div>

        {/* Sender Profile + Download */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          <Card className="rounded-xl border-card-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-display">Sender profile (FROM)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loadingProfile && (
                <p className="text-sm text-muted-foreground">Loading sender profile…</p>
              )}
              {profileError && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  <p className="font-medium">Profile incomplete</p>
                  <p className="mt-1 text-amber-200/90">
                    {profileError}{" "}
                    <Link to="/user-dashboard/profile" className="underline font-medium">
                      Open Profile
                    </Link>{" "}
                    to configure your default sender address.
                  </p>
                </div>
              )}
              {from && !profileError && (
                <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-1 text-sm">
                  <p className="font-semibold text-foreground">{from.companyName}</p>
                  <p className="text-muted-foreground">{from.phone}</p>
                  <p className="text-muted-foreground">{from.addressLine}</p>
                  <p className="text-muted-foreground">
                    {from.city}, {from.state} — {from.pincode}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-card-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-display">Export</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Print-ready A4 with 15mm margins</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  size="lg"
                  className="btn-violet-gradient rounded-xl gap-2 flex-1"
                  disabled={isBusy || hasBlockingError}
                  onClick={() => handleGenerate("pdf")}
                >
                  <FileText className="w-5 h-5" />
                  {exportingPdf ? "Generating…" : "Download PDF"}
                </Button>
                <Button
                  size="lg"
                  className="btn-violet-gradient rounded-xl gap-2 flex-1"
                  disabled={isBusy || hasBlockingError}
                  onClick={() => handleGenerate("docx")}
                >
                  <FileType2 className="w-5 h-5" />
                  {exportingDocx ? "Generating…" : "Download Word"}
                </Button>
              </div>
              {addressWarnings.length > 0 && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  <p className="font-medium text-amber-600 dark:text-amber-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {addressWarnings.map((w) => `Label ${w.index}: ${w.message}`).join(" · ")}
                  </p>
                </div>
              )}
              {errors.some((e) => e.field === "layout") && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.find((e) => e.field === "layout")?.message}
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
