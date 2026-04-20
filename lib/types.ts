export type UserRole = "super_admin" | "admin" | "staff";
export type DocumentStatus = "draft" | "sent" | "paid" | "received" | "cancelled";
export type ClientStatus = "trial" | "active" | "suspended";

export interface BusinessInfo {
  name: string;
  company: string;
  address: string;
  gstin: string;
  email: string;
  phone: string;
}

export interface ClientInfo {
  name: string;
  company: string;
  address: string;
  gstin: string;
  email: string;
  phone: string;
}

export interface LineItem {
  id: string;
  description: string;
  hsnSac: string;
  quantity: number;
  rate: number;
  per: string;
  gst: number;
  amount: number;
}

export interface InvoiceTotals {
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  round_off: number;
  total: number;
}

export interface SessionUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  clientId: number | null;
  companyId: number | null;
  branchId: number | null;
}

export interface CompanyRecord {
  id: number;
  clientId: number;
  name: string;
  gstin: string;
  email: string;
  phone: string;
  address: string;
}

export interface BranchRecord {
  id: number;
  companyId: number;
  name: string;
  code: string;
  address: string;
  email: string;
  phone: string;
  isDefault: boolean;
}

export interface UserRecord {
  id: number;
  clientId: number | null;
  companyId: number | null;
  branchId: number | null;
  fullName: string;
  email: string;
  role: UserRole;
  status: "active" | "inactive";
}

export interface InvoiceRecord {
  id: number;
  companyId: number;
  branchId: number | null;
  createdBy: number;
  invoiceNumber: string;
  invoiceDate: string;
  status: DocumentStatus;
  business: BusinessInfo;
  client: ClientInfo;
  items: LineItem[];
  totals: InvoiceTotals;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRecord {
  id: number;
  companyId: number;
  branchId: number | null;
  createdBy: number;
  purchaseNumber: string;
  purchaseDate: string;
  status: DocumentStatus;
  business: BusinessInfo;
  vendor: ClientInfo;
  items: LineItem[];
  totals: InvoiceTotals;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportSummary {
  invoiceCount: number;
  purchaseCount: number;
  totalSales: number;
  totalPurchases: number;
  totalTaxCollected: number;
  totalTaxPaid: number;
  netTaxPosition: number;
}

export interface ClientAccount {
  id: number;
  clientName: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  status: ClientStatus;
  companyId: number | null;
  companyName: string;
  companyGstin: string;
}

export interface SubscriptionRecord {
  id: number;
  clientId: number;
  planName: string;
  status: ClientStatus;
  startDate: string;
  endDate: string;
  userLimit: number;
  branchLimit: number;
}

export interface BootstrapPayload {
  currentUser: SessionUser;
  selectedCompanyId: number | null;
  selectedBranchId: number | null;
  companies: CompanyRecord[];
  branches: BranchRecord[];
  users: UserRecord[];
  invoices: InvoiceRecord[];
  purchases: PurchaseRecord[];
  reports: ReportSummary;
  clients: ClientAccount[];
  subscriptions: SubscriptionRecord[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface InvoiceSavePayload {
  id?: number;
  companyId: number;
  branchId: number | null;
  invoiceNumber: string;
  invoiceDate: string;
  status: DocumentStatus;
  business: BusinessInfo;
  client: ClientInfo;
  items: LineItem[];
  notes: string;
}

export interface PurchaseSavePayload {
  id?: number;
  companyId: number;
  branchId: number | null;
  purchaseNumber: string;
  purchaseDate: string;
  status: DocumentStatus;
  business: BusinessInfo;
  vendor: ClientInfo;
  items: LineItem[];
  notes: string;
}

export interface BranchSavePayload {
  id?: number;
  companyId: number;
  name: string;
  code: string;
  address: string;
  email: string;
  phone: string;
  isDefault: boolean;
}

export interface UserSavePayload {
  id?: number;
  companyId: number;
  branchId: number | null;
  fullName: string;
  email: string;
  role: Extract<UserRole, "admin" | "staff">;
  status: "active" | "inactive";
  password?: string;
}

export interface CompanySavePayload {
  id: number;
  name: string;
  gstin: string;
  email: string;
  phone: string;
  address: string;
}

export interface ClientSavePayload {
  id?: number;
  clientName: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  status: ClientStatus;
  companyName: string;
  companyGstin: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  adminName: string;
  adminEmail: string;
  adminPassword?: string;
}

export interface SubscriptionSavePayload {
  id?: number;
  clientId: number;
  planName: string;
  status: ClientStatus;
  startDate: string;
  endDate: string;
  userLimit: number;
  branchLimit: number;
}
