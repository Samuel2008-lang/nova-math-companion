import { useState } from "react";
import { cn } from "@/lib/utils";
import { Share2, Download, Copy, FileText, Image as ImageIcon, Check, FileDown } from "lucide-react";
import { toast } from "sonner";
import { HistoryItem } from "./HistoryPanel";

interface ExportShareProps {
  history: HistoryItem[];
  currentExpression?: string;
  currentResult?: string;
  graphRef?: React.RefObject<HTMLDivElement>;
  mode?: string;
  className?: string;
}

export function ExportShare({ 
  history, 
  currentExpression, 
  currentResult, 
  mode = "basic",
  className 
}: ExportShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const formatCalculation = () => {
    if (currentExpression && currentResult) {
      return `${currentExpression} = ${currentResult}`;
    }
    if (history.length > 0) {
      return `${history[0].expression} = ${history[0].result}`;
    }
    return "";
  };

  const formatHistoryText = () => {
    return history.slice(0, 20).map(h => `${h.expression} = ${h.result}`).join("\n");
  };

  const copyToClipboard = async (text: string) => {
    if (!text) {
      toast.error("No calculation to copy");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for environments where clipboard API fails
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareCalculation = async () => {
    const text = formatCalculation();
    if (!text) {
      toast.error("No calculation to share. Perform a calculation first!");
      return;
    }

    const shareData = {
      title: "NovaCalc Calculation",
      text: `NovaCalc Result:\n${text}`,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success("Shared successfully!");
      } catch {
        await copyToClipboard(text);
      }
    } else {
      await copyToClipboard(text);
    }
  };

  const exportAsText = () => {
    const calc = formatCalculation();
    const historyText = formatHistoryText();
    
    const content = `NovaCalc Calculation Export\n============================\nExported: ${new Date().toLocaleString()}\nMode: ${mode}\n\n${calc ? `Current Calculation:\n${calc}\n\n` : ""}${historyText ? `Recent History:\n${historyText}` : "No history yet"}\n`;
    
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `novacalc-export-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Exported as text file!");
    setIsOpen(false);
  };

  const exportAsCSV = () => {
    const headers = "Expression,Result,Date\n";
    const currentRow = currentExpression && currentResult 
      ? `"${currentExpression}","${currentResult}","${new Date().toLocaleString()}"\n`
      : "";
    const rows = history.map(h => 
      `"${h.expression}","${h.result}","${new Date(h.timestamp).toLocaleString()}"`
    ).join("\n");
    
    const blob = new Blob([headers + currentRow + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `novacalc-history-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Exported as CSV!");
    setIsOpen(false);
  };

  const exportAsImage = () => {
    const canvas = document.createElement("canvas");
    const w = 600, h = 400;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) { toast.error("Failed to create image"); return; }

    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#1a1d2e");
    gradient.addColorStop(1, "#0a0c14");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#888";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NovaCalc", w / 2, 50);

    ctx.fillStyle = "#666";
    ctx.font = "14px sans-serif";
    ctx.fillText(`${mode.charAt(0).toUpperCase() + mode.slice(1)} Mode`, w / 2, 75);

    const expr = currentExpression || (history.length > 0 ? history[0].expression : "No expression");
    ctx.fillStyle = "#f97316";
    ctx.font = "28px monospace";
    ctx.fillText(expr.length > 30 ? expr.slice(0, 30) + "..." : expr, w / 2, 160);

    const res = `= ${currentResult || (history.length > 0 ? history[0].result : "0")}`;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px monospace";
    ctx.fillText(res.length > 15 ? res.slice(0, 15) + "..." : res, w / 2, 240);

    ctx.fillStyle = "#555";
    ctx.font = "12px sans-serif";
    ctx.fillText(new Date().toLocaleString(), w / 2, 340);
    ctx.fillStyle = "#444";
    ctx.font = "11px sans-serif";
    ctx.fillText("Powered by NovaCalc", w / 2, 370);

    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `novacalc-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success("Exported as image!");
      }
    }, "image/png");
    setIsOpen(false);
  };

  const exportAsPDF = () => {
    const calc = formatCalculation();
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`<!DOCTYPE html><html><head><title>NovaCalc Export</title><style>body{font-family:sans-serif;padding:40px;max-width:800px;margin:0 auto}h1{color:#f97316}.calc{font-family:monospace;font-size:24px;padding:20px;background:#f5f5f5;border-radius:8px;margin:20px 0}.result{font-size:36px;font-weight:bold}.history-item{padding:10px;border-bottom:1px solid #eee;font-family:monospace}.footer{margin-top:40px;color:#888;font-size:12px;text-align:center}</style></head><body><h1>NovaCalc</h1><p>Exported: ${new Date().toLocaleString()}</p>${calc ? `<div class="calc"><div>${currentExpression || ''}</div><div class="result">= ${currentResult || ''}</div></div>` : ""}${history.length > 0 ? `<h3>History</h3>${history.slice(0, 20).map(h => `<div class="history-item">${h.expression} = ${h.result}</div>`).join("")}` : ""}<div class="footer">Generated by NovaCalc</div></body></html>`);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
    }
    toast.success("PDF ready!");
    setIsOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
        title="Export & Share"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-64 glass-panel p-3 space-y-2 z-50 animate-fade-in">
            <p className="text-xs font-medium text-muted-foreground mb-2">Share & Export</p>
            
            <button onClick={() => { shareCalculation(); setIsOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <Share2 className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Share</p><p className="text-xs text-muted-foreground">Share current calculation</p></div>
            </button>
            
            <button onClick={() => { copyToClipboard(formatCalculation()); setIsOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-primary" />}
              <div><p className="text-sm font-medium">Copy</p><p className="text-xs text-muted-foreground">Copy to clipboard</p></div>
            </button>
            
            <div className="border-t border-border/30 my-2" />
            
            <button onClick={exportAsText} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <FileText className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export TXT</p><p className="text-xs text-muted-foreground">Download as text</p></div>
            </button>
            
            <button onClick={exportAsCSV} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <Download className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export CSV</p><p className="text-xs text-muted-foreground">Download history</p></div>
            </button>
            
            <button onClick={exportAsImage} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <ImageIcon className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export Image</p><p className="text-xs text-muted-foreground">Download as PNG</p></div>
            </button>

            <button onClick={exportAsPDF} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <FileDown className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export PDF</p><p className="text-xs text-muted-foreground">Print or save</p></div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
