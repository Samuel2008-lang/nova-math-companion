import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type ThemeName = "coral" | "ocean" | "neon" | "sunset" | "forest" | "lavender";

interface ThemeColors {
  primary: string;
  primaryForeground: string;
  calcOperator: string;
  calcEquals: string;
  gradientPrimary: string;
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
};

interface ThemeContextType {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  themes: typeof themes;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>(() => {
    const saved = localStorage.getItem("novacalc-theme");
    return (saved as ThemeName) || "coral";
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

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes }}>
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
