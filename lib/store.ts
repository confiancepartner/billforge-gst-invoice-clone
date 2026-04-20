import { create } from "zustand";
import { persist } from "zustand/middleware";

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

export interface InvoiceState {
  business: BusinessInfo;
  client: ClientInfo;
  items: LineItem[];
  invoiceNumber: string;
  invoiceDate: string;
  sameGst: boolean;
  globalGst: number;
  totals: InvoiceTotals;
  setBusiness: (business: Partial<BusinessInfo>) => void;
  setClient: (client: Partial<ClientInfo>) => void;
  setInvoiceNumber: (number: string) => void;
  setInvoiceDate: (date: string) => void;
  addItem: () => void;
  addItemWithData: (itemData: Omit<LineItem, "id">) => void;
  updateItem: (id: string, item: Partial<LineItem>) => void;
  removeItem: (id: string) => void;
  setSameGst: (same: boolean) => void;
  setGlobalGst: (gst: number) => void;
}

export type InvoiceData = {
  business: BusinessInfo;
  client: ClientInfo;
  items: LineItem[];
  invoiceNumber: string;
  invoiceDate: string;
  sameGst: boolean;
  globalGst: number;
};

const calculateTotals = (state: InvoiceData): InvoiceTotals => {
  const subtotal = state.items.reduce((sum, item) => sum + item.amount, 0);
  let cgst = 0;
  let sgst = 0;
  const igst = 0;

  state.items.forEach((item) => {
    const gstAmount = (item.amount * item.gst) / 100;
    cgst += gstAmount / 2;
    sgst += gstAmount / 2;
  });

  let total = subtotal + cgst + sgst;
  const round_off = Math.round(total) - total;
  total = Math.round(total);

  return { subtotal, cgst, sgst, igst, round_off, total };
};

const DEFAULT_TOTALS: InvoiceTotals = {
  subtotal: 0,
  cgst: 0,
  sgst: 0,
  igst: 0,
  round_off: 0,
  total: 0,
};

const useInvoiceStore = create<InvoiceState>()(
  persist(
    (set) => {
      const initialState = {
        business: {
          name: "BillForge Demo Business",
          address: "123 Business Park, Ashram Road, Ahmedabad, Gujarat 380009",
          phone: "9876543210",
          gstin: "24ABCDE1234F1Z5",
          email: "billing@billforge.demo",
          company: "",
        },
        client: {
          name: "Acme Retail Pvt Ltd",
          company: "Acme Retail Pvt Ltd",
          address: "45 Market Road, Jaipur, Rajasthan 302001",
          phone: "9123456780",
          email: "accounts@acmeretail.example",
          gstin: "08AACCA1234B1Z2",
        },
        items: [
          {
            id: "1",
            description: "Premium plumbing fittings",
            hsnSac: "8481",
            quantity: 12,
            rate: 850,
            per: "NOS",
            gst: 18,
            amount: 10200,
          },
        ],
        invoiceNumber: "INV-1001",
        invoiceDate: new Date().toISOString().split("T")[0],
        sameGst: true,
        globalGst: 18,
        totals: DEFAULT_TOTALS,
      };

      initialState.totals = calculateTotals(initialState);

      return {
        ...initialState,
        setBusiness: (business) =>
          set((state) => {
            const newState = {
              ...state,
              business: { ...state.business, ...business },
            };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        setClient: (client) =>
          set((state) => {
            const newState = {
              ...state,
              client: { ...state.client, ...client },
            };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        setInvoiceNumber: (number) => set({ invoiceNumber: number }),
        setInvoiceDate: (date) => set({ invoiceDate: date }),
        addItem: () =>
          set((state) => {
            const newItem = {
              id: Date.now().toString(),
              description: "",
              hsnSac: "",
              quantity: 1,
              rate: 0,
              per: "NOS",
              gst: state.sameGst ? state.globalGst : 0,
              amount: 0,
            };

            const newItems = [...state.items, newItem];
            const newState = { ...state, items: newItems };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        addItemWithData: (itemData) =>
          set((state) => {
            const newItem = {
              ...itemData,
              id: Date.now().toString(),
            };

            const newItems = [...state.items, newItem];
            const newState = { ...state, items: newItems };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        updateItem: (id, item) =>
          set((state) => {
            const newItems = state.items.map((currentItem) => {
              if (currentItem.id === id) {
                const quantity =
                  item.quantity !== undefined
                    ? item.quantity
                    : currentItem.quantity;
                const rate =
                  item.rate !== undefined ? item.rate : currentItem.rate;

                return {
                  ...currentItem,
                  ...item,
                  amount: quantity * rate,
                };
              }

              return currentItem;
            });

            const newState = { ...state, items: newItems };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        removeItem: (id) =>
          set((state) => {
            const newItems = state.items.filter((item) => item.id !== id);
            const newState = { ...state, items: newItems };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        setSameGst: (same) =>
          set((state) => {
            let newItems = state.items;

            if (same) {
              newItems = state.items.map((item) => ({
                ...item,
                gst: state.globalGst,
              }));
            }

            const newState = { ...state, sameGst: same, items: newItems };
            return { ...newState, totals: calculateTotals(newState) };
          }),
        setGlobalGst: (gst) =>
          set((state) => {
            let newItems = state.items;

            if (state.sameGst) {
              newItems = state.items.map((item) => ({
                ...item,
                gst,
              }));
            }

            const newState = { ...state, globalGst: gst, items: newItems };
            return { ...newState, totals: calculateTotals(newState) };
          }),
      };
    },
    {
      name: "invoice-store",
      partialize: (state) => ({
        business: state.business,
        client: state.client,
        items: state.items,
        invoiceNumber: state.invoiceNumber,
        invoiceDate: state.invoiceDate,
        sameGst: state.sameGst,
        globalGst: state.globalGst,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.totals = calculateTotals(state);
        }
      },
    }
  )
);

export const useInvoiceTotals = () => useInvoiceStore((state) => state.totals);

export const useSafeInvoiceTotals = () => {
  const totals = useInvoiceTotals();
  return totals || DEFAULT_TOTALS;
};

export default useInvoiceStore;
