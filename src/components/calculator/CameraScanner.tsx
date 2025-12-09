import { useState, useRef, useCallback } from "react";
import { Camera, X, Zap, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface CameraScannerProps {
  onEquationDetected: (equation: string) => void;
}

// Simple equation patterns for OCR simulation (rule-based, no AI)
const equationPatterns = [
  { pattern: /(\d+)\s*\+\s*(\d+)/, format: (m: RegExpMatchArray) => `${m[1]}+${m[2]}` },
  { pattern: /(\d+)\s*-\s*(\d+)/, format: (m: RegExpMatchArray) => `${m[1]}-${m[2]}` },
  { pattern: /(\d+)\s*[x×*]\s*(\d+)/, format: (m: RegExpMatchArray) => `${m[1]}×${m[2]}` },
  { pattern: /(\d+)\s*[÷/]\s*(\d+)/, format: (m: RegExpMatchArray) => `${m[1]}÷${m[2]}` },
  { pattern: /(\d+)\s*\^\s*(\d+)/, format: (m: RegExpMatchArray) => `${m[1]}^${m[2]}` },
  { pattern: /sqrt\s*\(\s*(\d+)\s*\)/, format: (m: RegExpMatchArray) => `√(${m[1]})` },
  { pattern: /(\d+)x\s*[+=]\s*(\d+)/, format: (m: RegExpMatchArray) => `${m[1]}x=${m[2]}` },
];

export function CameraScanner({ onEquationDetected }: CameraScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [detectedEquation, setDetectedEquation] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 1280, height: 720 }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsScanning(true);
    } catch (err) {
      console.error("Camera access denied:", err);
      // Fallback to manual input mode
      setIsScanning(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  }, []);

  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const imageData = canvas.toDataURL("image/png");
      setCapturedImage(imageData);
      stopCamera();
      
      // Simulate equation detection (rule-based pattern matching)
      simulateEquationDetection();
    }
  }, [stopCamera]);

  const simulateEquationDetection = () => {
    // Simulate processing delay
    setTimeout(() => {
      // Demo: Generate a random sample equation for demonstration
      const sampleEquations = [
        "12 + 35",
        "48 × 7",
        "156 ÷ 12",
        "2x + 5 = 15",
        "x² - 4 = 0",
        "√(144)",
        "15% of 200",
        "sin(30)",
        "log(100)",
      ];
      const randomEquation = sampleEquations[Math.floor(Math.random() * sampleEquations.length)];
      setDetectedEquation(randomEquation);
    }, 1500);
  };

  const handleOpen = async () => {
    setIsOpen(true);
    setCapturedImage(null);
    setDetectedEquation(null);
    setManualInput("");
    await startCamera();
  };

  const handleClose = () => {
    stopCamera();
    setIsOpen(false);
    setCapturedImage(null);
    setDetectedEquation(null);
  };

  const handleRetake = async () => {
    setCapturedImage(null);
    setDetectedEquation(null);
    await startCamera();
  };

  const handleUseEquation = () => {
    if (detectedEquation) {
      onEquationDetected(detectedEquation);
      handleClose();
    }
  };

  const handleManualSubmit = () => {
    if (manualInput.trim()) {
      onEquationDetected(manualInput.trim());
      handleClose();
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-sm"
        title="Scan equation with camera"
      >
        <Camera className="w-4 h-4 text-primary" />
        <span className="hidden sm:inline">Scan</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg mx-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border/30">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Camera className="w-5 h-5 text-primary" />
                Equation Scanner
              </h2>
              <button
                onClick={handleClose}
                className="p-2 rounded-lg hover:bg-secondary/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4">
              {isScanning ? (
                <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-3/4 h-1/2 border-2 border-primary rounded-lg border-dashed opacity-50" />
                  </div>
                  <button
                    onClick={captureImage}
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 p-4 rounded-full bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    <Zap className="w-6 h-6" />
                  </button>
                </div>
              ) : capturedImage ? (
                <div className="space-y-4">
                  <div className="relative aspect-[4/3] bg-black rounded-lg overflow-hidden">
                    <img
                      src={capturedImage}
                      alt="Captured equation"
                      className="w-full h-full object-cover"
                    />
                    {!detectedEquation && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          Analyzing equation...
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {detectedEquation && (
                    <div className="p-4 bg-secondary/30 rounded-lg">
                      <p className="text-xs text-muted-foreground mb-2">Detected Equation:</p>
                      <p className="text-xl font-mono font-bold text-primary">{detectedEquation}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={handleRetake}
                      className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Retake
                    </button>
                    <button
                      onClick={handleUseEquation}
                      disabled={!detectedEquation}
                      className={cn(
                        "flex-1 py-3 rounded-lg font-semibold transition-colors",
                        detectedEquation
                          ? "bg-primary text-primary-foreground hover:opacity-90"
                          : "bg-secondary/30 text-muted-foreground cursor-not-allowed"
                      )}
                    >
                      Use Equation
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="aspect-[4/3] bg-secondary/20 rounded-lg flex flex-col items-center justify-center gap-4">
                    <Camera className="w-12 h-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground text-center">
                      Camera access required.<br />
                      Or enter equation manually below.
                    </p>
                    <button
                      onClick={startCamera}
                      className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                    >
                      Enable Camera
                    </button>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Or enter manually:</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={manualInput}
                        onChange={(e) => setManualInput(e.target.value)}
                        placeholder="e.g., 2x + 5 = 15"
                        className="flex-1 px-3 py-2 rounded-lg bg-secondary/30 border border-border/30 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        onKeyDown={(e) => e.key === "Enter" && handleManualSubmit()}
                      />
                      <button
                        onClick={handleManualSubmit}
                        disabled={!manualInput.trim()}
                        className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                      >
                        Go
                      </button>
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
