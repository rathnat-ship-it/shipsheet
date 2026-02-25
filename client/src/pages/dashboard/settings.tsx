import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-auth";
import { useUpdateProfile } from "@/hooks/use-user";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Building2, MapPin, Save, User as UserIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

const profileSchema = z.object({
  companyName: z.string().min(2, "Company name required").optional().or(z.literal('')),
  senderPhone: z.string().min(10, "Valid phone required").optional().or(z.literal('')),
  senderAddressLine1: z.string().min(5, "Address required").optional().or(z.literal('')),
  senderAddressLine2: z.string().optional().or(z.literal('')),
  senderCity: z.string().min(2, "City required").optional().or(z.literal('')),
  senderState: z.string().min(2, "State required").optional().or(z.literal('')),
  senderPincode: z.string().min(4, "Valid pincode required").optional().or(z.literal('')),
  senderCountry: z.string().optional().or(z.literal('')),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function SettingsPage() {
  const { data: user } = useUser();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      companyName: user?.companyName || "",
      senderPhone: user?.senderPhone || "",
      senderAddressLine1: user?.senderAddressLine1 || "",
      senderAddressLine2: user?.senderAddressLine2 || "",
      senderCity: user?.senderCity || "",
      senderState: user?.senderState || "",
      senderPincode: user?.senderPincode || "",
      senderCountry: user?.senderCountry || "India",
    }
  });

  useEffect(() => {
    if (user) {
      reset({
        companyName: user.companyName || "",
        senderPhone: user.senderPhone || "",
        senderAddressLine1: user.senderAddressLine1 || "",
        senderAddressLine2: user.senderAddressLine2 || "",
        senderCity: user.senderCity || "",
        senderState: user.senderState || "",
        senderPincode: user.senderPincode || "",
        senderCountry: user.senderCountry || "India",
      });
    }
  }, [user, reset]);

  const onSubmit = (data: ProfileFormValues) => {
    // Clean empty strings to undefined to match API optional types if needed
    const cleanedData = Object.fromEntries(
      Object.entries(data).filter(([_, v]) => v !== "")
    );
    
    updateProfile.mutate(cleanedData, {
      onSuccess: () => {
        toast({
          title: "Profile Updated",
          description: "Your default sender details have been saved.",
        });
      },
      onError: (err) => {
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive"
        });
      }
    });
  };

  const isProfileIncomplete = !user?.companyName || !user?.senderAddressLine1 || !user?.senderPhone;

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-white mb-2">Settings</h1>
          <p className="text-muted-foreground">Manage your account and default shipping details.</p>
        </div>

        {isProfileIncomplete && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mb-6 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-200 flex items-start gap-3">
            <Building2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Incomplete Sender Profile</p>
              <p className="text-sm opacity-80 mt-1">Please fill out your company and address details. These will be used as the default sender address for all exports and manifests.</p>
            </div>
          </motion.div>
        )}

        <div className="grid gap-6">
          {/* Account Info - Read Only */}
          <GlassCard className="p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
              <UserIcon className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-display font-semibold text-white">Account Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">Name</label>
                <div className="px-4 py-3 rounded-xl bg-white/5 border border-white/5 text-white/80">{user?.name}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">Email</label>
                <div className="px-4 py-3 rounded-xl bg-white/5 border border-white/5 text-white/80">{user?.email}</div>
              </div>
            </div>
          </GlassCard>

          {/* Sender Details Form */}
          <GlassCard className="p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
              <MapPin className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-display font-semibold text-white">Default Sender Address</h2>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-muted-foreground">Company Name</label>
                  <input {...register("companyName")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="Acme Corp" />
                  {errors.companyName && <p className="text-red-400 text-sm mt-1">{errors.companyName.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-muted-foreground">Phone Number</label>
                  <input {...register("senderPhone")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="+1 234 567 8900" />
                  {errors.senderPhone && <p className="text-red-400 text-sm mt-1">{errors.senderPhone.message}</p>}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-muted-foreground">Address Line 1</label>
                <input {...register("senderAddressLine1")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="123 Warehouse St" />
                {errors.senderAddressLine1 && <p className="text-red-400 text-sm mt-1">{errors.senderAddressLine1.message}</p>}
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-muted-foreground">Address Line 2 (Optional)</label>
                <input {...register("senderAddressLine2")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="Suite 4B" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-muted-foreground">City</label>
                  <input {...register("senderCity")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="Mumbai" />
                  {errors.senderCity && <p className="text-red-400 text-sm mt-1">{errors.senderCity.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-muted-foreground">State</label>
                  <input {...register("senderState")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="MH" />
                  {errors.senderState && <p className="text-red-400 text-sm mt-1">{errors.senderState.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-muted-foreground">Pincode / ZIP</label>
                  <input {...register("senderPincode")} className="w-full px-4 py-3 rounded-xl glass-input" placeholder="400001" />
                  {errors.senderPincode && <p className="text-red-400 text-sm mt-1">{errors.senderPincode.message}</p>}
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button 
                  type="submit" 
                  disabled={!isDirty || updateProfile.isPending}
                  className="px-8 py-6 rounded-xl bg-gradient-to-r from-primary to-fuchsia-600 hover:opacity-90 text-white font-semibold shadow-[0_0_20px_rgba(124,58,237,0.3)] transition-all"
                >
                  {updateProfile.isPending ? "Saving..." : (
                    <>
                      <Save className="w-5 h-5 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </GlassCard>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
