"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, ChevronRight, CreditCard,
  Ellipsis, Eye, EyeOff, Landmark, LayoutDashboard, Menu, Plus, RefreshCw,
  Search, Settings2, ShieldCheck, TrendingUp, Wallet, X
} from "lucide-react";
import { authClient } from "@/lib/auth/client";

type Tab = "overview" | "investments" | "budget";
type Institution = { name: string; country: string; bic?: string; logo?: string };
type BankAccount = {
  id: string; connectionId: string | null; bank: string; name: string;
  type: string; currency: string; balance: number | null; balanceObservedAt: string | null;
};
type BankConnection = {
  id: string; institutionName: string; status: string;
  lastSyncedAt: string | null; consentExpiresAt: string | null; createdAt: string;
};
type BankTransaction = {
  id: string; accountId: string; accountName: string; bank: string;
  date: string; label: string; amount: number; currency: string; category: string;
};
type FinancialData = {
  connections: BankConnection[]; accounts: BankAccount[]; transactions: BankTransaction[];
};

const emptyData: FinancialData = { connections: [], accounts: [], transactions: [] };
const formatMoney = (value: number, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));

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
  const [toast, setToast] = useState("");
  const [connectOpen, setConnectOpen] = useState(false);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [bankingEnvironment, setBankingEnvironment] = useState<string | null>(null);
  const [institutionsLoading, setInstitutionsLoading] = useState(false);
  const [connectingInstitution, setConnectingInstitution] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<FinancialData>(emptyData);
  const [categoryFilter, setCategoryFilter] = useState("Toutes");

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  };

  const loadData = useCallback(async () => {
    const response = await fetch("/api/banking/enable/data", { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Impossible de charger les données.");
    setData(payload as FinancialData);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      try {
        const justConnected = new URLSearchParams(window.location.search).get("bank") === "connected";
        if (justConnected) {
          setSyncing(true);
          const syncResponse = await fetch("/api/banking/enable/sync", { method: "POST" });
          const syncPayload = await syncResponse.json();
          if (!syncResponse.ok) {
            showToast(syncPayload.error || "Le compte est connecté, mais la première synchronisation a échoué.");
          } else if (syncPayload.failures?.length) {
            showToast(`Compte connecté, synchronisation partielle : ${syncPayload.failures[0]}`);
          } else {
            showToast(`Compte connecté : ${syncPayload.importedTransactions} opérations importées.`);
          }
          window.history.replaceState({}, "", window.location.pathname);
        }
        const response = await fetch("/api/banking/enable/data", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Impossible de charger les données.");
        if (!cancelled) setData(payload as FinancialData);
      } catch (error) {
        if (!cancelled) showToast(error instanceof Error ? error.message : "Erreur de chargement.");
      } finally {
        if (!cancelled) { setLoading(false); setSyncing(false); }
      }
    };
    void initialize();
    return () => { cancelled = true; };
  }, []);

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
      .catch((error: unknown) => showToast(error instanceof Error ? error.message : "Erreur de connexion."))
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
      await loadData();
      if (payload.failures?.length) {
        showToast(`Synchronisation partielle : ${payload.failures[0]}`);
      } else {
        showToast(`Synchronisation terminée : ${payload.importedTransactions} opérations importées.`);
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Erreur de synchronisation.");
    } finally {
      setSyncing(false);
    }
  };

  const total = data.accounts.reduce((sum, account) => sum + (account.balance ?? 0), 0);
  const accountsWithBalance = data.accounts.filter((account) => account.balance !== null);
  const filteredTransactions = useMemo(
    () => data.transactions.filter((transaction) => categoryFilter === "Toutes" || transaction.category === categoryFilter),
    [categoryFilter, data.transactions]
  );
  const connectedNames = new Set(data.connections.map((connection) => connection.institutionName.toLocaleLowerCase("fr")));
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
          <div className="mt-9"><p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">Gestion</p><button onClick={() => setConnectOpen(true)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-white/[0.04] hover:text-white"><Landmark size={17} />Comptes connectés</button><button onClick={() => showToast("Paramètres bientôt disponibles.")} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-white/[0.04] hover:text-white"><Settings2 size={17} />Paramètres</button></div>
          <div className="mt-auto">
            <div className="mb-4 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-3"><div className="mb-2 flex items-center gap-2 text-emerald-300"><ShieldCheck size={15} /><span className="text-xs font-semibold">Espace privé</span></div><p className="text-[11px] leading-relaxed text-slate-500">Tes données financières restent isolées dans ton espace personnel.</p></div>
            <button onClick={async () => { await authClient.signOut(); window.location.assign("/auth/sign-in"); }} className="flex w-full items-center gap-3 rounded-xl border-t border-white/[0.06] px-2 pt-4 text-left"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-300 to-cyan-500 text-xs font-bold text-slate-950">N</div><div className="min-w-0 flex-1"><p className="text-sm font-medium text-white">Nicolas</p><p className="text-[11px] text-slate-500">Espace personnel</p></div><Ellipsis size={17} className="text-slate-500" /></button>
          </div>
        </aside>

        {mobileMenu && <button aria-label="Fermer le menu" onClick={() => setMobileMenu(false)} className="fixed inset-0 z-30 bg-black/60 lg:hidden" />}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-white/[0.06] bg-[#080b10]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
            <div className="flex items-center gap-3"><button onClick={() => setMobileMenu(true)} className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.05] lg:hidden" aria-label="Ouvrir le menu"><Menu size={19} /></button><div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><span>Mon espace</span><ChevronRight size={13} /><span className="text-slate-200">{nav.find((item) => item.id === tab)?.label}</span></div><span className="text-sm font-semibold text-white sm:hidden">northstar<span className="text-emerald-400">.</span></span></div>
            <div className="flex items-center gap-2 sm:gap-4"><div className="hidden items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-slate-500 md:flex"><Search size={14} /><span>Comptes et opérations</span></div><button onClick={() => showToast("Aucune nouvelle notification.")} className="relative rounded-lg p-2 text-slate-400 hover:bg-white/[0.05]" aria-label="Notifications"><Bell size={18} /></button><div className="h-8 w-px bg-white/[0.08]" /><button onClick={() => setHidden(!hidden)} className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.05]" aria-label="Masquer les montants">{hidden ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
          </header>

          <div className="mx-auto max-w-[1320px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-medium text-emerald-400">ESPACE PERSONNEL</p><h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[30px]">{tab === "overview" ? "Bonjour Nicolas" : tab === "investments" ? "Ton patrimoine" : "Ton budget"}</h1><p className="mt-1.5 text-sm text-slate-500">{tab === "overview" ? "Tes comptes et opérations bancaires synchronisés." : tab === "investments" ? "Tous les comptes réellement connectés." : "Tes dépenses bancaires réelles, sans données inventées."}</p></div><div className="flex flex-wrap gap-2"><button onClick={syncBankAccounts} disabled={syncing || data.connections.length === 0} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.09] px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/[0.04] disabled:opacity-50"><RefreshCw size={14} className={syncing ? "animate-spin" : ""} />{syncing ? "Synchronisation…" : "Synchroniser"}</button><button onClick={() => setConnectOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-3.5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"><Plus size={16} />Connecter un compte</button></div></div>

            {loading ? <Card className="p-8 text-center text-sm text-slate-400">Chargement de tes données bancaires…</Card> : <>
              {tab === "overview" && <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Card className="p-5"><p className="text-xs text-slate-500">Patrimoine des comptes connectés</p><p className="mt-2 text-2xl font-semibold text-white">{hidden ? "••••••" : formatMoney(total)}</p><p className="mt-1 text-xs text-slate-500">{accountsWithBalance.length} compte(s) avec un solde récupéré</p></Card>
                  <Card className="p-5"><p className="text-xs text-slate-500">Banques connectées</p><p className="mt-2 text-2xl font-semibold text-white">{data.connections.length}</p><p className="mt-1 text-xs text-slate-500">{data.connections.map((connection) => connection.institutionName).join(", ") || "Aucune banque connectée"}</p></Card>
                  <Card className="p-5"><p className="text-xs text-slate-500">Opérations importées</p><p className="mt-2 text-2xl font-semibold text-white">{data.transactions.length}</p><p className="mt-1 text-xs text-slate-500">Historique disponible en base</p></Card>
                </div>
                <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                  <Card className="p-5"><SectionTitle title="Mes comptes" subtitle="Soldes récupérés auprès des banques" action={<button onClick={() => setTab("investments")} className="text-xs font-medium text-emerald-300">Tout voir <ChevronRight className="inline" size={13} /></button>} />
                    {data.accounts.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Aucun compte bancaire connecté pour le moment.</p> : <div className="divide-y divide-white/[0.06]">{data.accounts.map((account) => <div key={account.id} className="flex items-center gap-3 py-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300"><Landmark size={16} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{account.name}</p><p className="mt-0.5 text-[11px] text-slate-500">{account.bank} · {account.type}</p></div><div className="text-right"><p className="text-sm font-semibold text-white">{hidden ? "••••" : account.balance === null ? "Solde indisponible" : formatMoney(account.balance, account.currency)}</p><p className="mt-0.5 text-[10px] text-slate-500">{account.balanceObservedAt ? formatDate(account.balanceObservedAt) : "À synchroniser"}</p></div></div>)}</div>}
                  </Card>
                  <Card className="min-w-0 overflow-hidden p-5"><SectionTitle title="Dernières opérations" subtitle="Opérations réellement importées" />
                    {data.transactions.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Aucune opération importée. Lance une synchronisation pour récupérer l'historique disponible.</p> : <div className="space-y-4">{data.transactions.slice(0, 8).map((transaction) => <div key={transaction.id} className="flex min-w-0 items-center gap-3 overflow-hidden"><div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${transaction.amount >= 0 ? "bg-emerald-400/10 text-emerald-300" : "bg-white/[0.05] text-slate-400"}`}>{transaction.amount >= 0 ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</div><div className="min-w-0 flex-1 overflow-hidden"><p className="max-w-full truncate text-xs font-medium text-slate-200" title={transaction.label}>{transaction.label}</p><p className="mt-0.5 truncate text-[10px] text-slate-500">{formatDate(transaction.date)} · {transaction.bank}</p></div><span className={`shrink-0 whitespace-nowrap text-xs font-semibold ${transaction.amount >= 0 ? "text-emerald-300" : "text-slate-300"}`}>{hidden ? "••••" : formatMoney(transaction.amount, transaction.currency)}</span></div>)}</div>}
                  </Card>
                </div>
              </>}

              {tab === "investments" && <Card className="p-5"><SectionTitle title="Tous mes comptes" subtitle="Données issues des connexions bancaires actives" action={<button onClick={() => setConnectOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950"><Plus size={14} />Ajouter</button>} />
                {data.accounts.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">Aucun compte disponible. Connecte une banque pour afficher tes comptes ici.</p> : <div className="grid gap-3 md:grid-cols-2">{data.accounts.map((account) => <div key={account.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.015] p-4"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300"><Landmark size={18} /></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-white">{account.name}</p><p className="mt-0.5 text-xs text-slate-500">{account.bank} · {account.type}</p></div><p className="text-base font-semibold text-white">{hidden ? "••••" : account.balance === null ? "—" : formatMoney(account.balance, account.currency)}</p></div>)}</div>}
                <div className="mt-6 border-t border-white/[0.06] pt-5"><SectionTitle title="Établissements connectés" />{data.connections.length === 0 ? <p className="text-sm text-slate-500">Aucune connexion active.</p> : data.connections.map((connection) => <div key={connection.id} className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-3 last:border-0"><div><p className="text-sm font-medium text-slate-200">{connection.institutionName}</p><p className="mt-1 text-[11px] text-slate-500">{connection.lastSyncedAt ? `Dernière synchronisation : ${formatDate(connection.lastSyncedAt)}` : "Jamais synchronisé"}</p></div><span className="text-xs text-emerald-300">Connecté</span></div>)}</div>
              </Card>}

              {tab === "budget" && <Card className="p-5"><SectionTitle title="Transactions bancaires" subtitle="Filtre les opérations importées depuis tes banques." />
                {data.transactions.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Aucune transaction disponible. Synchronise tes comptes pour importer les opérations.</p> : <>
                  <div className="mb-4 flex items-center justify-between gap-3"><span className="text-xs text-slate-500">Catégorie</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-lg border border-white/[0.09] bg-[#0c1118] px-3 py-2 text-xs text-slate-300 outline-none"><option>Toutes</option>{Array.from(new Set(data.transactions.map((transaction) => transaction.category))).map((category) => <option key={category}>{category}</option>)}</select></div>
                  <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-slate-600"><tr><th className="pb-3 font-medium">Opération</th><th className="pb-3 font-medium">Date</th><th className="pb-3 font-medium">Compte</th><th className="pb-3 text-right font-medium">Montant</th></tr></thead><tbody>{filteredTransactions.map((transaction) => <tr key={transaction.id} className="border-t border-white/[0.05]"><td className="py-3"><p className="font-medium text-slate-200">{transaction.label}</p><p className="mt-1 text-[10px] text-slate-600">{transaction.category}</p></td><td className="py-3 text-slate-500">{formatDate(transaction.date)}</td><td className="py-3 text-slate-500">{transaction.accountName}</td><td className={`py-3 text-right font-semibold ${transaction.amount >= 0 ? "text-emerald-300" : "text-slate-300"}`}>{hidden ? "••••" : formatMoney(transaction.amount, transaction.currency)}</td></tr>)}</tbody></table></div>
                </>}
              </Card>}
            </>}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-5 text-[10px] text-slate-600"><span>Northstar · Données bancaires synchronisées</span><span className="flex items-center gap-1"><ShieldCheck size={12} />{data.connections.length} banque(s) connectée(s)</span></div>
          </div>
        </div>
      </div>
      {connectOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setConnectOpen(false)}>
        <section role="dialog" aria-modal="true" aria-labelledby="connect-title" onClick={(event) => event.stopPropagation()} className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#10151d] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] p-5"><div><h2 id="connect-title" className="font-semibold text-white">Connecter une banque</h2><p className="mt-1 text-xs text-slate-500">Sélectionne ton établissement pour autoriser l'accès sécurisé.</p>{bankingEnvironment === "SANDBOX" && <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-amber-300">Mode Sandbox Enable Banking : les connexions réelles ne sont pas disponibles.</p>}</div><button onClick={() => setConnectOpen(false)} aria-label="Fermer" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={18} /></button></div>
          <div className="max-h-[60vh] space-y-2 overflow-y-auto p-4">
            {institutionsLoading && <p className="p-5 text-center text-sm text-slate-400">Chargement des établissements français…</p>}
            {!institutionsLoading && institutions.length === 0 && <p className="p-5 text-center text-sm text-slate-400">Aucun établissement disponible. Vérifie la configuration Enable Banking.</p>}
            {institutions.map((institution) => {
              const alreadyConnected = connectedNames.has(institution.name.toLocaleLowerCase("fr"));
              return <div key={institution.country + institution.name} className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] p-3">
                <span><span className="block text-sm font-medium text-slate-200">{institution.name}</span><span className="mt-1 block text-[11px] text-slate-500">{institution.country}{institution.bic ? " · " + institution.bic : ""}</span></span>
                {alreadyConnected ? <span className="rounded-lg bg-emerald-400/10 px-3 py-2 text-xs font-medium text-emerald-300">✓ Déjà connecté</span> : <button disabled={Boolean(connectingInstitution)} onClick={() => startBankConnection(institution)} className="text-xs text-emerald-300 disabled:opacity-50">{connectingInstitution === institution.name ? "Redirection…" : "Connecter"}</button>}
              </div>;
            })}
          </div>
          <p className="border-t border-white/[0.07] p-4 text-[11px] leading-relaxed text-slate-500">La connexion passe par la page sécurisée de ta banque. Northstar ne te demande jamais tes identifiants bancaires.</p>
        </section>
      </div>}
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/10 bg-[#18212b] px-4 py-3 text-xs text-white shadow-2xl">{toast}</div>}
    </main>
  );
}
