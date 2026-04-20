require("dotenv").config();

const express = require("express");
const next = require("next");
const cookieParser = require("cookie-parser");
const { initDatabase, query, withTransaction } = require("./server/db");
const {
  clearAuthCookie,
  comparePassword,
  hashPassword,
  requireAuth,
  requireRole,
  setAuthCookie,
  signToken,
} = require("./server/auth");

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const nextApp = next({ dev, hostname, port });
const handle = nextApp.getRequestHandler();

function safeJsonParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function normalizeItems(items = []) {
  return items.map((item, index) => ({
    id: item.id || `${Date.now()}-${index}`,
    description: item.description || "",
    hsnSac: item.hsnSac || "",
    quantity: Number(item.quantity || 0),
    rate: Number(item.rate || 0),
    per: item.per || "NOS",
    gst: Number(item.gst || 0),
    amount: Number(item.quantity || 0) * Number(item.rate || 0),
  }));
}

function calculateTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const totalTax = items.reduce(
    (sum, item) => sum + (item.amount * Number(item.gst || 0)) / 100,
    0
  );
  const cgst = totalTax / 2;
  const sgst = totalTax / 2;
  const igst = 0;
  let total = subtotal + cgst + sgst;
  const round_off = Math.round(total) - total;
  total = Math.round(total);

  return { subtotal, cgst, sgst, igst, round_off, total };
}

function mapUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    clientId: row.client_id,
    companyId: row.company_id,
    branchId: row.branch_id,
  };
}

function mapCompany(row) {
  return {
    id: row.id,
    clientId: row.client_id,
    name: row.name,
    gstin: row.gstin || "",
    email: row.email || "",
    phone: row.phone || "",
    address: row.address || "",
  };
}

function mapBranch(row) {
  return {
    id: row.id,
    companyId: row.company_id,
    name: row.name,
    code: row.code || "",
    address: row.address || "",
    email: row.email || "",
    phone: row.phone || "",
    isDefault: Boolean(row.is_default),
  };
}

function mapUserRecord(row) {
  return {
    id: row.id,
    clientId: row.client_id,
    companyId: row.company_id,
    branchId: row.branch_id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    status: row.status,
  };
}

function mapInvoice(row) {
  return {
    id: row.id,
    companyId: row.company_id,
    branchId: row.branch_id,
    createdBy: row.created_by,
    invoiceNumber: row.invoice_number,
    invoiceDate: row.invoice_date,
    status: row.status,
    business: safeJsonParse(row.business_json, {}),
    client: safeJsonParse(row.client_json, {}),
    items: safeJsonParse(row.items_json, []),
    totals: {
      subtotal: Number(row.subtotal),
      cgst: Number(row.cgst),
      sgst: Number(row.sgst),
      igst: Number(row.igst),
      round_off: Number(row.round_off),
      total: Number(row.total),
    },
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPurchase(row) {
  return {
    id: row.id,
    companyId: row.company_id,
    branchId: row.branch_id,
    createdBy: row.created_by,
    purchaseNumber: row.purchase_number,
    purchaseDate: row.purchase_date,
    status: row.status,
    business: safeJsonParse(row.business_json, {}),
    vendor: safeJsonParse(row.vendor_json, {}),
    items: safeJsonParse(row.items_json, []),
    totals: {
      subtotal: Number(row.subtotal),
      cgst: Number(row.cgst),
      sgst: Number(row.sgst),
      igst: Number(row.igst),
      round_off: Number(row.round_off),
      total: Number(row.total),
    },
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function getUserById(userId) {
  const rows = await query("SELECT * FROM users WHERE id = ? LIMIT 1", [userId]);
  return rows[0] || null;
}

async function getAccessibleCompanies(user) {
  if (user.role === "super_admin") {
    const rows = await query("SELECT * FROM companies ORDER BY name ASC");
    return rows.map(mapCompany);
  }

  if (user.company_id) {
    const rows = await query("SELECT * FROM companies WHERE id = ? LIMIT 1", [
      user.company_id,
    ]);
    return rows.map(mapCompany);
  }

  const rows = await query(
    "SELECT * FROM companies WHERE client_id = ? ORDER BY name ASC",
    [user.client_id]
  );
  return rows.map(mapCompany);
}

async function getAccessibleBranches(user, companyId) {
  if (!companyId) return [];

  if (user.role === "staff" && user.branch_id) {
    const rows = await query(
      "SELECT * FROM branches WHERE company_id = ? AND id = ? ORDER BY name ASC",
      [companyId, user.branch_id]
    );
    return rows.map(mapBranch);
  }

  const rows = await query(
    "SELECT * FROM branches WHERE company_id = ? ORDER BY is_default DESC, name ASC",
    [companyId]
  );
  return rows.map(mapBranch);
}

function ensureScopedCompany(companies, companyId) {
  const allowed = companies.find((company) => company.id === Number(companyId));
  if (!allowed) {
    const error = new Error("Invalid company scope");
    error.status = 403;
    throw error;
  }
  return allowed;
}

function ensureScopedBranch(branches, branchId) {
  if (!branchId) return null;
  const allowed = branches.find((branch) => branch.id === Number(branchId));
  if (!allowed) {
    const error = new Error("Invalid branch scope");
    error.status = 403;
    throw error;
  }
  return allowed;
}

async function buildBootstrap(currentUser, requestedCompanyId, requestedBranchId) {
  const companies = await getAccessibleCompanies(currentUser);
  const selectedCompany =
    companies.find((company) => company.id === Number(requestedCompanyId)) ||
    companies.find((company) => company.id === currentUser.company_id) ||
    companies[0] ||
    null;

  const branches = await getAccessibleBranches(
    currentUser,
    selectedCompany ? selectedCompany.id : null
  );
  const selectedBranch =
    (currentUser.role === "staff" && currentUser.branch_id
      ? branches.find((branch) => branch.id === currentUser.branch_id)
      : branches.find((branch) => branch.id === Number(requestedBranchId))) || null;

  const users =
    currentUser.role === "admin" || currentUser.role === "super_admin"
      ? (
          await query(
            "SELECT id, client_id, company_id, branch_id, full_name, email, role, status FROM users WHERE company_id = ? ORDER BY full_name ASC",
            [selectedCompany ? selectedCompany.id : 0]
          )
        ).map(mapUserRecord)
      : [];

  const invoiceRows = selectedCompany
    ? await query(
        `SELECT * FROM invoices
         WHERE company_id = ? ${selectedBranch ? "AND branch_id = ?" : ""}
         ORDER BY invoice_date DESC, id DESC
         LIMIT 100`,
        selectedBranch
          ? [selectedCompany.id, selectedBranch.id]
          : [selectedCompany.id]
      )
    : [];

  const purchaseRows = selectedCompany
    ? await query(
        `SELECT * FROM purchases
         WHERE company_id = ? ${selectedBranch ? "AND branch_id = ?" : ""}
         ORDER BY purchase_date DESC, id DESC
         LIMIT 100`,
        selectedBranch
          ? [selectedCompany.id, selectedBranch.id]
          : [selectedCompany.id]
      )
    : [];

  const invoiceReportRows = selectedCompany
    ? await query(
        `SELECT
          COUNT(*) AS invoice_count,
          COALESCE(SUM(total), 0) AS total_sales,
          COALESCE(SUM(cgst + sgst + igst), 0) AS total_tax_collected
         FROM invoices
         WHERE company_id = ? ${selectedBranch ? "AND branch_id = ?" : ""}`,
        selectedBranch
          ? [selectedCompany.id, selectedBranch.id]
          : [selectedCompany.id]
      )
    : [{ invoice_count: 0, total_sales: 0, total_tax_collected: 0 }];

  const purchaseReportRows = selectedCompany
    ? await query(
        `SELECT
          COUNT(*) AS purchase_count,
          COALESCE(SUM(total), 0) AS total_purchases,
          COALESCE(SUM(cgst + sgst + igst), 0) AS total_tax_paid
         FROM purchases
         WHERE company_id = ? ${selectedBranch ? "AND branch_id = ?" : ""}`,
        selectedBranch
          ? [selectedCompany.id, selectedBranch.id]
          : [selectedCompany.id]
      )
    : [{ purchase_count: 0, total_purchases: 0, total_tax_paid: 0 }];

  const invoiceMetrics = invoiceReportRows[0];
  const purchaseMetrics = purchaseReportRows[0];

  const clients =
    currentUser.role === "super_admin"
      ? await query(
          `SELECT
            c.id,
            c.client_name,
            c.contact_name,
            c.contact_email,
            c.phone,
            c.status,
            co.id AS company_id,
            co.name AS company_name,
            co.gstin AS company_gstin
          FROM clients c
          LEFT JOIN companies co ON co.client_id = c.id
          ORDER BY c.client_name ASC`
        )
      : [];

  const subscriptions =
    currentUser.role === "super_admin"
      ? await query(
          "SELECT * FROM subscriptions ORDER BY created_at DESC"
        )
      : [];

  return {
    currentUser: mapUser(currentUser),
    selectedCompanyId: selectedCompany ? selectedCompany.id : null,
    selectedBranchId: selectedBranch ? selectedBranch.id : null,
    companies,
    branches,
    users,
    invoices: invoiceRows.map(mapInvoice),
    purchases: purchaseRows.map(mapPurchase),
    reports: {
      invoiceCount: Number(invoiceMetrics.invoice_count || 0),
      purchaseCount: Number(purchaseMetrics.purchase_count || 0),
      totalSales: Number(invoiceMetrics.total_sales || 0),
      totalPurchases: Number(purchaseMetrics.total_purchases || 0),
      totalTaxCollected: Number(invoiceMetrics.total_tax_collected || 0),
      totalTaxPaid: Number(purchaseMetrics.total_tax_paid || 0),
      netTaxPosition:
        Number(invoiceMetrics.total_tax_collected || 0) -
        Number(purchaseMetrics.total_tax_paid || 0),
    },
    clients: clients.map((row) => ({
      id: row.id,
      clientName: row.client_name,
      contactName: row.contact_name,
      contactEmail: row.contact_email,
      phone: row.phone || "",
      status: row.status,
      companyId: row.company_id || null,
      companyName: row.company_name || "",
      companyGstin: row.company_gstin || "",
    })),
    subscriptions: subscriptions.map((row) => ({
      id: row.id,
      clientId: row.client_id,
      planName: row.plan_name,
      status: row.status,
      startDate: row.start_date,
      endDate: row.end_date,
      userLimit: row.user_limit,
      branchLimit: row.branch_limit,
    })),
  };
}

async function seedDemoData() {
  const clientRows = await query("SELECT COUNT(*) AS count FROM clients");
  const userRows = await query("SELECT COUNT(*) AS count FROM users");

  if (Number(clientRows[0].count) === 0) {
    await withTransaction(async (connection) => {
      const [clientResult] = await connection.execute(
        `INSERT INTO clients (client_name, contact_name, contact_email, phone, status)
         VALUES (?, ?, ?, ?, ?)`,
        [
          "BillForge Demo Client",
          "Aditi Kumar",
          "contact@billforge.local",
          "9876543210",
          "active",
        ]
      );
      const clientId = clientResult.insertId;

      const [companyResult] = await connection.execute(
        `INSERT INTO companies (client_id, name, gstin, email, phone, address)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          clientId,
          "BillForge Demo Business",
          "24ABCDE1234F1Z5",
          "accounts@billforge.local",
          "9876543210",
          "123 Business Park, Ashram Road, Ahmedabad, Gujarat 380009",
        ]
      );
      const companyId = companyResult.insertId;

      const [branchResult] = await connection.execute(
        `INSERT INTO branches (company_id, name, code, address, email, phone, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          companyId,
          "Head Office",
          "HO",
          "123 Business Park, Ashram Road, Ahmedabad, Gujarat 380009",
          "ho@billforge.local",
          "9876543210",
          1,
        ]
      );
      const branchId = branchResult.insertId;

      await connection.execute(
        `INSERT INTO branches (company_id, name, code, address, email, phone, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          companyId,
          "Jaipur Branch",
          "JPR",
          "45 Market Road, Jaipur, Rajasthan 302001",
          "jaipur@billforge.local",
          "9123456780",
          0,
        ]
      );

      await connection.execute(
        `INSERT INTO subscriptions (client_id, plan_name, status, start_date, end_date, user_limit, branch_limit)
         VALUES (?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), ?, ?)`,
        [clientId, "Starter", "active", 10, 3]
      );

      const adminHash = await hashPassword("Admin@123");

      await connection.execute(
        `INSERT INTO users (client_id, company_id, branch_id, full_name, email, password_hash, role, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          null,
          null,
          null,
          "BillForge Super Admin",
          "superadmin@billforge.local",
          adminHash,
          "super_admin",
          "active",
        ]
      );

      await connection.execute(
        `INSERT INTO users (client_id, company_id, branch_id, full_name, email, password_hash, role, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clientId,
          companyId,
          null,
          "Demo Company Admin",
          "admin@billforge.local",
          adminHash,
          "admin",
          "active",
        ]
      );

      const [staffResult] = await connection.execute(
        `INSERT INTO users (client_id, company_id, branch_id, full_name, email, password_hash, role, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clientId,
          companyId,
          branchId,
          "Demo Branch Staff",
          "staff@billforge.local",
          adminHash,
          "staff",
          "active",
        ]
      );

      const invoiceItems = normalizeItems([
        {
          description: "Premium plumbing fittings",
          hsnSac: "8481",
          quantity: 12,
          rate: 850,
          per: "NOS",
          gst: 18,
        },
      ]);
      const invoiceTotals = calculateTotals(invoiceItems);
      const business = {
        name: "BillForge Demo Business",
        company: "BillForge Demo Business",
        address: "123 Business Park, Ashram Road, Ahmedabad, Gujarat 380009",
        gstin: "24ABCDE1234F1Z5",
        email: "accounts@billforge.local",
        phone: "9876543210",
      };
      const client = {
        name: "Acme Retail Pvt Ltd",
        company: "Acme Retail Pvt Ltd",
        address: "45 Market Road, Jaipur, Rajasthan 302001",
        gstin: "08AACCA1234B1Z2",
        email: "accounts@acme.local",
        phone: "9123456780",
      };

      await connection.execute(
        `INSERT INTO invoices
        (company_id, branch_id, created_by, invoice_number, invoice_date, status, client_name, client_company, client_email, client_phone, client_address, client_gstin, business_json, client_json, items_json, notes, subtotal, cgst, sgst, igst, round_off, total)
        VALUES (?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          companyId,
          branchId,
          staffResult.insertId,
          "INV-1001",
          "draft",
          client.name,
          client.company,
          client.email,
          client.phone,
          client.address,
          client.gstin,
          JSON.stringify(business),
          JSON.stringify(client),
          JSON.stringify(invoiceItems),
          "Seed invoice for MVP preview",
          invoiceTotals.subtotal,
          invoiceTotals.cgst,
          invoiceTotals.sgst,
          invoiceTotals.igst,
          invoiceTotals.round_off,
          invoiceTotals.total,
        ]
      );

      const purchaseItems = normalizeItems([
        {
          description: "PVC Pipe Inventory",
          hsnSac: "3917",
          quantity: 25,
          rate: 220,
          per: "NOS",
          gst: 18,
        },
      ]);
      const purchaseTotals = calculateTotals(purchaseItems);
      const vendor = {
        name: "Mohan Suppliers",
        company: "Mohan Suppliers",
        address: "77 Industrial Area, Jaipur, Rajasthan 302012",
        gstin: "08AAFCM4567Q1Z4",
        email: "sales@mohansuppliers.local",
        phone: "9988776655",
      };

      await connection.execute(
        `INSERT INTO purchases
        (company_id, branch_id, created_by, purchase_number, purchase_date, status, vendor_name, vendor_company, vendor_email, vendor_phone, vendor_address, vendor_gstin, business_json, vendor_json, items_json, notes, subtotal, cgst, sgst, igst, round_off, total)
        VALUES (?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          companyId,
          branchId,
          staffResult.insertId,
          "PUR-1001",
          "received",
          vendor.name,
          vendor.company,
          vendor.email,
          vendor.phone,
          vendor.address,
          vendor.gstin,
          JSON.stringify(business),
          JSON.stringify(vendor),
          JSON.stringify(purchaseItems),
          "Seed purchase for MVP preview",
          purchaseTotals.subtotal,
          purchaseTotals.cgst,
          purchaseTotals.sgst,
          purchaseTotals.igst,
          purchaseTotals.round_off,
          purchaseTotals.total,
        ]
      );
    });
  } else if (Number(userRows[0].count) === 0) {
    const adminHash = await hashPassword("Admin@123");
    await query(
      `INSERT INTO users (full_name, email, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?)`,
      [
        "BillForge Super Admin",
        "superadmin@billforge.local",
        adminHash,
        "super_admin",
        "active",
      ]
    );
  }
}

nextApp.prepare().then(async () => {
  await initDatabase();
  await seedDemoData();

  const app = express();
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  app.post("/api/auth/login", async (request, response) => {
    try {
      const { email, password } = request.body || {};
      const rows = await query("SELECT * FROM users WHERE email = ? LIMIT 1", [
        email,
      ]);
      const user = rows[0];

      if (!user || user.status !== "active") {
        return response.status(401).json({ message: "Invalid credentials" });
      }

      const passwordMatches = await comparePassword(password, user.password_hash);
      if (!passwordMatches) {
        return response.status(401).json({ message: "Invalid credentials" });
      }

      setAuthCookie(response, signToken(user));
      return response.json({ user: mapUser(user) });
    } catch (error) {
      return response.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (_request, response) => {
    clearAuthCookie(response);
    return response.status(204).end();
  });

  app.get("/api/auth/me", requireAuth, async (request, response) => {
    const user = await getUserById(request.auth.id);
    if (!user || user.status !== "active") {
      clearAuthCookie(response);
      return response.status(401).json({ message: "Session expired" });
    }
    return response.json({ user: mapUser(user) });
  });

  app.get("/api/bootstrap", requireAuth, async (request, response) => {
    try {
      const currentUser = await getUserById(request.auth.id);
      if (!currentUser || currentUser.status !== "active") {
        return response.status(401).json({ message: "Session expired" });
      }
      const payload = await buildBootstrap(
        currentUser,
        request.query.companyId,
        request.query.branchId
      );
      return response.json(payload);
    } catch (error) {
      return response
        .status(error.status || 500)
        .json({ message: error.message || "Failed to load dashboard" });
    }
  });

  app.post("/api/invoices", requireAuth, async (request, response) => {
    try {
      const currentUser = await getUserById(request.auth.id);
      const companies = await getAccessibleCompanies(currentUser);
      const company = ensureScopedCompany(companies, request.body.companyId);
      const branches = await getAccessibleBranches(currentUser, company.id);
      ensureScopedBranch(branches, request.body.branchId);

      const items = normalizeItems(request.body.items || []);
      const totals = calculateTotals(items);

      if (request.body.id) {
        await query(
          `UPDATE invoices SET
            branch_id = ?,
            invoice_number = ?,
            invoice_date = ?,
            status = ?,
            client_name = ?,
            client_company = ?,
            client_email = ?,
            client_phone = ?,
            client_address = ?,
            client_gstin = ?,
            business_json = ?,
            client_json = ?,
            items_json = ?,
            notes = ?,
            subtotal = ?,
            cgst = ?,
            sgst = ?,
            igst = ?,
            round_off = ?,
            total = ?
           WHERE id = ? AND company_id = ?`,
          [
            request.body.branchId || null,
            request.body.invoiceNumber || `INV-${Date.now()}`,
            request.body.invoiceDate,
            request.body.status || "draft",
            request.body.client?.name || "",
            request.body.client?.company || "",
            request.body.client?.email || "",
            request.body.client?.phone || "",
            request.body.client?.address || "",
            request.body.client?.gstin || "",
            JSON.stringify(request.body.business || {}),
            JSON.stringify(request.body.client || {}),
            JSON.stringify(items),
            request.body.notes || "",
            totals.subtotal,
            totals.cgst,
            totals.sgst,
            totals.igst,
            totals.round_off,
            totals.total,
            request.body.id,
            company.id,
          ]
        );
      } else {
        await query(
          `INSERT INTO invoices
          (company_id, branch_id, created_by, invoice_number, invoice_date, status, client_name, client_company, client_email, client_phone, client_address, client_gstin, business_json, client_json, items_json, notes, subtotal, cgst, sgst, igst, round_off, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            company.id,
            request.body.branchId || null,
            currentUser.id,
            request.body.invoiceNumber || `INV-${Date.now()}`,
            request.body.invoiceDate,
            request.body.status || "draft",
            request.body.client?.name || "",
            request.body.client?.company || "",
            request.body.client?.email || "",
            request.body.client?.phone || "",
            request.body.client?.address || "",
            request.body.client?.gstin || "",
            JSON.stringify(request.body.business || {}),
            JSON.stringify(request.body.client || {}),
            JSON.stringify(items),
            request.body.notes || "",
            totals.subtotal,
            totals.cgst,
            totals.sgst,
            totals.igst,
            totals.round_off,
            totals.total,
          ]
        );
      }

      return response.status(204).end();
    } catch (error) {
      return response
        .status(error.status || 500)
        .json({ message: error.message || "Failed to save invoice" });
    }
  });

  app.post("/api/purchases", requireAuth, async (request, response) => {
    try {
      const currentUser = await getUserById(request.auth.id);
      const companies = await getAccessibleCompanies(currentUser);
      const company = ensureScopedCompany(companies, request.body.companyId);
      const branches = await getAccessibleBranches(currentUser, company.id);
      ensureScopedBranch(branches, request.body.branchId);

      const items = normalizeItems(request.body.items || []);
      const totals = calculateTotals(items);

      if (request.body.id) {
        await query(
          `UPDATE purchases SET
            branch_id = ?,
            purchase_number = ?,
            purchase_date = ?,
            status = ?,
            vendor_name = ?,
            vendor_company = ?,
            vendor_email = ?,
            vendor_phone = ?,
            vendor_address = ?,
            vendor_gstin = ?,
            business_json = ?,
            vendor_json = ?,
            items_json = ?,
            notes = ?,
            subtotal = ?,
            cgst = ?,
            sgst = ?,
            igst = ?,
            round_off = ?,
            total = ?
           WHERE id = ? AND company_id = ?`,
          [
            request.body.branchId || null,
            request.body.purchaseNumber || `PUR-${Date.now()}`,
            request.body.purchaseDate,
            request.body.status || "draft",
            request.body.vendor?.name || "",
            request.body.vendor?.company || "",
            request.body.vendor?.email || "",
            request.body.vendor?.phone || "",
            request.body.vendor?.address || "",
            request.body.vendor?.gstin || "",
            JSON.stringify(request.body.business || {}),
            JSON.stringify(request.body.vendor || {}),
            JSON.stringify(items),
            request.body.notes || "",
            totals.subtotal,
            totals.cgst,
            totals.sgst,
            totals.igst,
            totals.round_off,
            totals.total,
            request.body.id,
            company.id,
          ]
        );
      } else {
        await query(
          `INSERT INTO purchases
          (company_id, branch_id, created_by, purchase_number, purchase_date, status, vendor_name, vendor_company, vendor_email, vendor_phone, vendor_address, vendor_gstin, business_json, vendor_json, items_json, notes, subtotal, cgst, sgst, igst, round_off, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            company.id,
            request.body.branchId || null,
            currentUser.id,
            request.body.purchaseNumber || `PUR-${Date.now()}`,
            request.body.purchaseDate,
            request.body.status || "draft",
            request.body.vendor?.name || "",
            request.body.vendor?.company || "",
            request.body.vendor?.email || "",
            request.body.vendor?.phone || "",
            request.body.vendor?.address || "",
            request.body.vendor?.gstin || "",
            JSON.stringify(request.body.business || {}),
            JSON.stringify(request.body.vendor || {}),
            JSON.stringify(items),
            request.body.notes || "",
            totals.subtotal,
            totals.cgst,
            totals.sgst,
            totals.igst,
            totals.round_off,
            totals.total,
          ]
        );
      }

      return response.status(204).end();
    } catch (error) {
      return response
        .status(error.status || 500)
        .json({ message: error.message || "Failed to save purchase" });
    }
  });

  app.post(
    "/api/admin/company",
    requireAuth,
    requireRole("admin", "super_admin"),
    async (request, response) => {
      try {
        const currentUser = await getUserById(request.auth.id);
        const companies = await getAccessibleCompanies(currentUser);
        const company = ensureScopedCompany(companies, request.body.id);

        await query(
          `UPDATE companies SET name = ?, gstin = ?, email = ?, phone = ?, address = ?
           WHERE id = ?`,
          [
            request.body.name,
            request.body.gstin,
            request.body.email,
            request.body.phone,
            request.body.address,
            company.id,
          ]
        );
        return response.status(204).end();
      } catch (error) {
        return response
          .status(error.status || 500)
          .json({ message: error.message || "Failed to save company" });
      }
    }
  );

  app.post(
    "/api/admin/branches",
    requireAuth,
    requireRole("admin", "super_admin"),
    async (request, response) => {
      try {
        const currentUser = await getUserById(request.auth.id);
        const companies = await getAccessibleCompanies(currentUser);
        const company = ensureScopedCompany(companies, request.body.companyId);

        if (request.body.id) {
          await query(
            `UPDATE branches SET name = ?, code = ?, address = ?, email = ?, phone = ?, is_default = ?
             WHERE id = ? AND company_id = ?`,
            [
              request.body.name,
              request.body.code,
              request.body.address,
              request.body.email,
              request.body.phone,
              request.body.isDefault ? 1 : 0,
              request.body.id,
              company.id,
            ]
          );
        } else {
          await query(
            `INSERT INTO branches (company_id, name, code, address, email, phone, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              company.id,
              request.body.name,
              request.body.code,
              request.body.address,
              request.body.email,
              request.body.phone,
              request.body.isDefault ? 1 : 0,
            ]
          );
        }

        return response.status(204).end();
      } catch (error) {
        return response
          .status(error.status || 500)
          .json({ message: error.message || "Failed to save branch" });
      }
    }
  );

  app.post(
    "/api/admin/users",
    requireAuth,
    requireRole("admin", "super_admin"),
    async (request, response) => {
      try {
        const currentUser = await getUserById(request.auth.id);
        const companies = await getAccessibleCompanies(currentUser);
        const company = ensureScopedCompany(companies, request.body.companyId);
        const branches = await getAccessibleBranches(currentUser, company.id);
        ensureScopedBranch(branches, request.body.branchId);

        if (request.body.role === "super_admin") {
          return response.status(403).json({ message: "Invalid user role" });
        }

        if (request.body.id) {
          const existingRows = await query(
            "SELECT * FROM users WHERE id = ? AND company_id = ? LIMIT 1",
            [request.body.id, company.id]
          );
          const existingUser = existingRows[0];
          if (!existingUser) {
            return response.status(404).json({ message: "User not found" });
          }

          const nextHash = request.body.password
            ? await hashPassword(request.body.password)
            : existingUser.password_hash;

          await query(
            `UPDATE users SET
              branch_id = ?,
              full_name = ?,
              email = ?,
              password_hash = ?,
              role = ?,
              status = ?
             WHERE id = ? AND company_id = ?`,
            [
              request.body.branchId || null,
              request.body.fullName,
              request.body.email,
              nextHash,
              request.body.role,
              request.body.status,
              request.body.id,
              company.id,
            ]
          );
        } else {
          await query(
            `INSERT INTO users (client_id, company_id, branch_id, full_name, email, password_hash, role, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              company.clientId || currentUser.client_id,
              company.id,
              request.body.branchId || null,
              request.body.fullName,
              request.body.email,
              await hashPassword(request.body.password || "Admin@123"),
              request.body.role,
              request.body.status || "active",
            ]
          );
        }

        return response.status(204).end();
      } catch (error) {
        return response
          .status(error.status || 500)
          .json({ message: error.message || "Failed to save user" });
      }
    }
  );

  app.post(
    "/api/super-admin/clients",
    requireAuth,
    requireRole("super_admin"),
    async (request, response) => {
      try {
        await withTransaction(async (connection) => {
          if (request.body.id) {
            await connection.execute(
              `UPDATE clients SET
                client_name = ?,
                contact_name = ?,
                contact_email = ?,
                phone = ?,
                status = ?
               WHERE id = ?`,
              [
                request.body.clientName,
                request.body.contactName,
                request.body.contactEmail,
                request.body.phone,
                request.body.status,
                request.body.id,
              ]
            );

            const [companyRows] = await connection.execute(
              "SELECT id FROM companies WHERE client_id = ? ORDER BY id ASC LIMIT 1",
              [request.body.id]
            );
            if (companyRows[0]) {
              await connection.execute(
                `UPDATE companies SET
                  name = ?,
                  gstin = ?,
                  email = ?,
                  phone = ?,
                  address = ?
                 WHERE id = ?`,
                [
                  request.body.companyName,
                  request.body.companyGstin,
                  request.body.companyEmail,
                  request.body.companyPhone,
                  request.body.companyAddress,
                  companyRows[0].id,
                ]
              );
            }
          } else {
            const [clientResult] = await connection.execute(
              `INSERT INTO clients (client_name, contact_name, contact_email, phone, status)
               VALUES (?, ?, ?, ?, ?)`,
              [
                request.body.clientName,
                request.body.contactName,
                request.body.contactEmail,
                request.body.phone,
                request.body.status,
              ]
            );
            const clientId = clientResult.insertId;

            const [companyResult] = await connection.execute(
              `INSERT INTO companies (client_id, name, gstin, email, phone, address)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                clientId,
                request.body.companyName,
                request.body.companyGstin,
                request.body.companyEmail,
                request.body.companyPhone,
                request.body.companyAddress,
              ]
            );
            const companyId = companyResult.insertId;

            const [branchResult] = await connection.execute(
              `INSERT INTO branches (company_id, name, code, address, email, phone, is_default)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                companyId,
                "Head Office",
                "HO",
                request.body.companyAddress,
                request.body.companyEmail,
                request.body.companyPhone,
                1,
              ]
            );

            await connection.execute(
              `INSERT INTO users (client_id, company_id, branch_id, full_name, email, password_hash, role, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                clientId,
                companyId,
                branchResult.insertId,
                request.body.adminName,
                request.body.adminEmail,
                await hashPassword(request.body.adminPassword || "Admin@123"),
                "admin",
                "active",
              ]
            );
          }
        });

        return response.status(204).end();
      } catch (error) {
        return response
          .status(error.status || 500)
          .json({ message: error.message || "Failed to save client" });
      }
    }
  );

  app.post(
    "/api/super-admin/subscriptions",
    requireAuth,
    requireRole("super_admin"),
    async (request, response) => {
      try {
        if (request.body.id) {
          await query(
            `UPDATE subscriptions SET
              client_id = ?,
              plan_name = ?,
              status = ?,
              start_date = ?,
              end_date = ?,
              user_limit = ?,
              branch_limit = ?
             WHERE id = ?`,
            [
              request.body.clientId,
              request.body.planName,
              request.body.status,
              request.body.startDate,
              request.body.endDate,
              Number(request.body.userLimit || 0),
              Number(request.body.branchLimit || 0),
              request.body.id,
            ]
          );
        } else {
          await query(
            `INSERT INTO subscriptions (client_id, plan_name, status, start_date, end_date, user_limit, branch_limit)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              request.body.clientId,
              request.body.planName,
              request.body.status,
              request.body.startDate,
              request.body.endDate,
              Number(request.body.userLimit || 0),
              Number(request.body.branchLimit || 0),
            ]
          );
        }
        return response.status(204).end();
      } catch (error) {
        return response
          .status(error.status || 500)
          .json({ message: error.message || "Failed to save subscription" });
      }
    }
  );

  app.all(/.*/, (request, response) => handle(request, response));

  app.listen(port, hostname, () => {
    console.log(`BillForge SaaS running on http://${hostname}:${port}`);
  });
});
