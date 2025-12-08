import { useTheme, ThemeName } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { Palette, Check } from "lucide-react";
import { useState } from "react";

const themeColors: Record<ThemeName, { bg: string; label: string }> = {
  coral: { bg: "bg-[hsl(15,90%,60%)]", label: "Coral" },
  ocean: { bg: "bg-[hsl(200,90%,50%)]", label: "Ocean" },
  neon: { bg: "bg-[hsl(280,100%,65%)]", label: "Neon" },
  sunset: { bg: "bg-[hsl(35,95%,55%)]", label: "Sunset" },
  forest: { bg: "bg-[hsl(150,70%,45%)]", label: "Forest" },
  lavender: { bg: "bg-[hsl(260,60%,65%)]", label: "Lavender" },
};

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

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
          <div className="absolute right-0 top-12 z-50 glass-panel p-3 min-w-[180px] animate-fade-in">
            <p className="text-xs text-muted-foreground mb-2 font-medium">Choose Theme</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(themeColors) as ThemeName[]).map((themeName) => (
                <button
                  key={themeName}
                  onClick={() => {
                    setTheme(themeName);
                    setIsOpen(false);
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
                      "w-8 h-8 rounded-full flex items-center justify-center",
                      themeColors[themeName].bg
                    )}
                  >
                    {theme === themeName && (
                      <Check className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <span className="text-xs font-medium">
                    {themeColors[themeName].label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
