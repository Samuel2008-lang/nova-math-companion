import { useState, useCallback } from "react";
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

  const getDisplayData = useCallback(() => {
    const expr = currentExpression || (history.length > 0 ? history[0].expression : "");
    const res = currentResult || (history.length > 0 ? history[0].result : "0");
    return { expression: expr, result: res };
  }, [currentExpression, currentResult, history]);

  const formatCalculation = () => {
    const { expression, result } = getDisplayData();
    if (expression) return `${expression} = ${result}`;
    return result !== "0" ? result : "";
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
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      document.body.removeChild(textarea);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderCalcImage = (width: number, height: number): HTMLCanvasElement => {
    const { expression, result } = getDisplayData();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    // Background
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#1a1d2e");
    gradient.addColorStop(1, "#0a0c14");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Header
    ctx.fillStyle = "#888";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NovaCalc", width / 2, 50);

    ctx.fillStyle = "#666";
    ctx.font = "14px sans-serif";
    ctx.fillText(`${mode.charAt(0).toUpperCase() + mode.slice(1)} Mode`, width / 2, 75);

    // Expression
    const exprText = expression || "No expression";
    ctx.fillStyle = "#f97316";
    ctx.font = "24px monospace";
    ctx.fillText(exprText.length > 35 ? exprText.slice(0, 35) + "..." : exprText, width / 2, 160);

    // Result
    const resText = `= ${result || "0"}`;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px monospace";
    ctx.fillText(resText.length > 18 ? resText.slice(0, 18) + "..." : resText, width / 2, 240);

    // History preview
    if (history.length > 0) {
      ctx.fillStyle = "#555";
      ctx.font = "12px sans-serif";
      ctx.fillText("Recent History:", width / 2, 290);
      ctx.fillStyle = "#777";
      ctx.font = "11px monospace";
      history.slice(0, 3).forEach((h, i) => {
        const line = `${h.expression} = ${h.result}`;
        ctx.fillText(line.length > 50 ? line.slice(0, 50) + "..." : line, width / 2, 310 + i * 18);
      });
    }

    // Footer
    ctx.fillStyle = "#555";
    ctx.font = "12px sans-serif";
    ctx.fillText(new Date().toLocaleString(), width / 2, height - 40);
    ctx.fillStyle = "#444";
    ctx.font = "11px sans-serif";
    ctx.fillText("Powered by NovaCalc", width / 2, height - 20);

    return canvas;
  };

  const shareCalculation = async () => {
    const text = formatCalculation();
    if (!text) {
      toast.error("No calculation to share. Perform a calculation first!");
      return;
    }

    if (navigator.share) {
      try {
        // Try sharing as image first
        const canvas = renderCalcImage(600, 400);
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
        if (blob) {
          const file = new File([blob], "novacalc.png", { type: "image/png" });
          await navigator.share({ title: "NovaCalc", text: `NovaCalc: ${text}`, files: [file] });
          toast.success("Shared!");
          setIsOpen(false);
          return;
        }
      } catch {
        // Fall back to text share
      }
      try {
        await navigator.share({ title: "NovaCalc", text: `NovaCalc Result:\n${text}` });
        toast.success("Shared!");
      } catch {
        await copyToClipboard(text);
      }
    } else {
      await copyToClipboard(text);
    }
    setIsOpen(false);
  };

  const exportAsText = () => {
    const { expression, result } = getDisplayData();
    const historyText = formatHistoryText();
    
    const content = [
      "NovaCalc Calculation Export",
      "============================",
      `Exported: ${new Date().toLocaleString()}`,
      `Mode: ${mode}`,
      "",
      expression ? `Expression: ${expression}` : "",
      `Result: ${result}`,
      "",
      historyText ? `Recent History:\n${historyText}` : "No history yet",
      "",
      "Generated by NovaCalc"
    ].filter(Boolean).join("\n");
    
    downloadFile(content, `novacalc-${Date.now()}.txt`, "text/plain");
    toast.success("Exported as text file!");
    setIsOpen(false);
  };

  const exportAsCSV = () => {
    const { expression, result } = getDisplayData();
    const headers = "Expression,Result,Date\n";
    const currentRow = expression
      ? `"${expression}","${result}","${new Date().toLocaleString()}"\n`
      : "";
    const rows = history.map(h => 
      `"${h.expression}","${h.result}","${new Date(h.timestamp).toLocaleString()}"`
    ).join("\n");
    
    downloadFile(headers + currentRow + rows, `novacalc-history-${Date.now()}.csv`, "text/csv");
    toast.success("Exported as CSV!");
    setIsOpen(false);
  };

  const exportAsImage = () => {
    const canvas = renderCalcImage(600, 400);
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
    const { expression, result } = getDisplayData();
    const historyHTML = history.slice(0, 20).map(h => 
      `<div class="history-item">${h.expression} = ${h.result}</div>`
    ).join("");

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`<!DOCTYPE html><html><head><title>NovaCalc Export</title><style>body{font-family:monospace,sans-serif;padding:40px;max-width:800px;margin:0 auto}h1{color:#f97316}.calc{font-size:24px;padding:20px;background:#f5f5f5;border-radius:8px;margin:20px 0}.result{font-size:36px;font-weight:bold}.history-item{padding:10px;border-bottom:1px solid #eee}.footer{margin-top:40px;color:#888;font-size:12px;text-align:center}</style></head><body><h1>NovaCalc</h1><p>Exported: ${new Date().toLocaleString()}</p>${expression ? `<div class="calc"><div>${expression}</div><div class="result">= ${result}</div></div>` : ""}${history.length > 0 ? `<h3>History</h3>${historyHTML}` : ""}<div class="footer">Generated by NovaCalc</div></body></html>`);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
    }
    toast.success("PDF ready!");
    setIsOpen(false);
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
            
            <button onClick={shareCalculation} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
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
