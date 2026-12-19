import "server-only";

import { SignJWT, importPKCS8 } from "jose";

const API_BASE_URL = "https://api.enablebanking.com";
const JWT_TTL_SECONDS = 60 * 60;

type EnableBankingConfig = {
  appId: string;
  privateKey: string;
};

export type AspspAuthMethod = {
  name: string;
  psu_type: "personal" | "business";
  approach?: string;
  hidden_method?: boolean;
  credentials?: Array<{
    name: string;
    title?: string;
    description?: string;
    required?: boolean;
    template?: string;
  }>;
};

export type Aspsp = {
  name: string;
  country: string;
  bic?: string;
  logo?: string;
  beta?: boolean;
  psu_types: Array<"personal" | "business">;
  auth_methods?: AspspAuthMethod[];
  maximum_consent_validity?: number;
  sandbox?: {
    users?: Array<Record<string, unknown>>;
  };
};

export type EnableBankingApplication = {
  environment: "SANDBOX" | "PRODUCTION";
  active: boolean;
  countries: string[];
  services: string[];
};

export type EnableBankingAccount = {
  uid: string;
  name?: string;
  details?: string;
  currency?: string;
  cash_account_type?: string;
  account_id?: Record<string, string>;
};

export type EnableBankingSession = {
  session_id: string;
  accounts: EnableBankingAccount[];
  access?: { valid_until?: string };
  aspsp?: { name: string; country: string };
};

export type EnableBankingTransaction = {
  entry_reference?: string;
  transaction_id?: string;
  booking_date?: string;
  value_date?: string;
  transaction_amount?: { amount: string; currency: string };
  credit_debit_indicator?: "CRDT" | "DBIT";
  remittance_information?: string[];
  creditor?: { name?: string };
  debtor?: { name?: string };
};

function getConfig(): EnableBankingConfig {
  const appId = process.env.ENABLE_BANKING_APP_ID;
  const privateKey = process.env.ENABLE_BANKING_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!appId || !privateKey) {
    throw new Error("Enable Banking is not configured. Set ENABLE_BANKING_APP_ID and ENABLE_BANKING_PRIVATE_KEY.");
  }

  return { appId, privateKey };
}

async function createApplicationJwt(): Promise<string> {
  const { appId, privateKey } = getConfig();
  const key = await importPKCS8(privateKey, "RS256");
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({})
    .setProtectedHeader({ alg: "RS256", typ: "JWT", kid: appId })
    .setIssuer("enablebanking.com")
    .setAudience("api.enablebanking.com")
    .setIssuedAt(now)
    .setExpirationTime(now + JWT_TTL_SECONDS)
    .sign(key);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const jwt = await createApplicationJwt();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${jwt}`);
  if (init.body) headers.set("Content-Type", "application/json");

  const response = await fetch(new URL(path, API_BASE_URL), {
    ...init,
    cache: "no-store",
    headers,
  });

  if (!response.ok) {
    // Do not include provider response bodies: they may contain personal financial data.
    throw new Error(`Enable Banking request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

export const enableBanking = {
  listAspsps(country: string, psuType: "personal" | "business" = "personal") {
    const params = new URLSearchParams({
      country,
      psu_type: psuType,
      service: "AIS",
    });
    return request<{ aspsps: Aspsp[] }>(`/aspsps?${params.toString()}`);
  },

  getApplication() {
    return request<EnableBankingApplication>("/application");
  },

  startAuthorization(input: {
    institution: Aspsp;
    redirectUrl: string;
    state: string;
    validUntil: string;
  }) {
    return request<{ url: string; authorization_id: string }>("/auth", {
      method: "POST",
      body: JSON.stringify({
        access: {
          valid_until: input.validUntil,
          balances: true,
          transactions: true,
        },
        aspsp: { name: input.institution.name, country: input.institution.country },
        state: input.state,
        redirect_url: input.redirectUrl,
        psu_type: "personal",
        language: "fr",
      }),
    });
  },

  completeAuthorization(code: string) {
    return request<EnableBankingSession>("/sessions", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  },

  getSession(sessionId: string) {
    return request<Record<string, unknown>>(`/sessions/${encodeURIComponent(sessionId)}`);
  },

  getBalances(accountUid: string) {
    return request<{ balances: Array<{ balance_amount: { amount: string; currency: string }; balance_type: string; reference_date?: string }> }>(
      `/accounts/${encodeURIComponent(accountUid)}/balances`,
    );
  },

  getTransactions(accountUid: string, dateFrom?: string, dateTo?: string) {
    const params = new URLSearchParams();
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);
    const suffix = params.size ? `?${params.toString()}` : "";
    return request<{ transactions: EnableBankingTransaction[] }>(
      `/accounts/${encodeURIComponent(accountUid)}/transactions${suffix}`,
    );
  },
};

export function isEnableBankingConfigured(): boolean {
  return Boolean(process.env.ENABLE_BANKING_APP_ID && process.env.ENABLE_BANKING_PRIVATE_KEY);
}
