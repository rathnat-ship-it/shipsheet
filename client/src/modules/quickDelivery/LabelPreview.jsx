import React, { useMemo } from "react";
import { useTheme } from "@/context/ThemeContext";

function safeText(v) {
  return (v ?? "").toString().trim() || "—";
}

function LabelBlock({ fromAddress, toAddress }) {
  return (
    <div className="h-full w-full flex flex-col p-4">
      {/* FROM: top-left */}
      <div className="min-w-0 text-left w-[45%]">
        <div className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground">FROM:</div>
        <div className="mt-1 space-y-0.5 text-[12px] text-foreground">
          <div className="font-semibold">{safeText(fromAddress?.companyName)}</div>
          <div>{safeText(fromAddress?.phone)}</div>
          <div className="max-w-[20ch]">{safeText(fromAddress?.addressLine)}</div>
          <div>{safeText(fromAddress?.city)}</div>
          <div>{safeText(fromAddress?.state)} – {safeText(fromAddress?.pincode)}</div>
        </div>
      </div>

      {/* Vertical spacing (blank space) */}
      <div className="flex-1 min-h-[24px]" />

      {/* TO: lower, right-aligned - close to right border, NOT centered */}
      <div className="w-[45%] ml-auto text-right">
        <div className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground">TO:</div>
        <div className="mt-1 space-y-0.5 text-[12px] text-foreground">
          <div className="text-[15px] font-bold">{safeText(toAddress?.recipientName)}</div>
          <div>{safeText(toAddress?.phone)}</div>
          <div className="max-w-full">{safeText(toAddress?.addressLine)}</div>
          <div>{safeText(toAddress?.city)}</div>
          <div>{safeText(toAddress?.state)} – {safeText(toAddress?.pincode)}</div>
        </div>
      </div>
    </div>
  );
}

export function LabelPreview({ fromAddress, toAddresses, layoutType }) {
  const { theme } = useTheme();
  const count = layoutType || 1;

  const rows = useMemo(() => {
    const list = Array.isArray(toAddresses) ? toAddresses : [];
    const out = [];
    for (let i = 0; i < count; i++) out.push(list[i] || {});
    return out;
  }, [toAddresses, count]);

  const previewBgClass =
    theme === "light"
      ? "bg-[#f5f3ff] border-violet-200/50"
      : "bg-gradient-to-br from-[#1e1e2e] via-[#252530] to-[#1a1a24] border-white/10";

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border glass-card p-4 shadow-lg">
        <div className="mx-auto w-full max-w-[560px]">
          <div className={`aspect-[210/297] w-full rounded-xl p-4 border ${previewBgClass}`}>
            <div
              className="h-full w-full grid"
              style={{
                gridTemplateRows: `repeat(${count}, 1fr)`,
                gap: count === 1 ? 0 : 16,
              }}
            >
              {rows.map((to, idx) => (
                <LabelBlock key={idx} fromAddress={fromAddress} toAddress={to} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

