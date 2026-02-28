import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Share2, Download, Copy, FileText, Image as ImageIcon, Check, FileDown } from "lucide-react";
import { toast } from "sonner";
import { HistoryItem } from "./HistoryPanel";

interface ModeData {
  expression: string;
  result: string;
  steps?: string[];
  graphEquation?: string;
}

interface ExportShareProps {
  history: HistoryItem[];
  currentExpression?: string;
  currentResult?: string;
  currentSteps?: string[];
  mode?: string;
  className?: string;
}

export function ExportShare({ 
  history, 
  currentExpression, 
  currentResult, 
  currentSteps,
  mode = "basic",
  className 
}: ExportShareProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const hasCalculation = useCallback(() => {
    const expr = currentExpression || "";
    const result = currentResult || "0";
    return !!(expr && expr.trim()) || (result !== "0" && result !== "");
  }, [currentExpression, currentResult]);

  const getScreenData = useCallback((): ModeData => {
    return {
      expression: currentExpression || "",
      result: currentResult || "0",
      steps: currentSteps,
    };
  }, [currentExpression, currentResult, currentSteps]);

  // Format structured text for copy based on mode
  const formatCopyText = useCallback(() => {
    if (!hasCalculation()) return "";
    const { expression, result, steps } = getScreenData();

    // Graph and conversion modes: copy not allowed
    if (mode === "graphing" || mode === "converter" || mode === "currency") {
      return "";
    }

    // Equation solver & daily challenges: include question, steps, answer
    if (mode === "algebra" || mode === "challenge") {
      const lines: string[] = [];
      lines.push(`Question: ${expression}`);
      if (steps && steps.length > 0) {
        lines.push("\nSolution Steps:");
        steps.forEach((step, i) => lines.push(`  ${i + 1}. ${step}`));
      }
      lines.push(`\nAnswer: ${result}`);
      return lines.join("\n");
    }

    // Assistant mode: include query, steps, answer
    if (mode === "assistant") {
      const lines: string[] = [];
      lines.push(`Query: ${expression}`);
      if (steps && steps.length > 0) {
        lines.push("\nSteps:");
        steps.forEach((step, i) => lines.push(`  ${i + 1}. ${step}`));
      }
      lines.push(`\nAnswer: ${result}`);
      return lines.join("\n");
    }

    // Basic/scientific: just expression = result
    if (expression) return `${expression} = ${result}`;
    return result !== "0" ? result : "";
  }, [mode, hasCalculation, getScreenData]);

  // Format share text based on mode
  const formatShareText = useCallback(() => {
    if (!hasCalculation()) return "";
    const { expression, result, steps } = getScreenData();

    // Basic/scientific: just display
    if (mode === "basic" || mode === "scientific") {
      if (expression) return `${expression} = ${result}`;
      return result !== "0" ? result : "";
    }

    // Graph: equation + range info
    if (mode === "graphing") {
      return `📊 NovaCalc Graph\ny = ${expression}\n${result}`;
    }

    // Algebra solver: question + steps + answer
    if (mode === "algebra") {
      const lines = [`🧮 NovaCalc Equation Solver\n\nQuestion: ${expression}`];
      if (steps && steps.length > 0) {
        lines.push("\nSolution:");
        steps.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
      }
      lines.push(`\nAnswer: ${result}`);
      return lines.join("\n");
    }

    // Daily challenge: question + steps + answer
    if (mode === "challenge") {
      const lines = [`🏆 NovaCalc Daily Challenge\n\nQuestion: ${expression}`];
      if (steps && steps.length > 0) {
        lines.push("\nSolution:");
        steps.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
      }
      lines.push(`\nAnswer: ${result}`);
      return lines.join("\n");
    }

    // Assistant
    if (mode === "assistant") {
      const lines = [`🤖 Nova Math Assistant\n\nQuery: ${expression}`];
      if (steps && steps.length > 0) {
        lines.push("\nSteps:");
        steps.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
      }
      lines.push(`\nAnswer: ${result}`);
      return lines.join("\n");
    }

    if (expression) return `${expression} = ${result}`;
    return result !== "0" ? result : "";
  }, [mode, hasCalculation, getScreenData]);

  const copyToClipboard = async (text: string) => {
    if (!text) {
      // Copy not supported for graph/conversion
      if (mode === "graphing" || mode === "converter" || mode === "currency") {
        toast.info("Copy not available for this mode. Use Share or Export instead.");
      } else {
        toast.error("No calculation to copy");
      }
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
    const { expression, result, steps } = getScreenData();
    const canvas = document.createElement("canvas");
    
    // Adjust height for steps
    const stepCount = steps?.length || 0;
    const adjustedHeight = mode === "graphing" ? 350 : Math.max(height, 300 + stepCount * 22);
    canvas.width = width;
    canvas.height = adjustedHeight;
    const ctx = canvas.getContext("2d")!;

    // Background
    const gradient = ctx.createLinearGradient(0, 0, width, adjustedHeight);
    gradient.addColorStop(0, "#1a1d2e");
    gradient.addColorStop(1, "#0a0c14");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, adjustedHeight);

    // Border
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.lineWidth = 2;
    ctx.roundRect(10, 10, width - 20, adjustedHeight - 20, 16);
    ctx.stroke();

    // Header
    ctx.fillStyle = "#f97316";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    const modeLabel = mode === "algebra" ? "Equation Solver" : mode === "challenge" ? "Daily Challenge" : mode === "graphing" ? "Graph" : mode === "assistant" ? "Nova Math" : "Calculator";
    ctx.fillText(`NovaCalc — ${modeLabel}`, width / 2, 50);

    // Display area background
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.roundRect(30, 70, width - 60, adjustedHeight - 110, 12);
    ctx.fill();

    let yPos = 110;

    // Expression
    if (expression) {
      ctx.fillStyle = "#999";
      ctx.font = "16px monospace";
      ctx.textAlign = "left";
      const label = (mode === "algebra" || mode === "challenge") ? "Question: " : (mode === "graphing" ? "y = " : "");
      ctx.fillText(label + (expression.length > 50 ? expression.slice(0, 50) + "..." : expression), 50, yPos);
      yPos += 30;
    }

    // Steps (for algebra/challenge/assistant)
    if (steps && steps.length > 0 && mode !== "graphing") {
      ctx.fillStyle = "#888";
      ctx.font = "13px monospace";
      ctx.textAlign = "left";
      steps.forEach((step, i) => {
        const stepText = `${i + 1}. ${step}`;
        ctx.fillText(stepText.length > 70 ? stepText.slice(0, 70) + "..." : stepText, 50, yPos);
        yPos += 20;
      });
      yPos += 10;
    }

    // Result
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px monospace";
    ctx.textAlign = "right";
    const resLabel = (mode === "algebra" || mode === "challenge") ? "Answer: " : "";
    const resText = resLabel + (result || "0");
    ctx.fillText(resText.length > 25 ? resText.slice(0, 25) + "..." : resText, width - 50, yPos + 10);

    // Footer
    ctx.fillStyle = "#555";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(new Date().toLocaleString(), width / 2, adjustedHeight - 20);

    return canvas;
  };

  // For graph mode, try to capture the graph DOM element
  const captureGraphAsImage = async (): Promise<Blob | null> => {
    try {
      const graphEl = document.querySelector('.recharts-responsive-container')?.parentElement;
      if (!graphEl) return null;
      
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(graphEl as HTMLElement, {
        backgroundColor: '#1a1d2e',
        scale: 2,
      });
      return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    } catch {
      return null;
    }
  };

  const shareCalculation = async () => {
    const text = formatShareText();
    if (!text) {
      toast.error("No calculation to share");
      setIsOpen(false);
      return;
    }

    if (navigator.share) {
      try {
        let file: File | null = null;
        
        if (mode === "graphing") {
          // Try to capture graph
          const graphBlob = await captureGraphAsImage();
          if (graphBlob) {
            file = new File([graphBlob], "novacalc-graph.png", { type: "image/png" });
          }
        }
        
        if (!file) {
          const canvas = renderCalcImage(600, 300);
          const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
          if (blob) {
            file = new File([blob], "novacalc.png", { type: "image/png" });
          }
        }

        const shareData: ShareData = { title: "NovaCalc", text };
        if (file) {
          // Check if sharing files is supported
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            shareData.files = [file];
          }
        }
        
        await navigator.share(shareData);
        toast.success("Shared!");
        setIsOpen(false);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setIsOpen(false);
          return;
        }
        // Fall through to text-only share
      }
      
      try {
        await navigator.share({ title: "NovaCalc", text });
        toast.success("Shared!");
      } catch {
        await copyToClipboard(text);
      }
    } else {
      // No navigator.share → fallback to copy
      await copyToClipboard(text);
    }
    setIsOpen(false);
  };

  const exportAsText = () => {
    if (!hasCalculation()) {
      toast.error("No calculation to export");
      setIsOpen(false);
      return;
    }
    const text = formatCopyText() || formatShareText();
    downloadFile(text, `novacalc-${Date.now()}.txt`, "text/plain");
    toast.success("Exported as text file!");
    setIsOpen(false);
  };

  const exportAsCSV = () => {
    if (!hasCalculation()) {
      toast.error("No calculation to export");
      setIsOpen(false);
      return;
    }
    const { expression, result, steps } = getScreenData();
    const headers = "Timestamp,Input Expression,Calculation Type,Result,Steps\n";
    
    const stepsStr = steps?.join(" → ") || "";
    const rows: string[] = [];
    if (expression) {
      rows.push(`"${new Date().toLocaleString()}","${expression}","${mode}","${result}","${stepsStr}"`);
    }
    
    downloadFile(headers + rows.join("\n"), `novacalc-${Date.now()}.csv`, "text/csv");
    toast.success("Exported as CSV!");
    setIsOpen(false);
  };

  const exportAsImage = () => {
    if (!hasCalculation()) {
      toast.error("No calculation to export");
      setIsOpen(false);
      return;
    }

    if (mode === "graphing") {
      captureGraphAsImage().then(blob => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `novacalc-graph-${Date.now()}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast.success("Graph exported as image!");
        } else {
          // Fallback
          exportCalcImage();
        }
      });
    } else {
      exportCalcImage();
    }
    setIsOpen(false);
  };

  const exportCalcImage = () => {
    const canvas = renderCalcImage(600, 300);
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
  };

  const exportAsPDF = () => {
    if (!hasCalculation()) {
      toast.error("No calculation to export");
      setIsOpen(false);
      return;
    }
    const { expression, result, steps } = getScreenData();
    const modeLabel = mode === "algebra" ? "Equation Solver" : mode === "challenge" ? "Daily Challenge" : mode === "assistant" ? "Nova Math Assistant" : "Calculator";

    const stepsHTML = steps?.map((step, i) => 
      `<div class="step"><span class="step-num">${i + 1}.</span> ${step}</div>`
    ).join("") || "";

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`<!DOCTYPE html><html><head><title>NovaCalc Export</title><style>body{font-family:'Courier New',monospace;padding:40px;max-width:800px;margin:0 auto;color:#333}h1{color:#f97316;margin-bottom:4px}h2{color:#666;font-size:14px;margin-top:0}.calc{font-size:18px;padding:20px;background:#f5f5f5;border-radius:8px;margin:20px 0}.label{color:#888;font-size:12px;margin-bottom:4px}.result{font-size:28px;font-weight:bold;margin-top:12px;color:#222}.step{padding:6px 0;border-bottom:1px solid #eee;font-size:13px}.step-num{color:#f97316;font-weight:bold}.footer{margin-top:40px;text-align:center;color:#aaa;font-size:11px}</style></head><body><h1>NovaCalc</h1><h2>${modeLabel}</h2>${expression ? `<div class="calc"><div class="label">${mode === "algebra" || mode === "challenge" ? "Question" : "Expression"}</div><div>${expression}</div>${stepsHTML ? `<div class="label" style="margin-top:12px">Solution Steps</div>${stepsHTML}` : ""}<div class="result">= ${result}</div></div>` : ""}<div class="footer">Generated by NovaCalc • ${new Date().toLocaleString()}</div></body></html>`);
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

  // Determine which actions are available per mode
  const canCopy = mode !== "graphing" && mode !== "converter" && mode !== "currency";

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
              <div><p className="text-sm font-medium">Share</p><p className="text-xs text-muted-foreground">Open share sheet</p></div>
            </button>
            
            {canCopy && (
              <button onClick={() => { copyToClipboard(formatCopyText()); setIsOpen(false); }} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-primary" />}
                <div><p className="text-sm font-medium">Copy</p><p className="text-xs text-muted-foreground">Copy to clipboard</p></div>
              </button>
            )}
            
            <div className="border-t border-border/30 my-2" />
            
            <button onClick={exportAsText} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <FileText className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export TXT</p><p className="text-xs text-muted-foreground">Structured text file</p></div>
            </button>
            
            <button onClick={exportAsCSV} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <Download className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export CSV</p><p className="text-xs text-muted-foreground">Spreadsheet format</p></div>
            </button>
            
            <button onClick={exportAsImage} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <ImageIcon className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export Image</p><p className="text-xs text-muted-foreground">{mode === "graphing" ? "Capture graph as PNG" : "Download as PNG"}</p></div>
            </button>

            <button onClick={exportAsPDF} className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors text-left">
              <FileDown className="w-4 h-4 text-primary" />
              <div><p className="text-sm font-medium">Export PDF</p><p className="text-xs text-muted-foreground">Print-ready layout</p></div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
