import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type ThemeName = "coral" | "ocean" | "neon" | "sunset" | "forest" | "lavender" | "midnight" | "rose" | "cyber";
export type SkinName = "glass" | "solid" | "gradient" | "neon-glow" | "minimal";

interface ThemeColors {
  primary: string;
  primaryForeground: string;
  calcOperator: string;
  calcEquals: string;
  gradientPrimary: string;
}

interface SkinStyles {
  background: string;
  buttonBg: string;
  panelBg: string;
  glowEffect: boolean;
}

const themes: Record<ThemeName, ThemeColors> = {
  coral: {
    primary: "15 90% 60%",
    primaryForeground: "222 47% 6%",
    calcOperator: "15 90% 55%",
    calcEquals: "15 90% 60%",
    gradientPrimary: "linear-gradient(135deg, hsl(15 90% 55%), hsl(25 95% 60%))",
  },
  ocean: {
    primary: "200 90% 50%",
    primaryForeground: "222 47% 6%",
    calcOperator: "200 90% 45%",
    calcEquals: "200 90% 50%",
    gradientPrimary: "linear-gradient(135deg, hsl(200 90% 45%), hsl(180 80% 50%))",
  },
  neon: {
    primary: "280 100% 65%",
    primaryForeground: "0 0% 100%",
    calcOperator: "280 100% 60%",
    calcEquals: "280 100% 65%",
    gradientPrimary: "linear-gradient(135deg, hsl(280 100% 60%), hsl(320 100% 65%))",
  },
  sunset: {
    primary: "35 95% 55%",
    primaryForeground: "222 47% 6%",
    calcOperator: "35 95% 50%",
    calcEquals: "35 95% 55%",
    gradientPrimary: "linear-gradient(135deg, hsl(35 95% 50%), hsl(15 90% 55%))",
  },
  forest: {
    primary: "150 70% 45%",
    primaryForeground: "222 47% 6%",
    calcOperator: "150 70% 40%",
    calcEquals: "150 70% 45%",
    gradientPrimary: "linear-gradient(135deg, hsl(150 70% 40%), hsl(180 60% 45%))",
  },
  lavender: {
    primary: "260 60% 65%",
    primaryForeground: "0 0% 100%",
    calcOperator: "260 60% 60%",
    calcEquals: "260 60% 65%",
    gradientPrimary: "linear-gradient(135deg, hsl(260 60% 60%), hsl(290 50% 65%))",
  },
  midnight: {
    primary: "230 70% 50%",
    primaryForeground: "0 0% 100%",
    calcOperator: "230 70% 45%",
    calcEquals: "230 70% 50%",
    gradientPrimary: "linear-gradient(135deg, hsl(230 70% 45%), hsl(250 60% 55%))",
  },
  rose: {
    primary: "340 80% 60%",
    primaryForeground: "0 0% 100%",
    calcOperator: "340 80% 55%",
    calcEquals: "340 80% 60%",
    gradientPrimary: "linear-gradient(135deg, hsl(340 80% 55%), hsl(320 70% 60%))",
  },
  cyber: {
    primary: "170 100% 50%",
    primaryForeground: "222 47% 6%",
    calcOperator: "170 100% 45%",
    calcEquals: "170 100% 50%",
    gradientPrimary: "linear-gradient(135deg, hsl(170 100% 45%), hsl(190 90% 50%))",
  },
};

const skins: Record<SkinName, SkinStyles> = {
  glass: {
    background: "rgba(0, 0, 0, 0.4)",
    buttonBg: "rgba(255, 255, 255, 0.1)",
    panelBg: "rgba(255, 255, 255, 0.05)",
    glowEffect: false,
  },
  solid: {
    background: "hsl(222 47% 8%)",
    buttonBg: "hsl(222 47% 15%)",
    panelBg: "hsl(222 47% 12%)",
    glowEffect: false,
  },
  gradient: {
    background: "linear-gradient(145deg, hsl(222 47% 6%), hsl(222 47% 12%))",
    buttonBg: "linear-gradient(145deg, hsl(222 47% 18%), hsl(222 47% 12%))",
    panelBg: "linear-gradient(145deg, hsl(222 47% 10%), hsl(222 47% 8%))",
    glowEffect: false,
  },
  "neon-glow": {
    background: "hsl(222 47% 4%)",
    buttonBg: "hsl(222 47% 10%)",
    panelBg: "hsl(222 47% 6%)",
    glowEffect: true,
  },
  minimal: {
    background: "hsl(222 20% 10%)",
    buttonBg: "transparent",
    panelBg: "transparent",
    glowEffect: false,
  },
};

interface ThemeContextType {
  theme: ThemeName;
  skin: SkinName;
  setTheme: (theme: ThemeName) => void;
  setSkin: (skin: SkinName) => void;
  themes: typeof themes;
  skins: typeof skins;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>(() => {
    const saved = localStorage.getItem("novacalc-theme");
    return (saved as ThemeName) || "coral";
  });
  
  const [skin, setSkin] = useState<SkinName>(() => {
    const saved = localStorage.getItem("novacalc-skin");
    return (saved as SkinName) || "glass";
  });

  useEffect(() => {
    localStorage.setItem("novacalc-theme", theme);
    const colors = themes[theme];
    const root = document.documentElement;
    
    root.style.setProperty("--primary", colors.primary);
    root.style.setProperty("--primary-foreground", colors.primaryForeground);
    root.style.setProperty("--calc-operator", colors.calcOperator);
    root.style.setProperty("--calc-equals", colors.calcEquals);
    root.style.setProperty("--ring", colors.primary);
    root.style.setProperty("--gradient-primary", colors.gradientPrimary);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("novacalc-skin", skin);
    const skinStyles = skins[skin];
    const root = document.documentElement;
    
    // Apply skin class to body for CSS styling
    document.body.className = `skin-${skin}`;
    
    root.style.setProperty("--skin-background", skinStyles.background);
    root.style.setProperty("--skin-button-bg", skinStyles.buttonBg);
    root.style.setProperty("--skin-panel-bg", skinStyles.panelBg);
    root.style.setProperty("--skin-glow", skinStyles.glowEffect ? "1" : "0");
  }, [skin]);

  return (
    <ThemeContext.Provider value={{ theme, skin, setTheme, setSkin, themes, skins }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
