export type UserRole = "planner" | "admin";

export interface Account {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: string;
  lastLoginAt?: string;
}

interface StoredAccount extends Account {
  password: string;
}

export interface CurrentUser extends Account {}

export interface SharedEvent {
  id: number;
  name: string;
  type: string;
  date: string;
  venueId?: number | null;
  venue: string;
  guestCount: number;
  status: "pending" | "confirmed" | "rejected" | "completed";
  createdBy: string;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  createdAt?: string;
  updatedAt?: string;
  totalBudget?: number;
}

export const ADMIN_EMAIL = "admin@everafter.local";
export const ADMIN_PASSWORD = "admin123";

const ACCOUNTS_KEY = "everafter_accounts";
const CURRENT_USER_KEY = "everafter_current_user";
const ROLE_KEY = "everafter_role";
const EVENTS_KEY = "everafter_events";

const makeId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const getAdminAccount = (): StoredAccount => ({
  id: "admin-account",
  email: ADMIN_EMAIL,
  firstName: "EverAfter",
  lastName: "Admin",
  role: "admin",
  password: ADMIN_PASSWORD,
  createdAt: "2026-01-01T00:00:00.000Z",
});

const getDemoPlannerAccounts = (): StoredAccount[] => [
  {
    id: "planner-ana",
    email: "ana.planner@example.com",
    firstName: "Ana",
    lastName: "Planner",
    role: "planner",
    password: "ana123",
    createdAt: "2026-05-01T09:00:00.000Z",
  },
  {
    id: "planner-bianca",
    email: "bianca.planner@example.com",
    firstName: "Bianca",
    lastName: "Planner",
    role: "planner",
    password: "bianca123",
    createdAt: "2026-05-02T10:20:00.000Z",
  },
  {
    id: "planner-calin",
    email: "calin.planner@example.com",
    firstName: "Calin",
    lastName: "Planner",
    role: "planner",
    password: "calin123",
    createdAt: "2026-05-03T08:45:00.000Z",
  },
  {
    id: "planner-diana",
    email: "diana.planner@example.com",
    firstName: "Diana",
    lastName: "Planner",
    role: "planner",
    password: "diana123",
    createdAt: "2026-05-04T16:10:00.000Z",
  },
];

const demoWeddingsByAccountId: Record<string, SharedEvent> = {
  "planner-ana": {
    id: 1,
    name: "Ana & Vlad Wedding",
    type: "Wedding",
    date: "2026-06-20",
    venueId: 1,
    venue: "Rosewood Gardens",
    guestCount: 120,
    status: "confirmed",
    totalBudget: 62000,
    createdBy: "ana.planner@example.com",
    ownerId: "planner-ana",
    ownerName: "Ana Planner",
    ownerEmail: "ana.planner@example.com",
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-05T14:30:00.000Z",
  },
  "planner-bianca": {
    id: 2,
    name: "Bianca & Matei Wedding",
    type: "Wedding",
    date: "2026-08-08",
    venueId: 2,
    venue: "The Grand Ballroom",
    guestCount: 180,
    status: "confirmed",
    totalBudget: 68000,
    createdBy: "bianca.planner@example.com",
    ownerId: "planner-bianca",
    ownerName: "Bianca Planner",
    ownerEmail: "bianca.planner@example.com",
    createdAt: "2026-05-02T10:20:00.000Z",
    updatedAt: "2026-05-06T11:15:00.000Z",
  },
  "planner-calin": {
    id: 3,
    name: "Mara & Andrei Wedding",
    type: "Wedding",
    date: "2026-09-12",
    venueId: 3,
    venue: "Lakeside Pavilion",
    guestCount: 75,
    status: "pending",
    totalBudget: 28000,
    createdBy: "calin.planner@example.com",
    ownerId: "planner-calin",
    ownerName: "Calin Planner",
    ownerEmail: "calin.planner@example.com",
    createdAt: "2026-05-03T08:45:00.000Z",
    updatedAt: "2026-05-03T08:45:00.000Z",
  },
  "planner-diana": {
    id: 4,
    name: "Diana & Radu Wedding",
    type: "Wedding",
    date: "2026-10-04",
    venueId: 4,
    venue: "Vineyard Estate",
    guestCount: 95,
    status: "pending",
    totalBudget: 35000,
    createdBy: "diana.planner@example.com",
    ownerId: "planner-diana",
    ownerName: "Diana Planner",
    ownerEmail: "diana.planner@example.com",
    createdAt: "2026-05-04T16:10:00.000Z",
    updatedAt: "2026-05-04T16:10:00.000Z",
  },
};

const stripPassword = ({ password: _password, ...account }: StoredAccount): Account => account;

const readStoredAccounts = (): StoredAccount[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredAccounts = (accounts: StoredAccount[]) => {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
};

const getStoredAccounts = () => {
  const accounts = readStoredAccounts();
  const admin = getAdminAccount();
  const demoPlannerAccounts = getDemoPlannerAccounts();
  const seededEmails = new Set([
    ADMIN_EMAIL,
    ...demoPlannerAccounts.map((account) => normalizeEmail(account.email)),
  ]);
  const userCreatedAccounts = accounts.filter(
    (account) => !seededEmails.has(normalizeEmail(account.email)),
  );
  const nextAccounts = [admin, ...demoPlannerAccounts, ...userCreatedAccounts];

  const currentEmails = new Set(accounts.map((account) => normalizeEmail(account.email)));
  const hasAllSeededAccounts = [...seededEmails].every((email) => currentEmails.has(email));
  if (!hasAllSeededAccounts || accounts[0]?.email !== ADMIN_EMAIL) {
    writeStoredAccounts(nextAccounts);
  }

  return nextAccounts;
};

export const getAccounts = (): Account[] => getStoredAccounts().map(stripPassword);

export const getCurrentUser = (): CurrentUser | null => {
  try {
    return JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || "null");
  } catch {
    return null;
  }
};

const setCurrentUser = (account: StoredAccount) => {
  const currentUser = stripPassword(account);
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
  localStorage.setItem(ROLE_KEY, currentUser.role);

  const demoWedding = demoWeddingsByAccountId[account.id];
  if (demoWedding) {
    localStorage.setItem("everafter_venue", demoWedding.venue);
    localStorage.setItem("everafter_event", JSON.stringify(demoWedding));
  } else {
    const existingWedding = getSharedEvents().find((event) =>
      event.ownerId === account.id ||
      event.ownerEmail === account.email ||
      event.createdBy === account.email,
    );

    if (existingWedding) {
      localStorage.setItem("everafter_venue", existingWedding.venue);
      localStorage.setItem("everafter_event", JSON.stringify(existingWedding));
    } else {
      localStorage.removeItem("everafter_venue");
      localStorage.removeItem("everafter_event");
    }
  }

  return currentUser;
};

export const signOut = () => {
  localStorage.removeItem(CURRENT_USER_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem("everafter_venue");
  localStorage.removeItem("everafter_event");
};

export const registerPlannerAccount = ({
  email,
  password,
  firstName,
  lastName,
}: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}) => {
  const normalizedEmail = normalizeEmail(email);
  const accounts = getStoredAccounts();

  if (normalizedEmail === ADMIN_EMAIL) {
    throw new Error("This email is reserved for the admin account.");
  }

  if (accounts.some((account) => normalizeEmail(account.email) === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }

  const account: StoredAccount = {
    id: makeId(),
    email: normalizedEmail,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    role: "planner",
    password,
    createdAt: new Date().toISOString(),
  };

  writeStoredAccounts([...accounts, account]);
  return setCurrentUser(account);
};

export const signIn = ({ email, password }: { email: string; password: string }) => {
  const normalizedEmail = normalizeEmail(email);
  const accounts = getStoredAccounts();
  const account = accounts.find(
    (item) => normalizeEmail(item.email) === normalizedEmail && item.password === password,
  );

  if (!account) {
    throw new Error("Email or password is incorrect.");
  }

  const signedInAccount = { ...account, lastLoginAt: new Date().toISOString() };
  writeStoredAccounts(
    accounts.map((item) => (item.id === signedInAccount.id ? signedInAccount : item)),
  );

  return setCurrentUser(signedInAccount);
};

export const getSharedEvents = (): SharedEvent[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(EVENTS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const setSharedEvents = (events: SharedEvent[]) => {
  localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
};

export const saveCurrentWedding = ({
  name,
  date,
  guestCount,
  venue,
  venueId,
}: {
  name: string;
  date: string;
  guestCount: number;
  venue: string;
  venueId?: number | null;
}) => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    throw new Error("Please sign in before setting up a wedding.");
  }

  const now = new Date().toISOString();
  const ownerName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
  const events = getSharedEvents();
  const existing = events.find((event) => event.ownerId === currentUser.id);

  const wedding: SharedEvent = {
    id: existing?.id ?? Date.now(),
    name,
    type: "Wedding",
    date,
    venueId: venueId ?? null,
    venue,
    guestCount,
    status: existing?.status ?? "pending",
    createdBy: ownerName || currentUser.email,
    ownerId: currentUser.id,
    ownerName,
    ownerEmail: currentUser.email,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const nextEvents = existing
    ? events.map((event) => (event.id === existing.id ? wedding : event))
    : [...events, wedding];

  setSharedEvents(nextEvents);
  localStorage.setItem("everafter_venue", venue);
  localStorage.setItem("everafter_event", JSON.stringify(wedding));

  return wedding;
};
