import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ArrowUpDown, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";

interface CurrencyConverterProps {
  className?: string;
}

interface ExchangeRates {
  [key: string]: number;
}

const CURRENCIES = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "CHF", name: "Swiss Franc", symbol: "Fr" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "MXN", name: "Mexican Peso", symbol: "$" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$" },
  { code: "KRW", name: "South Korean Won", symbol: "₩" },
];

// Fallback rates (when offline) - rates relative to USD
const FALLBACK_RATES: ExchangeRates = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 149.5,
  CAD: 1.36,
  AUD: 1.53,
  CHF: 0.88,
  CNY: 7.24,
  INR: 83.12,
  MXN: 17.15,
  BRL: 4.97,
  KRW: 1298.5,
};

export function CurrencyConverter({ className }: CurrencyConverterProps) {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [amount, setAmount] = useState("");
  const [rates, setRates] = useState<ExchangeRates>(FALLBACK_RATES);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchRates = async () => {
    setIsLoading(true);
    try {
      // Using a free API for exchange rates
      const response = await fetch(
        `https://api.exchangerate-api.com/v4/latest/USD`
      );
      
      if (response.ok) {
        const data = await response.json();
        setRates(data.rates);
        setLastUpdated(new Date());
        localStorage.setItem("currency-rates", JSON.stringify(data.rates));
        localStorage.setItem("currency-rates-updated", new Date().toISOString());
        toast.success("Exchange rates updated!");
      }
    } catch (error) {
      // Try to load from cache
      const cached = localStorage.getItem("currency-rates");
      if (cached) {
        setRates(JSON.parse(cached));
        const cachedDate = localStorage.getItem("currency-rates-updated");
        if (cachedDate) setLastUpdated(new Date(cachedDate));
        toast.info("Using cached exchange rates");
      } else {
        toast.error("Using offline rates - connect to internet for live rates");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Load cached rates first
    const cached = localStorage.getItem("currency-rates");
    if (cached) {
      setRates(JSON.parse(cached));
      const cachedDate = localStorage.getItem("currency-rates-updated");
      if (cachedDate) setLastUpdated(new Date(cachedDate));
    }

    // Then fetch fresh rates if online
    if (navigator.onLine) {
      fetchRates();
    }

    // Listen for online/offline events
    const handleOnline = () => {
      setIsOnline(true);
      fetchRates();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const convert = () => {
    if (!amount) return "";
    const value = parseFloat(amount);
    if (isNaN(value)) return "Error";

    // Convert through USD as base
    const inUSD = value / (rates[fromCurrency] || 1);
    const result = inUSD * (rates[toCurrency] || 1);

    return result.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getCurrencySymbol = (code: string) => {
    return CURRENCIES.find((c) => c.code === code)?.symbol || "";
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Status bar */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          {isOnline ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-muted-foreground" />
          )}
          <span className="text-muted-foreground">
            {lastUpdated
              ? `Updated: ${lastUpdated.toLocaleTimeString()}`
              : "Using offline rates"}
          </span>
        </div>
        <button
          onClick={fetchRates}
          disabled={isLoading || !isOnline}
          className="flex items-center gap-1 text-primary hover:text-primary/80 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {/* From currency */}
      <div className="glass-panel p-4 space-y-2">
        <select
          value={fromCurrency}
          onChange={(e) => setFromCurrency(e.target.value)}
          className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary"
        >
          {CURRENCIES.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} - {currency.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <span className="text-2xl text-muted-foreground">
            {getCurrencySymbol(fromCurrency)}
          </span>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            className="w-full bg-transparent border-0 text-3xl font-mono font-semibold focus:outline-none placeholder:text-muted-foreground/50"
          />
        </div>
      </div>

      {/* Swap button */}
      <div className="flex justify-center">
        <button
          onClick={swapCurrencies}
          className="p-2 rounded-full bg-primary/20 hover:bg-primary/30 text-primary transition-colors"
        >
          <ArrowUpDown className="w-5 h-5" />
        </button>
      </div>

      {/* To currency */}
      <div className="glass-panel p-4 space-y-2">
        <select
          value={toCurrency}
          onChange={(e) => setToCurrency(e.target.value)}
          className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary"
        >
          {CURRENCIES.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} - {currency.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <span className="text-2xl text-muted-foreground">
            {getCurrencySymbol(toCurrency)}
          </span>
          <div className="text-3xl font-mono font-semibold text-primary">
            {convert() || "0.00"}
          </div>
        </div>
      </div>

      {/* Exchange rate info */}
      {amount && (
        <div className="text-center text-sm text-muted-foreground">
          1 {fromCurrency} = {((rates[toCurrency] || 1) / (rates[fromCurrency] || 1)).toFixed(4)} {toCurrency}
        </div>
      )}
    </div>
  );
}
