"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BriefcaseBusiness, ChevronDown, ChevronRight,
  CreditCard, Download, Ellipsis, Eye, EyeOff, FileUp, Filter, Landmark, LayoutDashboard,
  LineChart, Menu, Plus, RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal, TrendingUp, Wallet, X
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import { authClient } from "@/lib/auth/client";

type Tab = "overview" | "investments" | "budget";
type Institution = { name: string; country: string; bic?: string; logo?: string };

const accountTint: Record<string, string> = {
  "bg-red-500": "bg-red-500/10",
  "bg-violet-500": "bg-violet-500/10",
  "bg-indigo-500": "bg-indigo-500/10",
  "bg-emerald-500": "bg-emerald-500/10",
};

const formatMoney = (value: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

const wealthHistory = [
  { month: "Juil.", value: 18740 }, { month: "Août", value: 19320 },
  { month: "Sept.", value: 19880 }, { month: "Oct.", value: 20450 },
  { month: "Nov.", value: 21120 }, { month: "Déc.", value: 22480 },
];

const accounts = [
  { bank: "Société Générale", name: "Livret A", kind: "Épargne", amount: 6840, color: "bg-red-500", icon: Landmark, change: "+2,4 %" },
  { bank: "Société Générale", name: "LDDS", kind: "Épargne", amount: 3250, color: "bg-red-500", icon: Landmark, change: "+1,1 %" },
  { bank: "BoursoBank", name: "Compte courant", kind: "Compte bancaire", amount: 2167, color: "bg-violet-500", icon: Wallet, change: "Mis à jour" },
  { bank: "BoursoBank", name: "PEA", kind: "Investissement", amount: 6120, color: "bg-indigo-500", icon: LineChart, change: "+4,8 %" },
  { bank: "BoursoBank", name: "CTO", kind: "Investissement", amount: 2860, color: "bg-indigo-500", icon: BriefcaseBusiness, change: "+3,2 %" },
  { bank: "Macif Vie", name: "Assurance-vie", kind: "Assurance-vie", amount: 1243, color: "bg-emerald-500", icon: ShieldCheck, change: "À connecter" },
];

const transactions = [
  { date: "19 déc.", label: "Salaire", detail: "Virement reçu · Employeur", amount: 2360, category: "Revenus", incoming: true },
  { date: "18 déc.", label: "Carrefour Market", detail: "Carte bancaire · **** 4821", amount: -64.82, category: "Courses" },
  { date: "17 déc.", label: "Fitness Park", detail: "Prélèvement", amount: -33.75, category: "Sport" },
  { date: "16 déc.", label: "Free Mobile", detail: "Prélèvement", amount: -15.99, category: "Abonnements" },
  { date: "15 déc.", label: "Ticketmaster", detail: "Carte bancaire · **** 4821", amount: -58, category: "Concerts" },
];

const budgetRows = [
  { name: "Appartement", spent: 869, limit: 900, color: "bg-blue-400" },
  { name: "Courses", spent: 189, limit: 250, color: "bg-emerald-400" },
  { name: "Essence / sorties", spent: 126, limit: 300, color: "bg-amber-400" },
  { name: "Plaisir", spent: 72, limit: 100, color: "bg-pink-400" },
  { name: "Concerts", spent: 100, limit: 100, color: "bg-violet-400" },
  { name: "Abonnements", spent: 58, limit: 65, color: "bg-cyan-400" },
];

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-white/[0.07] bg-[#10151d] ${className}`}>{children}</section>;
}

function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-base font-semibold text-white">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>{action}</div>;
}

export default function HomePage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [hidden, setHidden] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [period, setPeriod] = useState("6 mois");
  const [categoryFilter, setCategoryFilter] = useState("Toutes");
  const [toast, setToast] = useState("");
  const [connectOpen, setConnectOpen] = useState(false);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [bankingEnvironment, setBankingEnvironment] = useState<string | null>(null);
  const [institutionsLoading, setInstitutionsLoading] = useState(false);
  const [connectingInstitution, setConnectingInstitution] = useState("");
  const [syncing, setSyncing] = useState(false);
  const total = accounts.reduce((sum, account) => sum + account.amount, 0);
  const filteredTransactions = useMemo(
    () => transactions.filter((transaction) => categoryFilter === "Toutes" || transaction.category === categoryFilter),
    [categoryFilter]
  );
  useEffect(() => {
    if (!connectOpen) return;
    setInstitutionsLoading(true);
    fetch("/api/banking/enable/institutions?country=FR")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Impossible de charger les banques.");
        setInstitutions(payload.institutions ?? []);
        setBankingEnvironment(payload.environment ?? null);
      })
      .catch((error: unknown) => setToast(error instanceof Error ? error.message : "Erreur de connexion."))
      .finally(() => setInstitutionsLoading(false));
  }, [connectOpen]);

  const startBankConnection = async (institution: Institution) => {
    setConnectingInstitution(institution.name);
    try {
      const response = await fetch("/api/banking/enable/connect", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ institution }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Impossible de démarrer la connexion.");
      window.location.assign(payload.authorizationUrl);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Erreur de connexion.");
      setConnectingInstitution("");
    }
  };

  const syncBankAccounts = async () => {
    setSyncing(true);
    try {
      const response = await fetch("/api/banking/enable/sync", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "La synchronisation a échoué.");
      showToast(`Synchronisation terminée : ${payload.importedTransactions} opérations traitées.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Erreur de synchronisation.");
    } finally {
      setSyncing(false);
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const nav = [
    { id: "overview" as const, label: "Vue d’ensemble", icon: LayoutDashboard },
    { id: "investments" as const, label: "Patrimoine", icon: TrendingUp },
    { id: "budget" as const, label: "Budget", icon: Wallet },
  ];

  return (
    <main className="min-h-screen bg-[#080b10] text-slate-200">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.06] bg-[#0c1118] px-5 py-6 transition-transform lg:static lg:translate-x-0 ${mobileMenu ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-10 flex items-center justify-between px-1">
            <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400 text-slate-950"><Activity size={20} strokeWidth={2.5} /></div><div><p className="text-[15px] font-bold tracking-tight text-white">northstar<span className="text-emerald-400">.</span></p><p className="text-[10px] tracking-[0.18em] text-slate-500">PERSONAL FINANCE</p></div></div>
            <button onClick={() => setMobileMenu(false)} className="rounded-lg p-2 text-slate-400 lg:hidden" aria-label="Fermer le menu"><X size={18} /></button>
          </div>
          <p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">Espace personnel</p>
          <nav className="space-y-1">
            {nav.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setTab(id); setMobileMenu(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${tab === id ? "bg-emerald-400/10 font-medium text-emerald-300" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"}`}><Icon size={17} />{label}{id === "budget" && <span className="ml-auto rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px]">BETA</span>}</button>)}
          </nav>
          <div className="mt-9"><p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">Gestion</p><button onClick={() => showToast("La gestion des connexions sera disponible après activation des connecteurs.")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-white/[0.04] hover:text-white"><Landmark size={17} />Comptes connectés</button><button onClick={() => showToast("Paramètres bientôt disponibles.")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-white/[0.04] hover:text-white"><Settings2 size={17} />Paramètres</button></div>
          <div className="mt-auto">
            <div className="mb-4 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-3"><div className="mb-2 flex items-center gap-2 text-emerald-300"><ShieldCheck size={15} /><span className="text-xs font-semibold">Espace privé</span></div><p className="text-[11px] leading-relaxed text-slate-500">Tes données financières restent isolées dans ton espace personnel.</p></div>
            <button onClick={async () => { await authClient.signOut(); window.location.assign("/auth/sign-in"); }} className="flex w-full items-center gap-3 rounded-xl border-t border-white/[0.06] px-2 pt-4 text-left"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-300 to-cyan-500 text-xs font-bold text-slate-950">N</div><div className="min-w-0 flex-1"><p className="text-sm font-medium text-white">Nicolas</p><p className="text-[11px] text-slate-500">Espace personnel</p></div><Ellipsis size={17} className="text-slate-500" /></button>
          </div>
        </aside>

        {mobileMenu && <button aria-label="Fermer le menu" onClick={() => setMobileMenu(false)} className="fixed inset-0 z-30 bg-black/60 lg:hidden" />}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-white/[0.06] bg-[#080b10]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
            <div className="flex items-center gap-3"><button onClick={() => setMobileMenu(true)} className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.05] lg:hidden" aria-label="Ouvrir le menu"><Menu size={19} /></button><div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><span>Mon espace</span><ChevronRight size={13} /><span className="text-slate-200">{nav.find((item) => item.id === tab)?.label}</span></div><span className="text-sm font-semibold text-white sm:hidden">northstar<span className="text-emerald-400">.</span></span></div>
            <div className="flex items-center gap-2 sm:gap-4"><div className="hidden items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-slate-500 md:flex"><Search size={14} /><span>Rechercher...</span><kbd className="ml-5 rounded border border-white/10 px-1.5 py-0.5 text-[10px]">⌘ K</kbd></div><button onClick={() => showToast("Aucune nouvelle notification.")} className="relative rounded-lg p-2 text-slate-400 hover:bg-white/[0.05]" aria-label="Notifications"><Bell size={18} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-400" /></button><div className="h-8 w-px bg-white/[0.08]" /><button onClick={() => setHidden(!hidden)} className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.05]" aria-label="Masquer les montants">{hidden ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
          </header>

          <div className="mx-auto max-w-[1320px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-medium text-emerald-400">SAMEDI 19 DÉCEMBRE 2026</p><h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[30px]">{tab === "overview" ? "Bonjour Nicolas" : tab === "investments" ? "Ton patrimoine" : "Ton budget"}</h1><p className="mt-1.5 text-sm text-slate-500">{tab === "overview" ? "Voici où tu en es financièrement." : tab === "investments" ? "Tous tes comptes et placements au même endroit." : "Garde le contrôle sur tes dépenses et tes objectifs."}</p></div><div className="flex flex-wrap gap-2"><button onClick={() => showToast("L'export sera disponible avec les données connectées.")} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.09] px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/[0.04]"><Download size={15} /> <span className="hidden sm:inline">Exporter</span></button><button onClick={syncBankAccounts} disabled={syncing} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.09] px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/[0.04] disabled:opacity-50"><RefreshCw size={14} className={syncing ? "animate-spin" : ""} />{syncing ? "Synchronisation…" : "Synchroniser"}</button><button onClick={() => setConnectOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-3.5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"><Plus size={16} />Connecter un compte</button></div></div>

            {tab === "overview" && <>
              <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                <Card className="overflow-hidden p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-medium text-slate-500">Patrimoine total estimé <span className="ml-1 text-[10px] text-slate-600">· DÉMO</span></p><div className="mt-2 flex items-center gap-3"><p className="text-3xl font-semibold tracking-tight text-white sm:text-[38px]">{hidden ? "•••••• €" : formatMoney(total)}</p><span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-1 text-[11px] font-medium text-emerald-300"><ArrowUpRight size={13} />+6,4 %</span></div><p className="mt-2 text-xs text-slate-500">+1 354 € sur les 6 derniers mois</p></div><button onClick={() => setPeriod(period === "6 mois" ? "1 an" : "6 mois")} className="flex items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-slate-400">{period}<ChevronDown size={13} /></button></div>
                  <div className="mt-6 h-[220px] w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={wealthHistory}><defs><linearGradient id="wealthFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.22} /><stop offset="95%" stopColor="#34d399" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#ffffff" strokeOpacity={0.06} vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} dy={10} /><YAxis hide domain={["dataMin - 1000", "dataMax + 1000"]} /><Tooltip contentStyle={{ background: "#111923", border: "1px solid #263341", borderRadius: 12, color: "#fff", fontSize: 12 }} formatter={(value) => [formatMoney(Number(value)), "Patrimoine"]} /><Area type="monotone" dataKey="value" stroke="#34d399" strokeWidth={2.5} fill="url(#wealthFill)" /></AreaChart></ResponsiveContainer></div>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-400" />Évolution de ton patrimoine</div>
                </Card>
                <Card className="p-5 sm:p-6"><SectionTitle title="Répartition" subtitle="Par type de placement" /><div className="mb-6 flex items-center justify-center"><div className="relative flex h-44 w-44 items-center justify-center rounded-full" style={{ background: "conic-gradient(#34d399 0 45%, #818cf8 45% 72%, #fbbf24 72% 86%, #64748b 86% 100%)" }}><div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-[#10151d]"><span className="text-[10px] text-slate-500">TOTAL</span><span className="mt-1 text-xl font-semibold text-white">{hidden ? "••••" : "22,5k€"}</span></div></div></div><div className="space-y-3">{[{ name: "Épargne", amount: "10 090 €", color: "bg-emerald-400", pct: "45 %" }, { name: "Investissements", amount: "8 980 €", color: "bg-indigo-400", pct: "40 %" }, { name: "Assurance-vie", amount: "1 243 €", color: "bg-amber-400", pct: "6 %" }, { name: "Liquidités", amount: "2 167 €", color: "bg-slate-500", pct: "9 %" }].map((item) => <div key={item.name} className="flex items-center justify-between text-xs"><div className="flex items-center gap-2.5"><span className={`h-2 w-2 rounded-full ${item.color}`} /><span className="text-slate-400">{item.name}</span></div><div className="flex gap-4"><span className="font-medium text-slate-200">{hidden ? "••••" : item.amount}</span><span className="w-8 text-right text-slate-500">{item.pct}</span></div></div>)}</div></Card>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[{ label: "Épargne disponible", value: 10090, note: "Livret A + LDDS", icon: Landmark, color: "text-emerald-300" }, { label: "Investissements", value: 8980, note: "PEA + CTO", icon: TrendingUp, color: "text-indigo-300" }, { label: "Compte courant", value: 2167, note: "BoursoBank", icon: CreditCard, color: "text-sky-300" }].map(({ label, value, note, icon: Icon, color }) => <Card key={label} className="p-4"><div className="flex items-center justify-between"><span className="text-xs text-slate-500">{label}</span><Icon size={16} className={color} /></div><p className="mt-2 text-xl font-semibold text-white">{hidden ? "••••••" : formatMoney(value)}</p><p className="mt-1 text-[11px] text-slate-600">{note}</p></Card>)}
              </div>

              <div className="mt-8 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
                <Card className="p-5"><SectionTitle title="Mes comptes" subtitle="Soldes consolidés · données fictives de démonstration" action={<button onClick={() => setTab("investments")} className="text-xs font-medium text-emerald-300 hover:text-emerald-200">Tout voir <ChevronRight className="inline" size={13} /></button>} /><div className="divide-y divide-white/[0.06]">{accounts.slice(0, 4).map(({ bank, name, kind, amount, color, icon: Icon, change }) => <div key={name} className="flex items-center gap-3 py-3"><div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accountTint[color]} text-white`}><Icon size={16} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{name}</p><p className="mt-0.5 text-[11px] text-slate-500">{bank} · {kind}</p></div><div className="text-right"><p className="text-sm font-semibold text-white">{hidden ? "••••" : formatMoney(amount)}</p><p className="mt-0.5 text-[10px] text-slate-500">{change}</p></div></div>)}</div></Card>
                <Card className="p-5"><SectionTitle title="Dernières opérations" subtitle="Compte courant · BoursoBank" action={<button onClick={() => setTab("budget")} className="text-xs text-emerald-300">Voir tout</button>} /><div className="space-y-4">{transactions.slice(0, 4).map((transaction) => <div key={transaction.label} className="flex items-center gap-3"><div className={`flex h-8 w-8 items-center justify-center rounded-full ${transaction.incoming ? "bg-emerald-400/10 text-emerald-300" : "bg-white/[0.05] text-slate-400"}`}>{transaction.incoming ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-200">{transaction.label}</p><p className="mt-0.5 text-[10px] text-slate-500">{transaction.date} · {transaction.category}</p></div><span className={`text-xs font-semibold ${transaction.incoming ? "text-emerald-300" : "text-slate-300"}`}>{transaction.incoming ? "+" : "−"}{hidden ? "•••" : formatMoney(Math.abs(transaction.amount))}</span></div>)}</div><button onClick={() => setTab("budget")} className="mt-5 w-full rounded-lg border border-white/[0.07] py-2.5 text-xs text-slate-400 hover:bg-white/[0.03]">Toutes les transactions</button></Card>
              </div>
            </>}

            {tab === "investments" && <>
              <div className="mb-5 grid gap-3 sm:grid-cols-3"><Card className="p-5"><p className="text-xs text-slate-500">Patrimoine global</p><p className="mt-2 text-2xl font-semibold text-white">{hidden ? "••••••" : formatMoney(total)}</p><p className="mt-1 text-xs text-emerald-300">+6,4 % sur 6 mois</p></Card><Card className="p-5"><p className="text-xs text-slate-500">Total des versements CTO</p><p className="mt-2 text-2xl font-semibold text-white">{hidden ? "••••••" : "2 500 €"}</p><p className="mt-1 text-xs text-slate-500">Historique à synchroniser</p></Card><Card className="p-5"><p className="text-xs text-slate-500">Comptes à connecter</p><p className="mt-2 text-2xl font-semibold text-white">4 / 6</p><p className="mt-1 text-xs text-amber-300">Données de démonstration</p></Card></div>
              <Card className="p-5"><SectionTitle title="Tous mes comptes" subtitle="Soldes indicatifs — ne correspondent pas à des données bancaires réelles" action={<button onClick={() => setConnectOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950"><Plus size={14} />Ajouter</button>} /><div className="grid gap-3 md:grid-cols-2">{accounts.map(({ bank, name, kind, amount, color, icon: Icon, change }) => <div key={name} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.015] p-4"><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accountTint[color]} text-white`}><Icon size={18} /></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-white">{name}</p><p className="mt-0.5 text-xs text-slate-500">{bank} · {kind}</p><p className="mt-2 text-[10px] text-slate-600">{change}</p></div><p className="text-base font-semibold text-white">{hidden ? "••••" : formatMoney(amount)}</p></div>)}</div></Card>
              <div className="mt-5 grid gap-5 lg:grid-cols-2"><Card className="p-5"><SectionTitle title="Historique des versements" subtitle="Exemple de suivi des dépôts sur CTO" /><div className="space-y-4">{[{ date: "05 déc. 2026", title: "Versement mensuel", amount: 250 }, { date: "05 nov. 2026", title: "Versement mensuel", amount: 250 }, { date: "05 oct. 2026", title: "Versement initial", amount: 1000 }, { date: "05 sept. 2026", title: "Ouverture du compte", amount: 1000 }].map((row) => <div key={row.date} className="flex items-center justify-between border-b border-white/[0.05] pb-3 last:border-0"><div><p className="text-sm text-slate-200">{row.title}</p><p className="mt-1 text-[11px] text-slate-500">{row.date}</p></div><p className="text-sm font-semibold text-emerald-300">+{formatMoney(row.amount)}</p></div>)}</div></Card><Card className="p-5"><SectionTitle title="Connexions à configurer" subtitle="État cible des intégrations" />{[{ bank: "Société Générale", products: "Livret A · LDDS", status: "À connecter", color: "text-amber-300" }, { bank: "BoursoBank", products: "Compte courant · PEA · CTO", status: "À connecter", color: "text-amber-300" }, { bank: "Macif Vie", products: "Assurance-vie", status: "Connecteur à étudier", color: "text-slate-400" }].map((item) => <div key={item.bank} className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-3 last:border-0"><div><p className="text-sm font-medium text-slate-200">{item.bank}</p><p className="mt-1 text-[11px] text-slate-500">{item.products}</p></div><span className={`text-right text-[10px] ${item.color}`}>{item.status}</span></div>)}</Card></div>
            </>}

            {tab === "budget" && <>
              <div className="grid gap-3 sm:grid-cols-3"><Card className="p-5"><p className="text-xs text-slate-500">Budget mensuel prévu</p><p className="mt-2 text-2xl font-semibold text-white">1 715 €</p><p className="mt-1 text-xs text-slate-500">Toutes catégories confondues</p></Card><Card className="p-5"><p className="text-xs text-slate-500">Dépensé ce mois</p><p className="mt-2 text-2xl font-semibold text-white">1 414 €</p><p className="mt-1 text-xs text-emerald-300">82 % du budget</p></Card><Card className="p-5"><p className="text-xs text-slate-500">Reste à dépenser</p><p className="mt-2 text-2xl font-semibold text-emerald-300">301 €</p><p className="mt-1 text-xs text-slate-500">Jusqu'au 31 décembre</p></Card></div>
              <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]"><Card className="p-5"><SectionTitle title="Budget par catégorie" subtitle="Dépenses catégorisées et limites mensuelles" action={<button onClick={() => showToast("L'édition des budgets arrive prochainement.")} className="text-xs text-emerald-300"><SlidersHorizontal className="mr-1 inline" size={13} />Modifier</button>} /><div className="space-y-5">{budgetRows.map((row) => <div key={row.name}><div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-slate-300">{row.name}</span><span className="text-slate-400">{formatMoney(row.spent)} <span className="text-slate-600">/ {formatMoney(row.limit)}</span></span></div><div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full rounded-full ${row.color}`} style={{ width: `${Math.min(100, row.spent / row.limit * 100)}%` }} /></div></div>)}</div></Card><Card className="p-5"><SectionTitle title="Prévision de solde" subtitle="Projection indicative sur les prochains mois" /><div className="space-y-4">{[{ month: "Janvier 2027", balance: 2322 }, { month: "Février 2027", balance: 2663 }, { month: "Mars 2027", balance: 2904 }, { month: "Avril 2027", balance: 2795 }, { month: "Mai 2027", balance: 3036 }].map((row) => <div key={row.month} className="flex items-center gap-3"><div className="w-28 text-xs text-slate-500">{row.month}</div><div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.05]"><div className="h-full rounded-full bg-emerald-400/80" style={{ width: `${row.balance / 3300 * 100}%` }} /></div><span className="w-20 text-right text-xs font-semibold text-slate-200">{formatMoney(row.balance)}</span></div>)}</div><p className="mt-5 rounded-lg bg-white/[0.03] p-3 text-[11px] leading-relaxed text-slate-500">La projection sera calculée à partir de tes revenus récurrents, dépenses catégorisées, virements d'épargne et dépenses exceptionnelles.</p></Card></div>
              <Card className="mt-5 p-5"><SectionTitle title="Transactions" subtitle="Classe tes opérations et affine ton budget" action={<button onClick={() => showToast("Import CSV bientôt disponible.")} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-slate-300"><FileUp size={14} />Importer CSV</button>} /><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-xs text-slate-500"><Filter size={14} />Catégorie</div><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-lg border border-white/[0.09] bg-[#0c1118] px-3 py-2 text-xs text-slate-300 outline-none"><option>Toutes</option>{["Revenus", "Courses", "Sport", "Abonnements", "Concerts"].map((item) => <option key={item}>{item}</option>)}</select></div><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-slate-600"><tr><th className="pb-3 font-medium">Opération</th><th className="pb-3 font-medium">Date</th><th className="pb-3 font-medium">Catégorie</th><th className="pb-3 text-right font-medium">Montant</th></tr></thead><tbody>{filteredTransactions.map((row) => <tr key={row.label} className="border-t border-white/[0.05]"><td className="py-3"><p className="font-medium text-slate-200">{row.label}</p><p className="mt-1 text-[10px] text-slate-600">{row.detail}</p></td><td className="py-3 text-slate-500">{row.date}</td><td className="py-3"><span className="rounded-md bg-white/[0.05] px-2 py-1 text-slate-400">{row.category}</span></td><td className={`py-3 text-right font-semibold ${row.incoming ? "text-emerald-300" : "text-slate-300"}`}>{row.incoming ? "+" : "−"}{formatMoney(Math.abs(row.amount))}</td></tr>)}</tbody></table></div></Card>
            </>}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-5 text-[10px] text-slate-600"><span>Northstar · Prototype privé · Données fictives</span><span className="flex items-center gap-1"><ShieldCheck size={12} />Aucune banque connectée</span></div>
          </div>
        </div>
      </div>
      {connectOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setConnectOpen(false)}>
        <section role="dialog" aria-modal="true" aria-labelledby="connect-title" onClick={(event) => event.stopPropagation()} className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#10151d] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
            <div><h2 id="connect-title" className="font-semibold text-white">Connecter une banque</h2><p className="mt-1 text-xs text-slate-500">Sélectionne ton établissement pour autoriser l'accès sécurisé.</p>{bankingEnvironment === "SANDBOX" && <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-amber-300">Mode Sandbox Enable Banking : la liste des banques est limitée. Pour connecter tes vrais comptes BoursoBank et SG, configure une application Production restricted.</p>}</div>
            <button onClick={() => setConnectOpen(false)} aria-label="Fermer" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={18} /></button>
          </div>
          <div className="max-h-[60vh] space-y-2 overflow-y-auto p-4">
            {institutionsLoading && <p className="p-5 text-center text-sm text-slate-400">Chargement des établissements français…</p>}
            {!institutionsLoading && institutions.length === 0 && <p className="p-5 text-center text-sm text-slate-400">Aucun établissement disponible. Vérifie la configuration Enable Banking.</p>}
            {institutions.map((institution) => <button key={institution.country + institution.name} disabled={Boolean(connectingInstitution)} onClick={() => startBankConnection(institution)} className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] p-3 text-left transition hover:border-emerald-400/40 hover:bg-emerald-400/[0.04] disabled:opacity-50">
              <span><span className="block text-sm font-medium text-slate-200">{institution.name}</span><span className="mt-1 block text-[11px] text-slate-500">{institution.country}{institution.bic ? " · " + institution.bic : ""}</span></span>
              <span className="text-xs text-emerald-300">{connectingInstitution === institution.name ? "Redirection…" : "Connecter"}</span>
            </button>)}
          </div>
          <p className="border-t border-white/[0.07] p-4 text-[11px] leading-relaxed text-slate-500">La connexion passe par la page sécurisée de ta banque. Northstar ne te demande jamais tes identifiants bancaires.</p>
        </section>
      </div>}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/10 bg-[#18212b] px-4 py-3 text-xs text-white shadow-2xl">{toast}</div>}
    </main>
  );
}
