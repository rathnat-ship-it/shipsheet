import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { useBatches } from "@/hooks/use-batches";
import { motion } from "framer-motion";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Package, AlertTriangle, Copy, CheckCircle2, ArrowRight, Zap, FileSpreadsheet } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useUser } from "@/hooks/use-auth";
import { useEffect } from "react";

export default function DashboardOverview() {
  const { data: user, isLoading: userLoading } = useUser();
  const { data: batches, isLoading: batchesLoading } = useBatches();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!userLoading && !user) {
      setLocation("/landing");
    }
  }, [user, userLoading, setLocation]);

  if (userLoading || batchesLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) return null;

  // Aggregate metrics with defensive checks
  const safeBatches = batches || [];
  const totalShipments = safeBatches.reduce((acc, b) => acc + (b.totalRecords || 0), 0);
  const totalErrors = safeBatches.reduce((acc, b) => acc + (b.errorCount || 0), 0);
  const totalDuplicates = safeBatches.reduce((acc, b) => acc + (b.duplicateCount || 0), 0);
  const errorRate = totalShipments > 0 ? ((totalErrors / totalShipments) * 100).toFixed(1) : "0.0";

  // Real chart data based on batches
  const lineData = batches?.slice(-5).map(b => ({
    name: b.createdAt ? new Date(b.createdAt).toLocaleDateString(undefined, { weekday: 'short' }) : "—",
    shipments: b.totalRecords || 0
  })) || [
    { name: 'Mon', shipments: 0 },
    { name: 'Tue', shipments: 0 },
    { name: 'Wed', shipments: 0 },
    { name: 'Thu', shipments: 0 },
    { name: 'Fri', shipments: 0 },
  ];

  // Group by courier type for Pie Chart
  const courierCounts = batches?.reduce((acc: any, b) => {
    const key = b.courierType ?? "Unknown";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {}) || {};
  
  const pieData = Object.entries(courierCounts).map(([name, value]) => ({ name, value }));
  if (pieData.length === 0) pieData.push({ name: 'No Data', value: 1 });

  const COLORS = ['#7C3AED', '#d946ef', '#2563eb', '#06b6d4'];

  // Dynamic Insight Statements (Phase 4)
  const insights = [];
  if (totalShipments > 0) {
    const avgError = totalErrors / (batches?.length || 1);
    insights.push(`Average errors per batch: ${avgError.toFixed(1)}`);
    if (parseFloat(errorRate.toString()) > 20) {
      insights.push("High risk detected in recent batches.");
    } else {
      insights.push("Shipping data quality is stable.");
    }
  } else {
    insights.push("No data processed yet. Start by uploading a batch.");
  }


  const statCards = [
    { title: "Total Shipments", value: totalShipments.toLocaleString(), icon: Package, color: "text-[#7C3AED]", bg: "bg-[#7C3AED]/10" },
    { title: "Error Rate", value: `${errorRate}%`, icon: AlertTriangle, color: "text-red-500", bg: "bg-red-100" },
    { title: "Duplicates Caught", value: totalDuplicates.toLocaleString(), icon: Copy, color: "text-amber-500", bg: "bg-amber-100" },
    { title: "Batches Processed", value: batches?.length || 0, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-100" },
  ];

  return (
    <DashboardLayout>
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-[#1E1B4B] mb-2">Overview</h1>
            <p className="text-[#4C1D95]/70">Monitor your shipping data quality and volume with AI insights.</p>
          </div>
          <Link href="/dashboard/batches/new" className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#7C3AED] text-white font-semibold hover:bg-[#6D28D9] transition-all hover:scale-105 shadow-[0_0_20px_rgba(124,58,237,0.3)]">
            New Batch <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, i) => (
            <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <GlassCard hoverEffect className="flex items-center gap-4 border-none shadow-sm">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-[#4C1D95]/60 font-medium">{stat.title}</p>
                  <p className="text-2xl font-display font-bold text-[#1E1B4B]">{stat.value}</p>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GlassCard className="lg:col-span-2 p-0 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#1E1B4B]">Shipment Volume Trend</h3>
              <div className="text-xs font-medium text-[#7C3AED] bg-[#7C3AED]/10 px-2 py-1 rounded">Real-time</div>
            </div>
            <div className="p-6 flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={lineData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorShipments" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.5}/>
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(124,58,237,0.1)" vertical={false} />
                  <XAxis dataKey="name" stroke="#4C1D95" tick={{fill: '#4C1D95'}} axisLine={false} tickLine={false} />
                  <YAxis stroke="#4C1D95" tick={{fill: '#4C1D95'}} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(255,255,255,0.9)', border: '1px solid rgba(124,58,237,0.1)', borderRadius: '12px', backdropFilter: 'blur(10px)' }}
                    itemStyle={{ color: '#1E1B4B' }}
                  />
                  <Area type="monotone" dataKey="shipments" stroke="#7C3AED" strokeWidth={3} fillOpacity={1} fill="url(#colorShipments)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <div className="flex flex-col gap-6">
            <GlassCard className="flex flex-col p-0">
               <div className="p-6 border-b border-white/5">
                <h3 className="font-display font-bold text-lg text-[#1E1B4B]">Courier Distribution</h3>
              </div>
              <div className="p-6 flex-1 min-h-[200px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'rgba(255,255,255,0.9)', border: '1px solid rgba(124,58,237,0.1)', borderRadius: '12px' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ color: '#4C1D95' }}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="bg-gradient-to-br from-[#7C3AED] to-[#C4B5FD] text-white">
              <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5" /> AI Insights
              </h3>
              <div className="space-y-3">
                {insights.map((insight, i) => (
                  <div key={`${insight}-${i}`} className="flex items-start gap-2 text-sm bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                    <p>{insight}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>


        {/* Recent Batches List */}
        <div className="mt-8">
          <h3 className="font-display font-bold text-xl text-[#1E1B4B] mb-4">Recent Batches</h3>
          <div className="grid gap-4">
            {batches?.slice(0, 5).map((batch) => (
              <Link key={batch.id} href={`/dashboard/batches/${batch.id}`}>
                <GlassCard hoverEffect className="p-4 flex items-center justify-between group border-none shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#7C3AED]/5 flex items-center justify-center border border-[#7C3AED]/10">
                      <Package className="w-5 h-5 text-[#7C3AED]" />
                    </div>
                    <div>
                      <p className="font-medium text-[#1E1B4B] group-hover:text-[#7C3AED] transition-colors">
                        {(batch.courierType ?? "unknown").toUpperCase()} Batch
                      </p>
                      <p className="text-sm text-[#4C1D95]/60">
                        {(batch.createdAt ? new Date(batch.createdAt).toLocaleDateString() : "—")} • {batch.totalRecords} records
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="hidden sm:block text-right">
                      <p className="text-sm text-emerald-600">{batch.validRecords} Valid</p>
                      <p className="text-sm text-rose-600">{batch.errorCount} Errors</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#4C1D95]/40 group-hover:text-[#7C3AED] transition-colors" />
                  </div>
                </GlassCard>
              </Link>
            ))}
            {batches?.length === 0 && (
               <GlassCard className="p-12 text-center text-[#4C1D95]/50 border-dashed">
                 No batches processed yet. Upload your first CSV to get started.
               </GlassCard>
            )}
          </div>
        </div>

      </motion.div>
    </DashboardLayout>
  );
}
