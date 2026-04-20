"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  BranchRecord,
  BranchSavePayload,
  CompanyRecord,
  CompanySavePayload,
  UserRecord,
  UserSavePayload,
} from "@/lib/types";

interface AdminModuleProps {
  company: CompanyRecord | null;
  branches: BranchRecord[];
  users: UserRecord[];
  onSaveCompany: (payload: CompanySavePayload) => Promise<void>;
  onSaveBranch: (payload: BranchSavePayload) => Promise<void>;
  onSaveUser: (payload: UserSavePayload) => Promise<void>;
}

export default function AdminModule({
  company,
  branches,
  users,
  onSaveCompany,
  onSaveBranch,
  onSaveUser,
}: AdminModuleProps) {
  const companyDraft = useMemo(
    () => ({
      id: company?.id || 0,
      name: company?.name || "",
      gstin: company?.gstin || "",
      email: company?.email || "",
      phone: company?.phone || "",
      address: company?.address || "",
    }),
    [company]
  );

  const [companyForm, setCompanyForm] = useState(companyDraft);
  const [branchDraft, setBranchDraft] = useState<BranchSavePayload>({
    companyId: company?.id || 0,
    name: "",
    code: "",
    address: "",
    email: "",
    phone: "",
    isDefault: false,
  });
  const [userDraft, setUserDraft] = useState<UserSavePayload>({
    companyId: company?.id || 0,
    branchId: null,
    fullName: "",
    email: "",
    role: "staff",
    status: "active",
    password: "Admin@123",
  });

  useEffect(() => {
    setCompanyForm(companyDraft);
    setBranchDraft((current) => ({
      ...current,
      companyId: company?.id || 0,
    }));
    setUserDraft((current) => ({
      ...current,
      companyId: company?.id || 0,
    }));
  }, [company?.id, companyDraft]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-900">
          Company Administration
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage company profile, branches, and staff access for the current
          tenant.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="notion-style">
          <h3 className="notion-header">Company Profile</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              className="form-input"
              value={companyForm.name}
              onChange={(event) =>
                setCompanyForm({ ...companyForm, name: event.target.value })
              }
            />
            <input
              className="form-input"
              value={companyForm.gstin}
              onChange={(event) =>
                setCompanyForm({ ...companyForm, gstin: event.target.value })
              }
            />
            <input
              className="form-input"
              value={companyForm.email}
              onChange={(event) =>
                setCompanyForm({ ...companyForm, email: event.target.value })
              }
            />
            <input
              className="form-input"
              value={companyForm.phone}
              onChange={(event) =>
                setCompanyForm({ ...companyForm, phone: event.target.value })
              }
            />
            <textarea
              className="form-input min-h-24 sm:col-span-2"
              value={companyForm.address}
              onChange={(event) =>
                setCompanyForm({ ...companyForm, address: event.target.value })
              }
            />
          </div>
          {company ? (
            <button
              className="btn btn-primary mt-4"
              onClick={() =>
                onSaveCompany({
                  id: company.id,
                  name: companyForm.name,
                  gstin: companyForm.gstin,
                  email: companyForm.email,
                  phone: companyForm.phone,
                  address: companyForm.address,
                })
              }
            >
              Save Company
            </button>
          ) : null}
        </section>

        <section className="notion-style">
          <h3 className="notion-header">Add Branch</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              className="form-input"
              placeholder="Branch name"
              value={branchDraft.name}
              onChange={(event) =>
                setBranchDraft({ ...branchDraft, name: event.target.value })
              }
            />
            <input
              className="form-input"
              placeholder="Branch code"
              value={branchDraft.code}
              onChange={(event) =>
                setBranchDraft({ ...branchDraft, code: event.target.value })
              }
            />
            <input
              className="form-input"
              placeholder="Email"
              value={branchDraft.email}
              onChange={(event) =>
                setBranchDraft({ ...branchDraft, email: event.target.value })
              }
            />
            <input
              className="form-input"
              placeholder="Phone"
              value={branchDraft.phone}
              onChange={(event) =>
                setBranchDraft({ ...branchDraft, phone: event.target.value })
              }
            />
            <textarea
              className="form-input min-h-24 sm:col-span-2"
              placeholder="Address"
              value={branchDraft.address}
              onChange={(event) =>
                setBranchDraft({ ...branchDraft, address: event.target.value })
              }
            />
          </div>
          <button
            className="btn btn-primary mt-4"
            onClick={async () => {
              await onSaveBranch({
                ...branchDraft,
                companyId: company?.id || branchDraft.companyId,
              });
              setBranchDraft({
                companyId: company?.id || 0,
                name: "",
                code: "",
                address: "",
                email: "",
                phone: "",
                isDefault: false,
              });
            }}
          >
            Save Branch
          </button>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Branches</h3>
            <span className="text-sm text-gray-500">
              {branches.length} branches
            </span>
          </div>
          <div className="space-y-3">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3"
              >
                <div className="font-semibold text-gray-900">{branch.name}</div>
                <div className="text-sm text-gray-500">
                  {branch.code} / {branch.email || "No email"} /{" "}
                  {branch.phone || "No phone"}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="notion-style">
          <h3 className="notion-header">Add Staff User</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              className="form-input"
              placeholder="Full name"
              value={userDraft.fullName}
              onChange={(event) =>
                setUserDraft({ ...userDraft, fullName: event.target.value })
              }
            />
            <input
              className="form-input"
              placeholder="Email"
              value={userDraft.email}
              onChange={(event) =>
                setUserDraft({ ...userDraft, email: event.target.value })
              }
            />
            <select
              className="form-input"
              value={userDraft.role}
              onChange={(event) =>
                setUserDraft({
                  ...userDraft,
                  role: event.target.value as UserSavePayload["role"],
                })
              }
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
            <select
              className="form-input"
              value={userDraft.branchId || ""}
              onChange={(event) =>
                setUserDraft({
                  ...userDraft,
                  branchId: event.target.value ? Number(event.target.value) : null,
                })
              }
            >
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
            <input
              className="form-input sm:col-span-2"
              type="password"
              placeholder="Password"
              value={userDraft.password}
              onChange={(event) =>
                setUserDraft({ ...userDraft, password: event.target.value })
              }
            />
          </div>
          <button
            className="btn btn-primary mt-4"
            onClick={async () => {
              await onSaveUser({
                ...userDraft,
                companyId: company?.id || userDraft.companyId,
              });
              setUserDraft({
                companyId: company?.id || 0,
                branchId: null,
                fullName: "",
                email: "",
                role: "staff",
                status: "active",
                password: "Admin@123",
              });
            }}
          >
            Save User
          </button>

          <div className="mt-6 space-y-3">
            {users.map((user) => (
              <div
                key={user.id}
                className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3"
              >
                <div className="font-semibold text-gray-900">{user.fullName}</div>
                <div className="text-sm text-gray-500">
                  {user.email} / {user.role} / {user.status}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
