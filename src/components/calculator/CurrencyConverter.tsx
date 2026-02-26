import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ArrowUpDown, RefreshCw, Wifi, WifiOff, Search } from "lucide-react";
import { toast } from "sonner";
import { AdBanner } from "./AdBanner";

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
  { code: "TWD", name: "Taiwan Dollar", symbol: "NT$" },
  { code: "ARS", name: "Argentine Peso", symbol: "$" },
  { code: "COP", name: "Colombian Peso", symbol: "$" },
  { code: "PEN", name: "Peruvian Sol", symbol: "S/" },
  { code: "UYU", name: "Uruguayan Peso", symbol: "$U" },
  { code: "UAH", name: "Ukrainian Hryvnia", symbol: "₴" },
  { code: "RON", name: "Romanian Leu", symbol: "lei" },
  { code: "HUF", name: "Hungarian Forint", symbol: "Ft" },
  { code: "BGN", name: "Bulgarian Lev", symbol: "лв" },
  { code: "HRK", name: "Croatian Kuna", symbol: "kn" },
  { code: "ISK", name: "Icelandic Krona", symbol: "kr" },
  { code: "LKR", name: "Sri Lankan Rupee", symbol: "Rs" },
  { code: "MMK", name: "Myanmar Kyat", symbol: "K" },
  { code: "NPR", name: "Nepalese Rupee", symbol: "Rs" },
  { code: "KHR", name: "Cambodian Riel", symbol: "៛" },
  { code: "LAK", name: "Lao Kip", symbol: "₭" },
  { code: "TZS", name: "Tanzanian Shilling", symbol: "TSh" },
  { code: "UGX", name: "Ugandan Shilling", symbol: "USh" },
  { code: "RWF", name: "Rwandan Franc", symbol: "FRw" },
  { code: "ETB", name: "Ethiopian Birr", symbol: "Br" },
  { code: "MAD", name: "Moroccan Dirham", symbol: "MAD" },
  { code: "TND", name: "Tunisian Dinar", symbol: "DT" },
  { code: "DZD", name: "Algerian Dinar", symbol: "د.ج" },
  { code: "LYD", name: "Libyan Dinar", symbol: "LD" },
  { code: "XOF", name: "West African CFA", symbol: "CFA" },
  { code: "XAF", name: "Central African CFA", symbol: "FCFA" },
  { code: "MUR", name: "Mauritian Rupee", symbol: "₨" },
  { code: "SCR", name: "Seychellois Rupee", symbol: "₨" },
  { code: "BWP", name: "Botswana Pula", symbol: "P" },
  { code: "MZN", name: "Mozambican Metical", symbol: "MT" },
  { code: "AOA", name: "Angolan Kwanza", symbol: "Kz" },
  { code: "ZMW", name: "Zambian Kwacha", symbol: "ZK" },
  { code: "BND", name: "Brunei Dollar", symbol: "B$" },
  { code: "FJD", name: "Fijian Dollar", symbol: "FJ$" },
  { code: "PGK", name: "Papua New Guinean Kina", symbol: "K" },
  { code: "GEL", name: "Georgian Lari", symbol: "₾" },
  { code: "AMD", name: "Armenian Dram", symbol: "֏" },
  { code: "AZN", name: "Azerbaijani Manat", symbol: "₼" },
  { code: "KZT", name: "Kazakhstani Tenge", symbol: "₸" },
  { code: "UZS", name: "Uzbekistani Som", symbol: "сўм" },
  { code: "BYN", name: "Belarusian Ruble", symbol: "Br" },
  { code: "MDL", name: "Moldovan Leu", symbol: "L" },
  { code: "RSD", name: "Serbian Dinar", symbol: "din" },
  { code: "MKD", name: "Macedonian Denar", symbol: "ден" },
  { code: "ALL", name: "Albanian Lek", symbol: "L" },
  { code: "BAM", name: "Bosnia Mark", symbol: "KM" },
  { code: "IRR", name: "Iranian Rial", symbol: "﷼" },
  { code: "IQD", name: "Iraqi Dinar", symbol: "ع.د" },
  { code: "LBP", name: "Lebanese Pound", symbol: "ل.ل" },
  { code: "SYP", name: "Syrian Pound", symbol: "£S" },
  { code: "YER", name: "Yemeni Rial", symbol: "﷼" },
  { code: "AFN", name: "Afghan Afghani", symbol: "؋" },
  { code: "MNT", name: "Mongolian Tugrik", symbol: "₮" },
  { code: "CRC", name: "Costa Rican Colón", symbol: "₡" },
  { code: "PAB", name: "Panamanian Balboa", symbol: "B/" },
  { code: "DOP", name: "Dominican Peso", symbol: "RD$" },
  { code: "GTQ", name: "Guatemalan Quetzal", symbol: "Q" },
  { code: "HNL", name: "Honduran Lempira", symbol: "L" },
  { code: "NIO", name: "Nicaraguan Córdoba", symbol: "C$" },
  { code: "BOB", name: "Bolivian Boliviano", symbol: "Bs." },
  { code: "PYG", name: "Paraguayan Guarani", symbol: "₲" },
  { code: "TTD", name: "Trinidad Dollar", symbol: "TT$" },
  { code: "JMD", name: "Jamaican Dollar", symbol: "J$" },
  { code: "HTG", name: "Haitian Gourde", symbol: "G" },
  { code: "BBD", name: "Barbadian Dollar", symbol: "Bds$" },
  { code: "BSD", name: "Bahamian Dollar", symbol: "B$" },
  { code: "CUP", name: "Cuban Peso", symbol: "₱" },
  { code: "XCD", name: "East Caribbean Dollar", symbol: "EC$" },
  { code: "SVC", name: "Salvadoran Colón", symbol: "₡" },
];

// Updated fallback rates (approximate Feb 2026)
const FALLBACK_RATES: ExchangeRates = {
  USD: 1, EUR: 0.92, GBP: 0.79, JPY: 149.5, CAD: 1.36, AUD: 1.53,
  CHF: 0.88, CNY: 7.24, INR: 83.12, MXN: 17.15, BRL: 4.97, KRW: 1298.5,
  NGN: 1545.0, KWD: 0.31, AED: 3.67, SAR: 3.75, ZAR: 18.5, SGD: 1.34,
  HKD: 7.82, NZD: 1.62, SEK: 10.45, NOK: 10.65, DKK: 6.88, RUB: 92.5,
  TRY: 32.5, PLN: 3.95, THB: 35.2, IDR: 15650, MYR: 4.72, PHP: 56.2,
  CZK: 22.8, ILS: 3.65, CLP: 880, PKR: 278, EGP: 30.9, BDT: 110,
  VND: 24500, GHS: 12.5, KES: 153, QAR: 3.64, BHD: 0.376, OMR: 0.385, JOD: 0.71,
  TWD: 31.5, ARS: 870, COP: 3950, PEN: 3.72, UYU: 39.5, UAH: 37.5,
  RON: 4.58, HUF: 355, BGN: 1.8, HRK: 6.93, ISK: 138, LKR: 310,
  MMK: 2100, NPR: 133, KHR: 4100, LAK: 20500, TZS: 2520, UGX: 3780,
  RWF: 1280, ETB: 57, MAD: 10.1, TND: 3.12, DZD: 135, LYD: 4.85,
  XOF: 603, XAF: 603, MUR: 45.5, SCR: 14.2, BWP: 13.6, MZN: 63.5,
  AOA: 830, ZMW: 25.5, BND: 1.34, FJD: 2.25, PGK: 3.85, GEL: 2.72,
  AMD: 395, AZN: 1.7, KZT: 460, UZS: 12500, BYN: 3.27, MDL: 17.8,
  RSD: 108, MKD: 56.5, ALL: 95, BAM: 1.8, IRR: 42000, IQD: 1310,
  LBP: 89500, SYP: 13000, YER: 250, AFN: 70, MNT: 3400, CRC: 520,
  PAB: 1, DOP: 57, GTQ: 7.85, HNL: 24.7, NIO: 36.7, BOB: 6.91,
  PYG: 7300, TTD: 6.78, JMD: 155, HTG: 133, BBD: 2, BSD: 1,
  CUP: 24, XCD: 2.7, SVC: 8.75,
};

export function CurrencyConverter({ className }: CurrencyConverterProps) {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("NGN");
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
      // Try multiple free APIs for accuracy
      const response = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
      if (response.ok) {
        const data = await response.json();
        const mergedRates = { ...FALLBACK_RATES, ...data.rates };
        setRates(mergedRates);
        setLastUpdated(new Date());
        localStorage.setItem("currency-rates", JSON.stringify(mergedRates));
        localStorage.setItem("currency-rates-updated", new Date().toISOString());
        toast.success("Exchange rates updated with live data!");
      }
    } catch {
      const cached = localStorage.getItem("currency-rates");
      if (cached) {
        setRates(JSON.parse(cached));
        const cachedDate = localStorage.getItem("currency-rates-updated");
        if (cachedDate) setLastUpdated(new Date(cachedDate));
        toast.info("Using cached rates");
      } else {
        toast.error("Using approximate offline rates");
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
    if (navigator.onLine) fetchRates();

    const handleOnline = () => { setIsOnline(true); fetchRates(); };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("offline", handleOffline); };
  }, []);

  const swapCurrencies = () => { setFromCurrency(toCurrency); setToCurrency(fromCurrency); };

  const convert = () => {
    if (!amount) return "";
    const value = parseFloat(amount);
    if (isNaN(value)) return "Error";
    const fromRate = rates[fromCurrency] || FALLBACK_RATES[fromCurrency] || 1;
    const toRate = rates[toCurrency] || FALLBACK_RATES[toCurrency] || 1;
    const result = (value / fromRate) * toRate;
    return result.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const getCurrencySymbol = (code: string) => CURRENCIES.find(c => c.code === code)?.symbol || "";
  const getExchangeRate = () => {
    const fromRate = rates[fromCurrency] || 1;
    const toRate = rates[toCurrency] || 1;
    return (toRate / fromRate).toFixed(4);
  };

  const filteredFrom = CURRENCIES.filter(c => c.code.toLowerCase().includes(searchFrom.toLowerCase()) || c.name.toLowerCase().includes(searchFrom.toLowerCase()));
  const filteredTo = CURRENCIES.filter(c => c.code.toLowerCase().includes(searchTo.toLowerCase()) || c.name.toLowerCase().includes(searchTo.toLowerCase()));

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          {isOnline ? <Wifi className="w-4 h-4 text-green-500" /> : <WifiOff className="w-4 h-4 text-muted-foreground" />}
          <span className="text-muted-foreground text-xs">
            {lastUpdated ? `Live rates: ${lastUpdated.toLocaleString()}` : "Using offline rates"}
          </span>
        </div>
        <button onClick={fetchRates} disabled={isLoading || !isOnline} className="flex items-center gap-1 text-primary hover:text-primary/80 disabled:opacity-50 text-sm">
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="glass-panel p-4 space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" value={searchFrom} onChange={(e) => setSearchFrom(e.target.value)} placeholder="Search currency..." className="w-full bg-secondary/50 border-0 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-primary" />
        </div>
        <select value={fromCurrency} onChange={(e) => setFromCurrency(e.target.value)} className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary">
          {filteredFrom.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name} ({c.symbol})</option>)}
        </select>
        <div className="flex items-center gap-2">
          <span className="text-2xl text-muted-foreground">{getCurrencySymbol(fromCurrency)}</span>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" className="w-full bg-transparent border-0 text-3xl font-mono font-semibold focus:outline-none placeholder:text-muted-foreground/50" />
        </div>
      </div>

      <div className="flex justify-center">
        <button onClick={swapCurrencies} className="p-2 rounded-full bg-primary/20 hover:bg-primary/30 text-primary transition-colors">
          <ArrowUpDown className="w-5 h-5" />
        </button>
      </div>

      <div className="glass-panel p-4 space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" value={searchTo} onChange={(e) => setSearchTo(e.target.value)} placeholder="Search currency..." className="w-full bg-secondary/50 border-0 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-primary" />
        </div>
        <select value={toCurrency} onChange={(e) => setToCurrency(e.target.value)} className="w-full bg-secondary/50 border-0 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary">
          {filteredTo.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name} ({c.symbol})</option>)}
        </select>
        <div className="flex items-center gap-2">
          <span className="text-2xl text-muted-foreground">{getCurrencySymbol(toCurrency)}</span>
          <div className="text-3xl font-mono font-semibold text-primary">{convert() || "0.00"}</div>
        </div>
      </div>

      {amount && (
        <div className="glass-panel p-3 text-center space-y-1">
          <p className="text-sm text-muted-foreground">1 {fromCurrency} = {getExchangeRate()} {toCurrency}</p>
          <p className="text-xs text-muted-foreground/70">1 {toCurrency} = {(1 / parseFloat(getExchangeRate())).toFixed(6)} {fromCurrency}</p>
        </div>
      )}

      <p className="text-xs text-center text-muted-foreground">{CURRENCIES.length} currencies • {isOnline ? "Live rates" : "Offline rates"}</p>
      
      <AdBanner type="banner" />
    </div>
  );
}
