import { useState } from "react";
import { cn } from "@/lib/utils";
import { Share2, Download, Copy, FileText, Image as ImageIcon, Check } from "lucide-react";
import { toast } from "sonner";
import { HistoryItem } from "./HistoryPanel";

interface ExportShareProps {
  history: HistoryItem[];
  currentExpression?: string;
  currentResult?: string;
  className?: string;
}

export function ExportShare({ history, currentExpression, currentResult, className }: ExportShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const formatCalculation = () => {
    if (currentExpression && currentResult) {
      return `${currentExpression} = ${currentResult}`;
    }
    return "";
  };

  const formatHistoryText = () => {
    return history.slice(0, 20).map(h => `${h.expression} = ${h.result}`).join("\n");
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const shareCalculation = async () => {
    const text = formatCalculation();
    if (!text) {
      toast.error("No calculation to share");
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: "NovaCalc Calculation",
          text: text,
        });
      } catch (err) {
        // User cancelled or share failed
        copyToClipboard(text);
      }
    } else {
      copyToClipboard(text);
    }
  };

  const exportAsText = () => {
    const content = `NovaCalc Calculation History
============================
Exported: ${new Date().toLocaleString()}

${formatHistoryText() || "No calculations yet"}

Current: ${formatCalculation() || "N/A"}
`;
    
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `novacalc-export-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported as text file");
  };

  const exportAsCSV = () => {
    const headers = "Expression,Result,Date\n";
    const rows = history.map(h => 
      `"${h.expression}","${h.result}","${new Date(h.timestamp).toLocaleString()}"`
    ).join("\n");
    
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `novacalc-history-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported as CSV file");
  };

  const exportAsImage = async () => {
    // Create a styled div with the calculation
    const div = document.createElement("div");
    div.style.cssText = `
      background: linear-gradient(135deg, #1a1d2e, #0a0c14);
      color: white;
      padding: 40px;
      border-radius: 20px;
      font-family: 'JetBrains Mono', monospace;
      min-width: 400px;
      text-align: center;
    `;
    
    div.innerHTML = `
      <div style="font-size: 14px; color: #888; margin-bottom: 20px;">NovaCalc</div>
      <div style="font-size: 24px; color: #f97316; margin-bottom: 10px;">${currentExpression || "No expression"}</div>
      <div style="font-size: 48px; font-weight: bold;">= ${currentResult || "0"}</div>
      <div style="font-size: 12px; color: #666; margin-top: 20px;">${new Date().toLocaleString()}</div>
    `;
    
    document.body.appendChild(div);
    
    try {
      // Use html2canvas if available, otherwise use a simpler approach
      const canvas = document.createElement("canvas");
      canvas.width = 500;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        // Simple gradient background
        const gradient = ctx.createLinearGradient(0, 0, 500, 300);
        gradient.addColorStop(0, "#1a1d2e");
        gradient.addColorStop(1, "#0a0c14");
        ctx.fillStyle = gradient;
        ctx.roundRect(0, 0, 500, 300, 20);
        ctx.fill();
        
        // Text
        ctx.fillStyle = "#888";
        ctx.font = "14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("NovaCalc", 250, 50);
        
        ctx.fillStyle = "#f97316";
        ctx.font = "24px monospace";
        ctx.fillText(currentExpression || "No expression", 250, 120);
        
        ctx.fillStyle = "white";
        ctx.font = "bold 48px monospace";
        ctx.fillText(`= ${currentResult || "0"}`, 250, 190);
        
        ctx.fillStyle = "#666";
        ctx.font = "12px sans-serif";
        ctx.fillText(new Date().toLocaleString(), 250, 260);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `novacalc-${Date.now()}.png`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Exported as image");
          }
        });
      }
    } catch {
      toast.error("Failed to export image");
    }
    
    document.body.removeChild(div);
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
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)} 
          />
          <div className="absolute right-0 top-full mt-2 w-64 glass-panel p-3 space-y-2 z-50 animate-fade-in">
            <p className="text-xs font-medium text-muted-foreground mb-2">Share & Export</p>
            
            <button
              onClick={() => { shareCalculation(); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left"
            >
              <Share2 className="w-4 h-4 text-primary" />
              <div>
                <p className="text-sm font-medium">Share</p>
                <p className="text-xs text-muted-foreground">Share current calculation</p>
              </div>
            </button>
            
            <button
              onClick={() => { copyToClipboard(formatCalculation()); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-primary" />}
              <div>
                <p className="text-sm font-medium">Copy</p>
                <p className="text-xs text-muted-foreground">Copy to clipboard</p>
              </div>
            </button>
            
            <div className="border-t border-border/30 my-2" />
            
            <button
              onClick={() => { exportAsText(); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left"
            >
              <FileText className="w-4 h-4 text-primary" />
              <div>
                <p className="text-sm font-medium">Export TXT</p>
                <p className="text-xs text-muted-foreground">Download as text file</p>
              </div>
            </button>
            
            <button
              onClick={() => { exportAsCSV(); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left"
            >
              <Download className="w-4 h-4 text-primary" />
              <div>
                <p className="text-sm font-medium">Export CSV</p>
                <p className="text-xs text-muted-foreground">Download history as CSV</p>
              </div>
            </button>
            
            <button
              onClick={() => { exportAsImage(); setIsOpen(false); }}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left"
            >
              <ImageIcon className="w-4 h-4 text-primary" />
              <div>
                <p className="text-sm font-medium">Export Image</p>
                <p className="text-xs text-muted-foreground">Download as PNG</p>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
