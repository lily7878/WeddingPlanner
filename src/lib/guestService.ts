import type { DashboardGuest } from "@/lib/weddingData";

export function getGuestDisplayName(guest: Pick<DashboardGuest, "firstName" | "lastName">) {
  return `${guest.firstName} ${guest.lastName}`.trim();
}

export function isPlusOneGuest(guest: DashboardGuest) {
  return Boolean(guest.plusOneForGuestId);
}

export function findPlusOneGuest(guests: DashboardGuest[], guestId: number) {
  return guests.find((guest) => guest.plusOneForGuestId === guestId);
}

export function createPlusOneGuest(host: DashboardGuest, id = Date.now()): DashboardGuest {
  return {
    id,
    firstName: `${getGuestDisplayName(host)}'s`,
    lastName: "+1",
    email: "",
    phone: "",
    age: "",
    gender: "",
    dietaryRequirements: "none",
    group: host.group,
    status: host.status,
    plusOne: false,
    plusOneForGuestId: host.id,
    menuId: host.menuId,
    tableId: null,
  };
}

export function addPlusOneForGuest(guests: DashboardGuest[], guestId: number) {
  const host = guests.find((guest) => guest.id === guestId);
  if (!host || isPlusOneGuest(host) || findPlusOneGuest(guests, guestId)) {
    return guests;
  }

  return [
    ...guests.map((guest) => (guest.id === guestId ? { ...guest, plusOne: true } : guest)),
    createPlusOneGuest(host),
  ];
}

export function removePlusOneForGuest(guests: DashboardGuest[], guestId: number) {
  return guests
    .filter((guest) => guest.plusOneForGuestId !== guestId)
    .map((guest) => (guest.id === guestId ? { ...guest, plusOne: false } : guest));
}

export function removeGuestAndLinkedPlusOne(guests: DashboardGuest[], guestId: number) {
  const guestToRemove = guests.find((guest) => guest.id === guestId);

  if (guestToRemove?.plusOneForGuestId) {
    return guests
      .filter((guest) => guest.id !== guestId)
      .map((guest) => (
        guest.id === guestToRemove.plusOneForGuestId ? { ...guest, plusOne: false } : guest
      ));
  }

  return guests.filter((guest) => guest.id !== guestId && guest.plusOneForGuestId !== guestId);
}
