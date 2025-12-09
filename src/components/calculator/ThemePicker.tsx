import { useTheme, ThemeName, SkinName } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { Palette, Check, Layers } from "lucide-react";
import { useState } from "react";

const themeColors: Record<ThemeName, { bg: string; label: string }> = {
  coral: { bg: "bg-[hsl(15,90%,60%)]", label: "Coral" },
  ocean: { bg: "bg-[hsl(200,90%,50%)]", label: "Ocean" },
  neon: { bg: "bg-[hsl(280,100%,65%)]", label: "Neon" },
  sunset: { bg: "bg-[hsl(35,95%,55%)]", label: "Sunset" },
  forest: { bg: "bg-[hsl(150,70%,45%)]", label: "Forest" },
  lavender: { bg: "bg-[hsl(260,60%,65%)]", label: "Lavender" },
  midnight: { bg: "bg-[hsl(230,70%,50%)]", label: "Midnight" },
  rose: { bg: "bg-[hsl(340,80%,60%)]", label: "Rose" },
  cyber: { bg: "bg-[hsl(170,100%,50%)]", label: "Cyber" },
};

const skinStyles: Record<SkinName, { label: string; preview: string }> = {
  glass: { label: "Glass", preview: "bg-white/10 backdrop-blur" },
  solid: { label: "Solid", preview: "bg-secondary" },
  gradient: { label: "Gradient", preview: "bg-gradient-to-br from-secondary to-background" },
  "neon-glow": { label: "Neon Glow", preview: "bg-background shadow-lg shadow-primary/30" },
  minimal: { label: "Minimal", preview: "bg-transparent border border-border/30" },
};

export function ThemePicker() {
  const { theme, skin, setTheme, setSkin } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"colors" | "skins">("colors");

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
        title="Change theme"
      >
        <Palette className="w-5 h-5 text-primary" />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)} 
          />
          <div className="absolute right-0 top-12 z-50 glass-panel p-3 min-w-[240px] animate-fade-in">
            {/* Tabs */}
            <div className="flex gap-1 mb-3 p-1 bg-secondary/30 rounded-lg">
              <button
                onClick={() => setActiveTab("colors")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-xs font-medium transition-colors",
                  activeTab === "colors"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Palette className="w-3.5 h-3.5" />
                Colors
              </button>
              <button
                onClick={() => setActiveTab("skins")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-xs font-medium transition-colors",
                  activeTab === "skins"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                Skins
              </button>
            </div>

            {activeTab === "colors" ? (
              <>
                <p className="text-xs text-muted-foreground mb-2 font-medium">Choose Color Theme</p>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(themeColors) as ThemeName[]).map((themeName) => (
                    <button
                      key={themeName}
                      onClick={() => {
                        setTheme(themeName);
                      }}
                      className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
                        theme === themeName
                          ? "bg-accent ring-2 ring-primary"
                          : "hover:bg-accent/50"
                      )}
                    >
                      <div
                        className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center",
                          themeColors[themeName].bg
                        )}
                      >
                        {theme === themeName && (
                          <Check className="w-3.5 h-3.5 text-white" />
                        )}
                      </div>
                      <span className="text-[10px] font-medium">
                        {themeColors[themeName].label}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-muted-foreground mb-2 font-medium">Choose Skin Style</p>
                <div className="space-y-2">
                  {(Object.keys(skinStyles) as SkinName[]).map((skinName) => (
                    <button
                      key={skinName}
                      onClick={() => {
                        setSkin(skinName);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-lg transition-all",
                        skin === skinName
                          ? "bg-accent ring-2 ring-primary"
                          : "hover:bg-accent/50"
                      )}
                    >
                      <div
                        className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center",
                          skinStyles[skinName].preview
                        )}
                      >
                        {skin === skinName && (
                          <Check className="w-4 h-4 text-primary" />
                        )}
                      </div>
                      <span className="text-sm font-medium">
                        {skinStyles[skinName].label}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
