import type { VendorPaymentStatus, WeddingVendor } from "@/lib/weddingData";

export type VendorDraft = {
  name: string;
  category: string;
  phone: string;
  email: string;
  totalPrice: string;
  advancePaid: string;
  paymentStatus: VendorPaymentStatus;
  notes: string;
};

export function createEmptyVendorDraft(): VendorDraft {
  return {
    name: "",
    category: "Photography",
    phone: "",
    email: "",
    totalPrice: "",
    advancePaid: "",
    paymentStatus: "none",
    notes: "",
  };
}

export function normalizeVendorPayment(totalPrice: number, advancePaid: number, paymentStatus: VendorPaymentStatus) {
  const safeTotal = Math.max(0, Number(totalPrice) || 0);
  const safeAdvance = Math.min(safeTotal, Math.max(0, Number(advancePaid) || 0));

  if (paymentStatus === "paid") {
    return { totalPrice: safeTotal, advancePaid: safeTotal, paymentStatus };
  }

  if (paymentStatus === "none") {
    return { totalPrice: safeTotal, advancePaid: 0, paymentStatus };
  }

  return { totalPrice: safeTotal, advancePaid: safeAdvance, paymentStatus };
}

export function cleanVendor(vendor: WeddingVendor): WeddingVendor {
  return {
    ...vendor,
    ...normalizeVendorPayment(vendor.totalPrice, vendor.advancePaid, vendor.paymentStatus),
  };
}

export function createVendorFromDraft(draft: VendorDraft): { vendor?: WeddingVendor; error?: string } {
  const totalPrice = Number(draft.totalPrice);
  const advancePaid = Number(draft.advancePaid) || 0;

  if (!draft.name.trim()) {
    return { error: "Enter a vendor name" };
  }

  if (Number.isNaN(totalPrice) || totalPrice <= 0) {
    return { error: "Enter a valid total price" };
  }

  return {
    vendor: {
      id: Date.now(),
      name: draft.name.trim(),
      category: draft.category,
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      notes: draft.notes.trim(),
      ...normalizeVendorPayment(totalPrice, advancePaid, draft.paymentStatus),
    },
  };
}

export function getVendorPaidAmount(vendor: WeddingVendor) {
  if (vendor.paymentStatus === "paid") {
    return vendor.totalPrice;
  }

  if (vendor.paymentStatus === "advance") {
    return Math.min(vendor.advancePaid, vendor.totalPrice);
  }

  return 0;
}

export function getVendorRemainingAmount(vendor: WeddingVendor) {
  return Math.max(0, vendor.totalPrice - getVendorPaidAmount(vendor));
}

export function getVendorSummary(vendors: WeddingVendor[]) {
  return {
    totalEstimated: vendors.reduce((sum, vendor) => sum + vendor.totalPrice, 0),
    totalPaid: vendors.reduce((sum, vendor) => sum + getVendorPaidAmount(vendor), 0),
    totalRemaining: vendors.reduce((sum, vendor) => sum + getVendorRemainingAmount(vendor), 0),
    advanceCount: vendors.filter((vendor) => vendor.paymentStatus === "advance").length,
  };
}
