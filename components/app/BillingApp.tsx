"use client";

import { useEffect, useMemo, useState } from "react";
import LoginCard from "@/components/app/LoginCard";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import OverviewModule from "@/components/modules/OverviewModule";
import InvoicesModule from "@/components/modules/InvoicesModule";
import PurchasesModule from "@/components/modules/PurchasesModule";
import ReportsModule from "@/components/modules/ReportsModule";
import AdminModule from "@/components/modules/AdminModule";
import SuperAdminModule from "@/components/modules/SuperAdminModule";
import { apiClient } from "@/lib/api-client";
import type {
  BootstrapPayload,
  BranchSavePayload,
  ClientSavePayload,
  CompanySavePayload,
  InvoiceSavePayload,
  PurchaseSavePayload,
  SubscriptionSavePayload,
  UserSavePayload,
} from "@/lib/types";

type ModuleKey =
  | "overview"
  | "invoices"
  | "purchases"
  | "reports"
  | "admin"
  | "super_admin";

export default function BillingApp() {
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleKey>("overview");
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const loadBootstrap = async (companyId?: number | null, branchId?: number | null) => {
    setLoading(true);
    try {
      const payload = await apiClient.bootstrap(companyId, branchId);
      setBootstrap(payload);
      setError(null);
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : "Unable to load data";
      setError(message);
    } finally {
      setLoading(false);
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    apiClient
      .me()
      .then(() => loadBootstrap())
      .catch(() => {
        setBootstrap(null);
        setLoading(false);
        setAuthChecked(true);
      });
  }, []);

  const modules = useMemo(() => {
    const role = bootstrap?.currentUser.role;
    const base = [
      {
        key: "overview",
        label: "Overview",
        description: "Sales, purchase, and tax snapshot",
      },
      {
        key: "invoices",
        label: "Invoices",
        description: "Create and manage GST sales invoices",
      },
      {
        key: "purchases",
        label: "Purchases",
        description: "Track vendor bills and GST inputs",
      },
      {
        key: "reports",
        label: "Reports",
        description: "MVP operational and tax reporting",
      },
    ];

    if (role === "admin" || role === "super_admin") {
      base.push({
        key: "admin",
        label: "Admin",
        description: "Company, branch, and staff controls",
      });
    }

    if (role === "super_admin") {
      base.push({
        key: "super_admin",
        label: "Super Admin",
        description: "Client and subscription management",
      });
    }

    return base as { key: ModuleKey; label: string; description: string }[];
  }, [bootstrap?.currentUser.role]);

  useEffect(() => {
    if (!modules.some((module) => module.key === activeModule)) {
      setActiveModule(modules[0]?.key || "overview");
    }
  }, [activeModule, modules]);

  if (!authChecked || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="rounded-2xl border border-gray-200 bg-white px-8 py-6 text-sm text-gray-500 shadow-sm">
          Loading workspace...
        </div>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <LoginCard
        loading={loginLoading}
        error={error}
        onSubmit={async (payload) => {
          setLoginLoading(true);
          try {
            await apiClient.login(payload);
            await loadBootstrap();
          } catch (loginError) {
            setError(
              loginError instanceof Error
                ? loginError.message
                : "Login failed"
            );
          } finally {
            setLoginLoading(false);
          }
        }}
      />
    );
  }

  const selectedCompany =
    bootstrap.companies.find(
      (company) => company.id === bootstrap.selectedCompanyId
    ) || null;
  const selectedBranch =
    bootstrap.branches.find((branch) => branch.id === bootstrap.selectedBranchId) ||
    null;

  const refresh = async () => {
    await loadBootstrap(bootstrap.selectedCompanyId, bootstrap.selectedBranchId);
  };

  const renderModule = () => {
    switch (activeModule) {
      case "overview":
        return (
          <OverviewModule
            reports={bootstrap.reports}
            invoices={bootstrap.invoices}
            purchases={bootstrap.purchases}
          />
        );
      case "invoices":
        return (
          <InvoicesModule
            invoices={bootstrap.invoices}
            company={selectedCompany}
            branch={selectedBranch}
            onSave={async (payload: InvoiceSavePayload) => {
              await apiClient.saveInvoice(payload);
              await refresh();
            }}
          />
        );
      case "purchases":
        return (
          <PurchasesModule
            purchases={bootstrap.purchases}
            company={selectedCompany}
            branch={selectedBranch}
            onSave={async (payload: PurchaseSavePayload) => {
              await apiClient.savePurchase(payload);
              await refresh();
            }}
          />
        );
      case "reports":
        return (
          <ReportsModule
            reports={bootstrap.reports}
            invoices={bootstrap.invoices}
            purchases={bootstrap.purchases}
          />
        );
      case "admin":
        return (
          <AdminModule
            company={selectedCompany}
            branches={bootstrap.branches}
            users={bootstrap.users}
            onSaveCompany={async (payload: CompanySavePayload) => {
              await apiClient.saveCompany(payload);
              await refresh();
            }}
            onSaveBranch={async (payload: BranchSavePayload) => {
              await apiClient.saveBranch(payload);
              await refresh();
            }}
            onSaveUser={async (payload: UserSavePayload) => {
              await apiClient.saveUser(payload);
              await refresh();
            }}
          />
        );
      case "super_admin":
        return (
          <SuperAdminModule
            clients={bootstrap.clients}
            subscriptions={bootstrap.subscriptions}
            onSaveClient={async (payload: ClientSavePayload) => {
              await apiClient.saveClient(payload);
              await refresh();
            }}
            onSaveSubscription={async (payload: SubscriptionSavePayload) => {
              await apiClient.saveSubscription(payload);
              await refresh();
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        currentUser={bootstrap.currentUser}
        companies={bootstrap.companies}
        branches={bootstrap.branches}
        selectedCompanyId={bootstrap.selectedCompanyId}
        selectedBranchId={bootstrap.selectedBranchId}
        onCompanyChange={(companyId) => loadBootstrap(companyId, null)}
        onBranchChange={(branchId) =>
          loadBootstrap(bootstrap.selectedCompanyId, branchId)
        }
        onLogout={async () => {
          await apiClient.logout();
          setBootstrap(null);
        }}
      />

      <main className="mx-auto grid max-w-7xl gap-6 px-3 py-6 sm:px-4 lg:grid-cols-[260px_1fr] lg:px-8">
        <Sidebar
          modules={modules}
          activeModule={activeModule}
          onChange={(moduleKey) => setActiveModule(moduleKey as ModuleKey)}
        />
        <div className="space-y-6">
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          {renderModule()}
        </div>
      </main>
    </div>
  );
}
