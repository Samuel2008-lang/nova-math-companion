import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ArrowUpDown, RefreshCw, Wifi, WifiOff, Search } from "lucide-react";
import { toast } from "sonner";

interface CurrencyConverterProps {
  className?: string;
  onCalculationDone?: (expression: string, result: string) => void;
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
  { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
  { code: "KWD", name: "Kuwaiti Dinar", symbol: "د.ك" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼" },
  { code: "ZAR", name: "South African Rand", symbol: "R" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$" },
  { code: "SEK", name: "Swedish Krona", symbol: "kr" },
  { code: "NOK", name: "Norwegian Krone", symbol: "kr" },
  { code: "DKK", name: "Danish Krone", symbol: "kr" },
  { code: "RUB", name: "Russian Ruble", symbol: "₽" },
  { code: "TRY", name: "Turkish Lira", symbol: "₺" },
  { code: "PLN", name: "Polish Zloty", symbol: "zł" },
  { code: "THB", name: "Thai Baht", symbol: "฿" },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM" },
  { code: "PHP", name: "Philippine Peso", symbol: "₱" },
  { code: "CZK", name: "Czech Koruna", symbol: "Kč" },
  { code: "ILS", name: "Israeli Shekel", symbol: "₪" },
  { code: "CLP", name: "Chilean Peso", symbol: "$" },
  { code: "PKR", name: "Pakistani Rupee", symbol: "₨" },
  { code: "EGP", name: "Egyptian Pound", symbol: "£" },
  { code: "BDT", name: "Bangladeshi Taka", symbol: "৳" },
  { code: "VND", name: "Vietnamese Dong", symbol: "₫" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "₵" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh" },
  { code: "QAR", name: "Qatari Riyal", symbol: "﷼" },
  { code: "BHD", name: "Bahraini Dinar", symbol: ".د.ب" },
  { code: "OMR", name: "Omani Rial", symbol: "﷼" },
  { code: "JOD", name: "Jordanian Dinar", symbol: "د.ا" },
];

// Fallback rates (when offline) - rates relative to USD (approximate)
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
  NGN: 1550.0,
  KWD: 0.31,
  AED: 3.67,
  SAR: 3.75,
  ZAR: 18.5,
  SGD: 1.34,
  HKD: 7.82,
  NZD: 1.62,
  SEK: 10.45,
  NOK: 10.65,
  DKK: 6.88,
  RUB: 92.5,
  TRY: 32.5,
  PLN: 3.95,
  THB: 35.2,
  IDR: 15650,
  MYR: 4.72,
  PHP: 56.2,
  CZK: 22.8,
  ILS: 3.65,
  CLP: 880,
  PKR: 278,
  EGP: 30.9,
  BDT: 110,
  VND: 24500,
  GHS: 12.5,
  KES: 153,
  QAR: 3.64,
  BHD: 0.376,
  OMR: 0.385,
  JOD: 0.71,
};

export function CurrencyConverter({ className, onCalculationDone }: CurrencyConverterProps) {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [amount, setAmount] = useState("");
  const [rates, setRates] = useState<ExchangeRates>(FALLBACK_RATES);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchFrom, setSearchFrom] = useState("");
  const [searchTo, setSearchTo] = useState("");

  const fetchRates = async () => {
    setIsLoading(true);
    try {
      // Using exchangerate-api.com (free tier)
      const response = await fetch(
        `https://api.exchangerate-api.com/v4/latest/USD`
      );
      
      if (response.ok) {
        const data = await response.json();
        // Merge with our currency list
        const mergedRates = { ...FALLBACK_RATES, ...data.rates };
        setRates(mergedRates);
        setLastUpdated(new Date());
        localStorage.setItem("currency-rates", JSON.stringify(mergedRates));
        localStorage.setItem("currency-rates-updated", new Date().toISOString());
        toast.success("Exchange rates updated!");
      }
    } catch (error) {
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
    const cached = localStorage.getItem("currency-rates");
    if (cached) {
      setRates(JSON.parse(cached));
      const cachedDate = localStorage.getItem("currency-rates-updated");
      if (cachedDate) setLastUpdated(new Date(cachedDate));
    }

    if (navigator.onLine) {
      fetchRates();
    }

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

    const fromRate = rates[fromCurrency] || FALLBACK_RATES[fromCurrency] || 1;
    const toRate = rates[toCurrency] || FALLBACK_RATES[toCurrency] || 1;
    
    const inUSD = value / fromRate;
    const result = inUSD * toRate;

    return result.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  };

  const getCurrencySymbol = (code: string) => {
    return CURRENCIES.find((c) => c.code === code)?.symbol || "";
  };

  const getExchangeRate = () => {
    const fromRate = rates[fromCurrency] || 1;
    const toRate = rates[toCurrency] || 1;
    return (toRate / fromRate).toFixed(6);
  };

  const filteredFromCurrencies = CURRENCIES.filter(c => 
    c.code.toLowerCase().includes(searchFrom.toLowerCase()) ||
    c.name.toLowerCase().includes(searchFrom.toLowerCase())
  );

  const filteredToCurrencies = CURRENCIES.filter(c => 
    c.code.toLowerCase().includes(searchTo.toLowerCase()) ||
    c.name.toLowerCase().includes(searchTo.toLowerCase())
  );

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
          <span className="text-muted-foreground text-xs">
            {lastUpdated
              ? `Updated: ${lastUpdated.toLocaleDateString()} ${lastUpdated.toLocaleTimeString()}`
              : "Using offline rates"}
          </span>
        </div>
        <button
          onClick={fetchRates}
          disabled={isLoading || !isOnline}
          className="flex items-center gap-1 text-primary hover:text-primary/80 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
        >
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {/* From currency */}
      <div className="glass-panel p-4 space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchFrom}
            onChange={(e) => setSearchFrom(e.target.value)}
            placeholder="Search currency..."
            className="w-full bg-secondary/50 border-0 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={fromCurrency}
          onChange={(e) => setFromCurrency(e.target.value)}
          className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary"
        >
          {filteredFromCurrencies.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} - {currency.name} ({currency.symbol})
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
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTo}
            onChange={(e) => setSearchTo(e.target.value)}
            placeholder="Search currency..."
            className="w-full bg-secondary/50 border-0 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={toCurrency}
          onChange={(e) => setToCurrency(e.target.value)}
          className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary"
        >
          {filteredToCurrencies.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} - {currency.name} ({currency.symbol})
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
        <div className="glass-panel p-3 text-center space-y-1">
          <p className="text-sm text-muted-foreground">
            1 {fromCurrency} = {getExchangeRate()} {toCurrency}
          </p>
          <p className="text-xs text-muted-foreground/70">
            1 {toCurrency} = {(1 / parseFloat(getExchangeRate())).toFixed(6)} {fromCurrency}
          </p>
        </div>
      )}

      {/* Currency count info */}
      <p className="text-xs text-center text-muted-foreground">
        {CURRENCIES.length} currencies available
      </p>
    </div>
  );
}
