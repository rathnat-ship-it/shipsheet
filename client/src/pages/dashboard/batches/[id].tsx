import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { useBatch } from "@/hooks/use-batches";
import { useCreateExport } from "@/hooks/use-exports";
import { useRoute } from "wouter";
import { motion } from "framer-motion";
import { 
  FileDown, 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle,
  Download
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function BatchDetailPage() {
  const [, params] = useRoute("/dashboard/batches/:id");
  const id = params?.id || "";
  const { data, isLoading } = useBatch(id);
  const createExport = useCreateExport();
  const { toast } = useToast();

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold text-white mb-2">Batch not found</h2>
          <Link href="/dashboard" className="text-primary hover:underline">Return to dashboard</Link>
        </div>
      </DashboardLayout>
    );
  }

  const { batch, addresses } = data;

  const handleExport = (fileType: "excel" | "pdf") => {
    createExport.mutate({ batchId: batch.id, fileType }, {
      onSuccess: (res) => {
        toast({
          title: "Export Ready",
          description: `Your ${fileType.toUpperCase()} file has been generated successfully.`,
        });
        // In a real app, we'd trigger the download via window.open(res.url)
      },
      onError: (err) => {
        toast({
          title: "Export Failed",
          description: err.message,
          variant: "destructive"
        });
      }
    });
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'valid': return 'bg-emerald-100 border-emerald-200 text-emerald-700';
      case 'warning': return 'bg-amber-100 border-amber-200 text-amber-700';
      case 'high_risk': return 'bg-rose-100 border-rose-200 text-rose-700';
      default: return 'bg-slate-100 border-slate-200 text-slate-700';
    }
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case 'valid': return <CheckCircle2 className="w-4 h-4" />;
      case 'warning': return <AlertTriangle className="w-4 h-4" />;
      case 'high_risk': return <XCircle className="w-4 h-4" />;
      default: return null;
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="flex items-center gap-4 text-muted-foreground mb-4">
          <Link href="/dashboard" className="hover:text-white flex items-center gap-1 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#1E1B4B] mb-2">
              Batch <span className="text-[#7C3AED] uppercase text-lg ml-2 px-3 py-1 rounded-full bg-[#7C3AED]/10 border border-[#7C3AED]/20 align-middle">{batch.courierType}</span>
            </h1>
            <p className="text-[#4C1D95]/60 text-sm">
              Processed on {batch.createdAt ? new Date(batch.createdAt).toLocaleString() : "—"} • ID: <span className="font-mono text-xs opacity-70">{batch.id}</span>
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              className="glass-panel hover:bg-white/10 text-white border-white/20"
              onClick={() => handleExport('pdf')}
              disabled={createExport.isPending}
            >
              <FileDown className="w-4 h-4 mr-2" /> Export PDF Manifest
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-500 text-white font-semibold shadow-[0_0_15px_rgba(22,163,74,0.3)] border-none"
              onClick={() => handleExport('excel')}
              disabled={createExport.isPending}
            >
              <Download className="w-4 h-4 mr-2" /> Download Excel
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <GlassCard className="p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Total Records</p>
            <p className="text-2xl font-bold text-white">{batch.totalRecords}</p>
          </GlassCard>
          <GlassCard className="p-4 text-center bg-green-500/5">
            <p className="text-sm text-green-400/70 mb-1">Valid</p>
            <p className="text-2xl font-bold text-green-400">{batch.validRecords}</p>
          </GlassCard>
          <GlassCard className="p-4 text-center bg-yellow-500/5">
            <p className="text-sm text-yellow-400/70 mb-1">Duplicates</p>
            <p className="text-2xl font-bold text-yellow-400">{batch.duplicateCount}</p>
          </GlassCard>
          <GlassCard className="p-4 text-center bg-red-500/5">
            <p className="text-sm text-red-400/70 mb-1">Errors / High Risk</p>
            <p className="text-2xl font-bold text-red-400">{batch.errorCount}</p>
          </GlassCard>
        </div>

        <GlassCard className="p-0 overflow-hidden">
          <div className="p-6 border-b border-white/5 bg-white/[0.02]">
            <h3 className="font-display font-bold text-lg text-white">Processed Addresses</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-white/5 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Recipient</th>
                  <th className="px-6 py-4 font-medium">Contact</th>
                  <th className="px-6 py-4 font-medium">Address</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium">Quality Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {addresses.map((addr) => (
                  <tr key={addr.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${getStatusColor(addr.validationStatus)}`}>
                          {getStatusIcon(addr.validationStatus)}
                          <span className="capitalize">{addr.validationStatus?.replace('_', ' ')}</span>
                        </div>
                        {addr.autocorrected === 'true' && (
                          <div className="text-[10px] text-amber-600 font-bold uppercase flex items-center gap-1">
                             Autocorrected
                          </div>
                        )}
                        {addr.duplicateType !== 'none' && (
                          <div className="text-[10px] text-amber-500 uppercase">
                            {addr.duplicateType} dup
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-[#1E1B4B]">{addr.name}</td>
                    <td className="px-6 py-4 text-[#4C1D95]/70">{addr.phone || '-'}</td>
                    <td className="px-6 py-4 max-w-[250px] truncate text-[#4C1D95]/70" title={addr.addressLine}>
                      {addr.addressLine}
                    </td>
                    <td className="px-6 py-4 text-[#4C1D95]/70">
                      {addr.city}, {addr.state} <span className="text-[#1E1B4B]/70 ml-1">{addr.pincode}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-[#7C3AED]/10 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${(addr.score ?? 0) >= 90 ? 'bg-emerald-500' : (addr.score ?? 0) >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                              style={{ width: `${Math.max(0, Math.min(100, addr.score ?? 0))}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-[#4C1D95]/70">{addr.score}</span>
                        </div>
                        <span className="text-[10px] font-bold text-[#7C3AED]">{addr.failureProbability ?? 0}% AI Risk</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {addresses.length === 0 && (
              <div className="p-12 text-center text-muted-foreground">
                No addresses found in this batch.
              </div>
            )}
          </div>
        </GlassCard>
      </motion.div>
    </DashboardLayout>
  );
}
