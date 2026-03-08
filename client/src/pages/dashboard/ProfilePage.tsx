/**
 * Profile settings module – FROM address only.
 * Company Name, Phone, Address, City, State, Pincode.
 * Uses Supabase profiles. No layout, export, or validation knowledge.
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Save, Loader2, MapPin } from "lucide-react";
import { getUserProfile, upsertUserProfile } from "@/modules/profile";
import type { UserProfile } from "@/modules/profile";

function formatFromAddress(p: Partial<UserProfile>): string {
  const parts = [
    p.companyName,
    p.phone,
    p.address,
    [p.city, p.state].filter(Boolean).join(", "),
    p.pincode,
  ].filter(Boolean);
  return parts.join("\n") || "—";
}

export function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Partial<UserProfile>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const p = await getUserProfile(user.id);
        if (!cancelled && p) {
          setProfile(p);
        } else if (!cancelled) {
          setProfile({});
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function handleSave() {
    if (!user?.id) return;
    setSaving(true);
    try {
      const updated = await upsertUserProfile(user.id, profile);
      if (updated) setProfile(updated);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" />
        Loading profile…
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="rounded-xl border-white/[0.08] bg-white/[0.04] backdrop-blur-md">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2 text-foreground">
              <Building2 className="w-5 h-5 text-primary" />
              Sender Profile (FROM address)
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-0.5">
              Default sender for Quick Delivery and label exports. Stored once per user.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-sm text-foreground">Company Name</Label>
                <Input
                  value={profile.companyName ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, companyName: e.target.value }))}
                  placeholder="Your company name"
                  className="glass-input rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-foreground">Phone</Label>
                <Input
                  value={profile.phone ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="10-digit mobile"
                  className="glass-input rounded-lg"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-foreground">Address</Label>
              <Input
                value={profile.address ?? ""}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                placeholder="Street, landmark"
                className="glass-input rounded-lg"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label className="text-sm text-foreground">City</Label>
                <Input
                  value={profile.city ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  placeholder="City"
                  className="glass-input rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-foreground">State</Label>
                <Input
                  value={profile.state ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, state: e.target.value }))}
                  placeholder="State"
                  className="glass-input rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-foreground">Pincode</Label>
                <Input
                  value={profile.pincode ?? ""}
                  onChange={(e) => setProfile((p) => ({ ...p, pincode: e.target.value }))}
                  placeholder="6-digit pincode"
                  className="glass-input rounded-lg"
                />
              </div>
            </div>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="btn-violet-gradient rounded-xl gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save profile
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
      >
        <Card className="rounded-xl border-white/[0.08] bg-white/[0.04] backdrop-blur-md">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2 text-foreground text-base">
              <MapPin className="w-4 h-4 text-primary" />
              Default FROM address label
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Preview of how your sender address will appear on labels.
            </p>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5 font-mono text-sm whitespace-pre-wrap text-foreground/90">
              {formatFromAddress(profile)}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
