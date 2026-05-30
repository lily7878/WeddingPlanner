import { buildCsv, parseCsv } from "@/lib/csvUtils";
import { createPlusOneGuest } from "@/lib/guestService";
import type { DashboardGuest, DietaryRequirement, GuestGender, GuestGroup, GuestStatus, WeddingMenu } from "@/lib/weddingData";

const guestImportHeaders = ["FirstName", "LastName", "Email", "Phone", "Age", "Gender", "Dietary", "Group", "Status", "MenuId", "PlusOne"];
const guestGenderValues: GuestGender[] = ["male", "female", "other"];
const guestDietaryValues: DietaryRequirement[] = ["none", "vegan", "vegetarian", "gluten-free", "halal", "kosher", "other"];
const guestGroupValues: GuestGroup[] = ["family", "friends", "colleagues", "other"];
const guestStatusValues: GuestStatus[] = ["confirmed", "pending", "declined"];

export const GUEST_IMPORT_COLUMNS = [
  { column: "FirstName", required: true, values: ["Any text"] },
  { column: "LastName", required: true, values: ["Any text"] },
  { column: "Email", required: false, values: ["Used for duplicate check"] },
  { column: "Phone", required: false, values: ["Used for duplicate check"] },
  { column: "Age", required: false, values: ["Number"] },
  { column: "Gender", required: false, values: guestGenderValues },
  { column: "Dietary", required: false, values: guestDietaryValues },
  { column: "Group", required: false, values: guestGroupValues },
  { column: "Status", required: false, values: guestStatusValues },
  { column: "MenuId", required: false, values: ["Booked menu id only"] },
  { column: "PlusOne", required: false, values: ["Yes", "No"] },
];

export function buildGuestImportTemplate(bookedMenus: WeddingMenu[]) {
  const defaultMenuId = bookedMenus[0]?.id || "";

  return buildCsv([
    guestImportHeaders,
    ["Emma", "Johnson", "emma@example.com", "+40721000001", "28", "female", "none", "family", "confirmed", defaultMenuId, "Yes"],
    ["Liam", "Smith", "liam@example.com", "+40721000002", "30", "male", "vegetarian", "friends", "pending", defaultMenuId, "No"],
  ]);
}

export function buildGuestExportCsv(guests: DashboardGuest[]) {
  return buildCsv([
    guestImportHeaders,
    ...guests.map((guest) => [
      guest.firstName,
      guest.lastName,
      guest.email,
      guest.phone,
      guest.age,
      guest.gender,
      guest.dietaryRequirements,
      guest.group,
      guest.status,
      guest.menuId || "",
      guest.plusOne ? "Yes" : "No",
    ]),
  ]);
}

export function parseGuestCsv(text: string, existingGuests: DashboardGuest[], bookedMenus: WeddingMenu[]) {
  const rows = parseCsv(text).slice(1);
  const bookedMenuIds = bookedMenus.map((menu) => menu.id);
  const knownEmails = new Set(existingGuests.map((guest) => guest.email.trim().toLowerCase()).filter(Boolean));
  const knownPhones = new Set(existingGuests.map((guest) => guest.phone.trim().toLowerCase()).filter(Boolean));
  const imported: DashboardGuest[] = [];
  let skipped = 0;

  rows.forEach((row, index) => {
    const [firstName, lastName, email, phone, age, gender, dietary, group, status, menuId, plusOne] = row;
    const normalizedEmail = (email || "").toLowerCase();
    const normalizedPhone = (phone || "").toLowerCase();

    if (!firstName || !lastName) {
      skipped += 1;
      return;
    }

    if ((normalizedEmail && knownEmails.has(normalizedEmail)) || (normalizedPhone && knownPhones.has(normalizedPhone))) {
      skipped += 1;
      return;
    }

    if (normalizedEmail) knownEmails.add(normalizedEmail);
    if (normalizedPhone) knownPhones.add(normalizedPhone);

    const guestId = Date.now() + index * 2;
    const importedGuest: DashboardGuest = {
      id: guestId,
      firstName,
      lastName,
      email: email || "",
      phone: phone || "",
      age: age ? Number(age) : "",
      gender: (guestGenderValues.includes(gender as GuestGender) ? gender : "") as GuestGender,
      dietaryRequirements: (guestDietaryValues.includes(dietary as DietaryRequirement) ? dietary : "none") as DietaryRequirement,
      group: (guestGroupValues.includes(group as GuestGroup) ? group : "other") as GuestGroup,
      status: (guestStatusValues.includes(status as GuestStatus) ? status : "pending") as GuestStatus,
      menuId: bookedMenuIds.includes(menuId) ? menuId : undefined,
      plusOne: ["yes", "true", "1"].includes((plusOne || "").toLowerCase()),
      tableId: null,
    };

    imported.push(importedGuest);

    if (importedGuest.plusOne) {
      imported.push(createPlusOneGuest(importedGuest, guestId + 1));
    }
  });

  return { imported, skipped };
}
