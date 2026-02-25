import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { useCreateBatch } from "@/hooks/use-batches";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Upload, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

const batchSchema = z.object({
  courierType: z.string().min(1, "Please select a courier"),
  csvData: z.string().min(10, "Please paste valid CSV data (min 10 chars)"),
});

type BatchFormValues = z.infer<typeof batchSchema>;

export default function NewBatchPage() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const createBatch = useCreateBatch();

  const { register, handleSubmit, watch, formState: { errors } } = useForm<BatchFormValues>({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      courierType: "",
      csvData: ""
    }
  });

  const selectedCourier = watch("courierType");

  const onSubmit = (data: BatchFormValues) => {
    createBatch.mutate(data, {
      onSuccess: (result) => {
        toast({
          title: "Batch Created",
          description: "Your data has been processed and validated.",
        });
        setLocation(`/dashboard/batches/${result.id}`);
      },
      onError: (err) => {
        toast({
          title: "Processing Failed",
          description: err.message,
          variant: "destructive"
        });
      }
    });
  };

  const couriers = [
    { id: "delhivery", name: "Delhivery" },
    { id: "bluedart", name: "BlueDart" },
    { id: "ecom", name: "Ecom Express" },
    { id: "amazon", name: "Amazon Shipping" }
  ];

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-white mb-2">Process New Batch</h1>
          <p className="text-muted-foreground">Paste your raw address data or CSV to validate and format.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <GlassCard className="p-8">
            <h2 className="text-xl font-display font-semibold text-white mb-6 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-sm">1</span>
              Select Courier Format
            </h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {couriers.map((courier) => (
                <label 
                  key={courier.id} 
                  className={`
                    relative cursor-pointer rounded-xl border p-4 flex flex-col items-center justify-center gap-3 transition-all duration-200
                    ${selectedCourier === courier.id 
                      ? "bg-primary/20 border-primary shadow-[0_0_20px_rgba(124,58,237,0.2)]" 
                      : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"}
                  `}
                >
                  <input type="radio" value={courier.id} {...register("courierType")} className="sr-only" />
                  {selectedCourier === courier.id ? (
                    <CheckCircle2 className="w-6 h-6 text-primary" />
                  ) : (
                    <PackageIcon className="w-6 h-6 text-muted-foreground" />
                  )}
                  <span className={`font-medium ${selectedCourier === courier.id ? "text-white" : "text-muted-foreground"}`}>
                    {courier.name}
                  </span>
                </label>
              ))}
            </div>
            {errors.courierType && <p className="text-red-400 text-sm mt-3 flex items-center gap-1"><AlertCircle className="w-4 h-4"/> {errors.courierType.message}</p>}
          </GlassCard>

          <GlassCard className="p-8">
            <h2 className="text-xl font-display font-semibold text-white mb-6 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-sm">2</span>
              Paste Data
            </h2>
            
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Paste your raw data below. We expect columns loosely matching: Name, Phone, Address, City, State, Pincode.</p>
              <div className="relative">
                <textarea 
                  {...register("csvData")} 
                  className="w-full h-64 p-6 rounded-xl glass-input font-mono text-sm leading-relaxed resize-none"
                  placeholder="John Doe, 9876543210, 123 Main St, Mumbai, MH, 400001&#10;Jane Smith, 9123456780, 45 Park Ave, Delhi, DL, 110001"
                />
                <div className="absolute top-4 right-4 text-muted-foreground/30 pointer-events-none">
                  <FileText className="w-16 h-16" />
                </div>
              </div>
              {errors.csvData && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="w-4 h-4"/> {errors.csvData.message}</p>}
            </div>
          </GlassCard>

          <div className="flex justify-end pt-4">
            <Button 
              type="submit" 
              disabled={createBatch.isPending}
              className="px-10 py-6 rounded-xl bg-white text-black hover:bg-white/90 font-bold text-lg shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-105 transition-all"
            >
              {createBatch.isPending ? "Validating & Processing..." : (
                <>
                  <Upload className="w-5 h-5 mr-2" />
                  Process Batch
                </>
              )}
            </Button>
          </div>
        </form>
      </motion.div>
    </DashboardLayout>
  );
}

// Helper icon since Lucide Package was used multiple times, let's make it distinct
function PackageIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 0 0-1-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  )
}
