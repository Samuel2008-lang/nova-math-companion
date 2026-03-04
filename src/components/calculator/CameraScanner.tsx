import { useState, useRef, useCallback, useEffect } from "react";
import { Camera, X, Zap, RotateCcw, Loader2, Edit3, ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface CameraScannerProps {
  onEquationDetected: (equation: string) => void;
  onComplexEquation?: (equation: string) => void;
}

export function CameraScanner({ onEquationDetected, onComplexEquation }: CameraScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [detectedEquation, setDetectedEquation] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [cameraError, setCameraError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseEquationFromText = (text: string): string => {
    let cleaned = text.replace(/\s+/g, " ").trim();
    
    // Replace common OCR misreadings
    cleaned = cleaned
      .replace(/[×✕✖xX]/g, "×")
      .replace(/[÷➗]/g, "÷")
      .replace(/[—–]/g, "-")
      .replace(/[oO]/g, "0")  // O often misread as 0
      .replace(/[lI|]/g, "1") // l/I often misread as 1
      .replace(/[sS]/g, "5") // S sometimes misread as 5
      .replace(/[bB]/g, "6") // b sometimes misread as 6
      .replace(/[zZ]/g, "2"); // z sometimes misread as 2
    
    // Try to extract math expression patterns
    const mathPatterns = [
      // Equations with variables
      /[+-]?\d*x\s*[\^²]?\s*\d*\s*[+\-]\s*\d*x?\s*[+\-]?\s*\d*\s*=\s*\d+/i,
      // Multi-operator expressions: 7 × 100
      /(\d+(?:\.\d+)?)\s*([+\-×÷*/^])\s*(\d+(?:\.\d+)?)\s*([+\-×÷*/^])\s*(\d+(?:\.\d+)?)/,
      // Two-number expressions: 7 × 100
      /(\d+(?:\.\d+)?)\s*([+\-×÷*/^])\s*(\d+(?:\.\d+)?)/,
      // Square root
      /[√]\s*\(?\s*(\d+)\s*\)?/,
      // Single number
      /(\d+(?:\.\d+)?)/,
    ];
    
    for (const pattern of mathPatterns) {
      const match = cleaned.match(pattern);
      if (match) {
        return match[0]
          .replace(/\*/g, "×")
          .replace(/\//g, "÷");
      }
    }
    
    // Return any numbers and operators found
    const mathOnly = cleaned.match(/[\d+\-×÷*/^().=\sx]+/gi);
    return mathOnly ? mathOnly.join("").trim() : "";
  };

  const isComplexEquation = (eq: string): boolean => {
    const hasHigherPower = /x\s*[\^²³]/.test(eq) || /x\^[3-9]/.test(eq);
    const hasMultipleVariables = /[xyz].*[xyz].*[xyz]/i.test(eq);
    const hasTrigFunctions = /(sin|cos|tan|log|ln)\s*\(/i.test(eq);
    return hasHigherPower || hasMultipleVariables || hasTrigFunctions;
  };

  // Preprocess image for better OCR - enhance contrast, sharpen
  const preprocessImage = (imageData: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d")!;
        
        // Draw original
        ctx.drawImage(img, 0, 0);
        
        // Get image data and enhance contrast
        const imageDataObj = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageDataObj.data;
        
        for (let i = 0; i < data.length; i += 4) {
          // Convert to grayscale
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          // Apply threshold for cleaner text
          const threshold = gray > 128 ? 255 : 0;
          data[i] = threshold;
          data[i + 1] = threshold;
          data[i + 2] = threshold;
        }
        
        ctx.putImageData(imageDataObj, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve(imageData); // fallback to original
      img.src = imageData;
    });
  };

  const processImageWithAI = async (imageData: string) => {
    setIsProcessing(true);
    
    try {
      // Preprocess image for better OCR
      const processedImage = await preprocessImage(imageData);
      
      // Try Tesseract OCR with better config
      const Tesseract = await import("tesseract.js");
      
      const result = await Tesseract.recognize(processedImage, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            console.log("OCR progress:", Math.round((m.progress || 0) * 100) + "%");
          }
        }
      });
      
      const text = result.data.text;
      console.log("OCR raw text:", text);
      
      let equation = parseEquationFromText(text);
      
      // Also try on original image if preprocessed failed
      if (!equation || !equation.match(/\d/)) {
        const result2 = await Tesseract.recognize(imageData, "eng");
        const text2 = result2.data.text;
        console.log("OCR raw text (original):", text2);
        equation = parseEquationFromText(text2);
      }
      
      if (equation && equation.match(/\d/)) {
        // Try AI verification for accuracy
        try {
          const { data: aiData } = await supabase.functions.invoke('solve-math', {
            body: { 
              expression: `Extract the math equation from this OCR text: "${text}". The original image likely contains a math equation. Return ONLY the clean equation with proper math symbols (use × for multiplication, ÷ for division). Nothing else.`,
              type: 'ocr-extract'
            }
          });
          if (aiData?.answer && aiData.answer.match(/[\d+\-×÷*/^().=x]/i) && aiData.answer !== "none") {
            equation = aiData.answer.trim().replace(/\*/g, "×").replace(/\//g, "÷");
          }
        } catch {
          // Use OCR result as fallback
        }
        
        setDetectedEquation(equation);
        toast.success("Equation detected!");
      } else {
        // OCR failed, try AI
        try {
          const { data: aiData } = await supabase.functions.invoke('solve-math', {
            body: { 
              expression: `The OCR extracted this text from a math image: "${text}". Please identify and return ONLY the mathematical equation or expression. Use × for multiplication, ÷ for division. If no equation found, return "none".`,
              type: 'ocr-extract'
            }
          });
          if (aiData?.answer && aiData.answer !== "none" && aiData.answer.match(/\d/)) {
            setDetectedEquation(aiData.answer.trim());
            toast.success("Equation detected via AI!");
          } else {
            setDetectedEquation(null);
            toast.info("No equation found. Try manual input or a clearer image.");
          }
        } catch {
          setDetectedEquation(null);
          toast.info("No equation found. Try manual input or a clearer image.");
        }
      }
    } catch (err) {
      console.error("OCR error:", err);
      toast.error("Processing failed. Try manual input.");
      setDetectedEquation(null);
    }
    
    setIsProcessing(false);
  };

  const startCamera = useCallback(async () => {
    setCameraError(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await new Promise<void>((resolve, reject) => {
          const video = videoRef.current;
          if (!video) return reject(new Error("No video"));
          const handleCanPlay = () => { video.removeEventListener("canplay", handleCanPlay); video.play().then(resolve).catch(reject); };
          video.addEventListener("canplay", handleCanPlay);
          setTimeout(() => { video.play().then(resolve).catch(reject); }, 1000);
        });
        setIsScanning(true);
        toast.success("Camera ready! Point at an equation.");
      }
    } catch {
      setCameraError(true);
      setIsScanning(false);
      toast.error("Camera not available. Use image upload or manual input.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsScanning(false);
  }, []);

  useEffect(() => { return () => { stopCamera(); }; }, [stopCamera]);

  const captureImage = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (video.videoWidth === 0) { toast.error("Camera not ready."); return; }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const imageData = canvas.toDataURL("image/png");
      setCapturedImage(imageData);
      stopCamera();
      await processImageWithAI(imageData);
    }
  }, [stopCamera]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCapturedImage(null);
    setDetectedEquation(null);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const imageData = event.target?.result as string;
      if (imageData) { setCapturedImage(imageData); await processImageWithAI(imageData); }
    };
    reader.onerror = () => toast.error("Failed to read file.");
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleOpen = () => { setIsOpen(true); setCapturedImage(null); setDetectedEquation(null); setManualInput(""); setCameraError(false); };
  const handleClose = () => { stopCamera(); setIsOpen(false); setCapturedImage(null); setDetectedEquation(null); };
  const handleRetake = async () => { setCapturedImage(null); setDetectedEquation(null); await startCamera(); };

  const handleUseEquation = () => {
    if (detectedEquation) {
      if (isComplexEquation(detectedEquation) && onComplexEquation) {
        onComplexEquation(detectedEquation);
        toast.success("Complex equation sent to Nova Math Assistant!");
      } else {
        onEquationDetected(detectedEquation);
      }
      handleClose();
    }
  };

  const handleManualSubmit = () => {
    if (manualInput.trim()) {
      if (isComplexEquation(manualInput.trim()) && onComplexEquation) {
        onComplexEquation(manualInput.trim());
        toast.success("Complex equation sent to Nova Math Assistant!");
      } else {
        onEquationDetected(manualInput.trim());
      }
      handleClose();
    }
  };

  const handleEditEquation = () => { setManualInput(detectedEquation || ""); setDetectedEquation(null); setCapturedImage(null); };

  return (
    <>
      <button onClick={handleOpen} className="flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-sm" title="Scan equation with camera">
        <Camera className="w-4 h-4 text-primary" />
        <span className="hidden sm:inline">Scan</span>
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-border/30">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Camera className="w-5 h-5 text-primary" /> Equation Scanner</h2>
              <button onClick={handleClose} className="p-2 rounded-lg hover:bg-secondary/50 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4">
              {isScanning && !cameraError ? (
                <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-3/4 h-1/2 border-2 border-primary rounded-lg border-dashed opacity-50" />
                  </div>
                  <button onClick={captureImage} className="absolute bottom-4 left-1/2 -translate-x-1/2 p-4 rounded-full bg-primary text-primary-foreground hover:opacity-90 transition-opacity">
                    <Zap className="w-6 h-6" />
                  </button>
                </div>
              ) : capturedImage ? (
                <div className="space-y-4">
                  <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden">
                    <img src={capturedImage} alt="Captured equation" className="w-full h-full object-cover" />
                    {isProcessing && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70">
                        <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
                        <p className="text-sm">Analyzing equation...</p>
                        <p className="text-xs text-muted-foreground mt-1">Using OCR + AI verification</p>
                      </div>
                    )}
                  </div>
                  {!isProcessing && detectedEquation && (
                    <div className="p-4 bg-secondary/30 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-muted-foreground">Detected Equation:</p>
                        <button onClick={handleEditEquation} className="text-xs text-primary hover:underline flex items-center gap-1"><Edit3 className="w-3 h-3" /> Edit</button>
                      </div>
                      <p className="text-xl font-mono font-bold text-primary">{detectedEquation}</p>
                    </div>
                  )}
                  {!isProcessing && !detectedEquation && (
                    <div className="p-4 bg-secondary/30 rounded-lg text-center">
                      <p className="text-sm text-muted-foreground">No equation detected. Try editing manually below.</p>
                      <div className="flex gap-2 mt-3">
                        <input type="text" value={manualInput} onChange={(e) => setManualInput(e.target.value)} placeholder="Type the equation here" className="flex-1 px-3 py-2 rounded-lg bg-secondary/30 border border-border/30 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary" onKeyDown={(e) => e.key === "Enter" && handleManualSubmit()} />
                        <button onClick={handleManualSubmit} disabled={!manualInput.trim()} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">Go</button>
                      </div>
                    </div>
                  )}
                  {!isProcessing && (
                    <div className="flex gap-2">
                      <button onClick={handleRetake} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"><RotateCcw className="w-4 h-4" /> Retake</button>
                      <button onClick={() => fileInputRef.current?.click()} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"><ImagePlus className="w-4 h-4" /> Upload</button>
                      {detectedEquation && (
                        <button onClick={handleUseEquation} className="flex-1 py-3 rounded-lg font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-colors">Use Equation</button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="aspect-[4/3] bg-secondary/20 rounded-lg flex flex-col items-center justify-center gap-4 p-4">
                    <Camera className="w-12 h-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground text-center">Choose how to scan your equation</p>
                    <div className="flex gap-2 flex-wrap justify-center">
                      <button onClick={startCamera} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity flex items-center gap-2"><Camera className="w-4 h-4" /> Use Camera</button>
                      <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 rounded-lg bg-secondary hover:bg-secondary/80 transition-opacity flex items-center gap-2"><ImagePlus className="w-4 h-4" /> Upload Image</button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground text-center">Or enter manually:</p>
                    <div className="flex gap-2">
                      <input type="text" value={manualInput} onChange={(e) => setManualInput(e.target.value)} placeholder="e.g. 7 × 100" className="flex-1 px-3 py-2 rounded-lg bg-secondary/30 border border-border/30 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary" onKeyDown={(e) => e.key === "Enter" && handleManualSubmit()} />
                      <button onClick={handleManualSubmit} disabled={!manualInput.trim()} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">Solve</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
    </>
  );
}
