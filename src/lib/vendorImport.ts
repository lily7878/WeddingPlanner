import { buildCsv, parseCsv } from "@/lib/csvUtils";
import { VENDOR_CATEGORIES, type VendorPaymentStatus, type WeddingVendor } from "@/lib/weddingData";
import { normalizeVendorPayment } from "@/lib/vendorService";

const vendorImportHeaders = ["VendorName", "Category", "Phone", "Email", "TotalPrice", "PaymentStatus", "AdvancePaid", "Notes"];
const vendorPaymentStatuses: VendorPaymentStatus[] = ["none", "advance", "paid"];

export const VENDOR_IMPORT_COLUMNS = [
  { column: "VendorName", required: true, values: ["Any text"] },
  { column: "Category", required: false, values: VENDOR_CATEGORIES },
  { column: "Phone", required: false, values: ["Any format"] },
  { column: "Email", required: false, values: ["Used for duplicate check"] },
  { column: "TotalPrice", required: true, values: ["Number"] },
  { column: "PaymentStatus", required: false, values: vendorPaymentStatuses },
  { column: "AdvancePaid", required: false, values: ["Number"] },
  { column: "Notes", required: false, values: ["Any text"] },
];

export function buildVendorImportTemplate() {
  return buildCsv([
    vendorImportHeaders,
    ["Golden Frame Studio", "Photography", "+40721000001", "contact@goldenframe.ro", "2600", "advance", "800", "Full-day photo package"],
    ["Cloud Nine Candy Bar", "Candy Bar", "+40721000002", "hello@cloudnine.ro", "1100", "paid", "1100", "Dessert table and labels"],
  ]);
}

export function parseVendorCsv(text: string, existingVendors: WeddingVendor[]) {
  const rows = parseCsv(text).slice(1);
  const knownEmails = new Set(existingVendors.map((vendor) => vendor.email.trim().toLowerCase()).filter(Boolean));
  const knownPhones = new Set(existingVendors.map((vendor) => vendor.phone.trim().toLowerCase()).filter(Boolean));
  const knownNames = new Set(existingVendors.map((vendor) => `${vendor.name.trim().toLowerCase()}-${vendor.category}`));
  const imported: WeddingVendor[] = [];
  let skipped = 0;

  rows.forEach((row, index) => {
    const [name, category, phone, email, totalPriceRaw, paymentStatusRaw, advancePaidRaw, notes] = row;
    const normalizedEmail = (email || "").toLowerCase();
    const normalizedPhone = (phone || "").toLowerCase();
    const safeCategory = VENDOR_CATEGORIES.includes(category) ? category : "Other";
    const knownNameKey = `${(name || "").toLowerCase()}-${safeCategory}`;
    const paymentStatus = vendorPaymentStatuses.includes(paymentStatusRaw as VendorPaymentStatus)
      ? paymentStatusRaw as VendorPaymentStatus
      : "none";
    const totalPrice = Number(totalPriceRaw);

    if (!name || Number.isNaN(totalPrice) || totalPrice <= 0) {
      skipped += 1;
      return;
    }

    if (
      (normalizedEmail && knownEmails.has(normalizedEmail))
      || (normalizedPhone && knownPhones.has(normalizedPhone))
      || knownNames.has(knownNameKey)
    ) {
      skipped += 1;
      return;
    }

    if (normalizedEmail) knownEmails.add(normalizedEmail);
    if (normalizedPhone) knownPhones.add(normalizedPhone);
    knownNames.add(knownNameKey);

    imported.push({
      id: Date.now() + index,
      name,
      category: safeCategory,
      phone: phone || "",
      email: email || "",
      notes: notes || "",
      ...normalizeVendorPayment(totalPrice, Number(advancePaidRaw) || 0, paymentStatus),
    });
  });

  return { imported, skipped };
}
