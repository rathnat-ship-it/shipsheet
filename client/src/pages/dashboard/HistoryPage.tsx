/**
 * History module – export audit.
 * Re-download, re-print, audit tracking.
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getExportHistory } from "@/modules/history";
import type { ExportHistoryEntry } from "@/modules/history";
import { History, FileText, FileSpreadsheet, Eye, Download } from "lucide-react";

function formatExportType(type: string) {
  return type === "pdf" ? "PDF" : type === "docx" ? "Word" : type === "excel" ? "Excel" : type;
}

export function HistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<ExportHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!user?.id) return;
      setLoading(true);
      try {
        const list = await getExportHistory(user.id);
        if (!cancelled) setEntries(list);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  function handleView() {
    // View typically opens a detail modal; for now we navigate to quick-delivery
    navigate("/user-dashboard/quick-delivery");
  }

  function handleRedownload() {
    // Re-download would need server-side file storage; for now navigate to quick-delivery
    navigate("/user-dashboard/quick-delivery");
  }

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        Loading history…
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="rounded-xl border-card-border bg-card shadow-sm overflow-hidden">
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2 text-foreground">
            <History className="w-5 h-5 text-primary" />
            Export history
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-0.5">
            Audit trail. View details or re-export from Quick Delivery.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {entries.length === 0 ? (
            <div className="text-sm text-muted-foreground py-12 text-center">
              No export history yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.08]">
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Batch Name
                    </th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Template
                    </th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Export Type
                    </th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Labels
                    </th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Date
                    </th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Status
                    </th>
                    <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e, i) => (
                    <motion.tr
                      key={e.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-b border-white/[0.06] hover:bg-violet-500/5 transition-colors group"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-foreground">
                        {e.batchName || "Export"}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {e.templateUsed}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {formatExportType(e.exportType)}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {e.labelsCount}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {e.createdAt ? new Date(e.createdAt).toLocaleString() : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            e.status === "completed"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {e.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
                            onClick={handleView}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
                            onClick={handleRedownload}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            Re-download
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
