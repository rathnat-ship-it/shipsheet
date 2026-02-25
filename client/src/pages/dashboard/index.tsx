import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { GlassCard } from "@/components/ui/glass-card";
import { useBatches } from "@/hooks/use-batches";
import { motion } from "framer-motion";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Package, AlertTriangle, Copy, CheckCircle2, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export default function DashboardOverview() {
  const { data: batches, isLoading } = useBatches();

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Aggregate metrics
  const totalShipments = batches?.reduce((acc, b) => acc + (b.totalRecords || 0), 0) || 0;
  const totalErrors = batches?.reduce((acc, b) => acc + (b.errorCount || 0), 0) || 0;
  const totalDuplicates = batches?.reduce((acc, b) => acc + (b.duplicateCount || 0), 0) || 0;
  const errorRate = totalShipments > 0 ? ((totalErrors / totalShipments) * 100).toFixed(1) : 0;

  // Mock chart data based on batches (in a real app, group by date)
  const lineData = [
    { name: 'Mon', shipments: 400 },
    { name: 'Tue', shipments: 300 },
    { name: 'Wed', shipments: 550 },
    { name: 'Thu', shipments: parseInt(totalShipments.toString()) || 200 },
    { name: 'Fri', shipments: 700 },
  ];

  // Group by courier type
  const courierCounts = batches?.reduce((acc: any, b) => {
    acc[b.courierType] = (acc[b.courierType] || 0) + 1;
    return acc;
  }, {}) || {};
  
  const pieData = Object.entries(courierCounts).map(([name, value]) => ({ name, value }));
  if (pieData.length === 0) pieData.push({ name: 'No Data', value: 1 });

  const COLORS = ['#7C3AED', '#d946ef', '#2563eb', '#06b6d4'];

  const statCards = [
    { title: "Total Shipments", value: totalShipments.toLocaleString(), icon: Package, color: "text-blue-400", bg: "bg-blue-400/10" },
    { title: "Error Rate", value: `${errorRate}%`, icon: AlertTriangle, color: "text-red-400", bg: "bg-red-400/10" },
    { title: "Duplicates Caught", value: totalDuplicates.toLocaleString(), icon: Copy, color: "text-yellow-400", bg: "bg-yellow-400/10" },
    { title: "Batches Processed", value: batches?.length || 0, icon: CheckCircle2, color: "text-green-400", bg: "bg-green-400/10" },
  ];

  return (
    <DashboardLayout>
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-white mb-2">Overview</h1>
            <p className="text-muted-foreground">Monitor your shipping data quality and volume.</p>
          </div>
          <Link href="/dashboard/batches/new" className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white text-black font-semibold hover:bg-white/90 transition-all hover:scale-105 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
            New Batch <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <GlassCard hoverEffect className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color} border border-white/5`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-medium">{stat.title}</p>
                  <p className="text-2xl font-display font-bold text-white">{stat.value}</p>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GlassCard className="lg:col-span-2 p-0 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-white/5">
              <h3 className="font-display font-bold text-lg text-white">Shipment Volume</h3>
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
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)'}} axisLine={false} tickLine={false} />
                  <YAxis stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)'}} axisLine={false} tickLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(20,20,25,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', backdropFilter: 'blur(10px)' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="shipments" stroke="#7C3AED" strokeWidth={3} fillOpacity={1} fill="url(#colorShipments)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col p-0">
             <div className="p-6 border-b border-white/5">
              <h3 className="font-display font-bold text-lg text-white">Courier Distribution</h3>
            </div>
            <div className="p-6 flex-1 min-h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(20,20,25,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ color: 'rgba(255,255,255,0.7)' }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>

        {/* Recent Batches List */}
        <div className="mt-8">
          <h3 className="font-display font-bold text-xl text-white mb-4">Recent Batches</h3>
          <div className="grid gap-4">
            {batches?.slice(0, 5).map((batch) => (
              <Link key={batch.id} href={`/dashboard/batches/${batch.id}`}>
                <GlassCard hoverEffect className="p-4 flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                      <FileSpreadsheet className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-white group-hover:text-primary transition-colors">
                        {batch.courierType.toUpperCase()} Batch
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(batch.createdAt!).toLocaleDateString()} • {batch.totalRecords} records
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="hidden sm:block text-right">
                      <p className="text-sm text-green-400">{batch.validRecords} Valid</p>
                      <p className="text-sm text-red-400">{batch.errorCount} Errors</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-white transition-colors" />
                  </div>
                </GlassCard>
              </Link>
            ))}
            {batches?.length === 0 && (
               <GlassCard className="p-12 text-center text-muted-foreground border-dashed">
                 No batches processed yet. Upload your first CSV to get started.
               </GlassCard>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
