import type {
  BootstrapPayload,
  BranchSavePayload,
  ClientSavePayload,
  CompanySavePayload,
  InvoiceSavePayload,
  LoginPayload,
  PurchaseSavePayload,
  SessionUser,
  SubscriptionSavePayload,
  UserSavePayload,
} from "@/lib/types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!response.ok) {
    const errorPayload = await response
      .json()
      .catch(() => ({ message: "Request failed" }));
    throw new Error(errorPayload.message || "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  login(payload: LoginPayload) {
    return request<{ user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return request<void>("/api/auth/logout", {
      method: "POST",
    });
  },
  me() {
    return request<{ user: SessionUser }>("/api/auth/me");
  },
  bootstrap(companyId?: number | null, branchId?: number | null) {
    const params = new URLSearchParams();
    if (companyId) params.set("companyId", String(companyId));
    if (branchId) params.set("branchId", String(branchId));
    const suffix = params.toString() ? `?${params.toString()}` : "";
    return request<BootstrapPayload>(`/api/bootstrap${suffix}`);
  },
  saveInvoice(payload: InvoiceSavePayload) {
    return request<void>("/api/invoices", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  savePurchase(payload: PurchaseSavePayload) {
    return request<void>("/api/purchases", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  saveBranch(payload: BranchSavePayload) {
    return request<void>("/api/admin/branches", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  saveUser(payload: UserSavePayload) {
    return request<void>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  saveCompany(payload: CompanySavePayload) {
    return request<void>("/api/admin/company", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  saveClient(payload: ClientSavePayload) {
    return request<void>("/api/super-admin/clients", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  saveSubscription(payload: SubscriptionSavePayload) {
    return request<void>("/api/super-admin/subscriptions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
