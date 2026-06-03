import type { SharedEvent } from "@/lib/storage";
import type { BudgetItem } from "@/lib/budgetService";
import type { WeddingTodo } from "@/lib/todoService";
import type { DashboardGuest, WeddingMenu, WeddingVendor } from "@/lib/weddingData";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export interface EventHall {
  id: number;
  name: string;
  type: string;
  address: string;
  phone?: string;
  website?: string;
  minCapacity: number;
  maxCapacity: number;
  price?: number;
  estimatedPrice?: number;
  latitude?: number | null;
  longitude?: number | null;
  image?: string;
  amenities?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface AvailableVenueFilters {
  date: string;
  guestCount: number;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof body === "object" && body && "message" in body
        ? String(body.message)
        : "Request failed";
    throw new Error(message);
  }

  return body as T;
}

export const api = {
  getEvents() {
    return request<SharedEvent[]>("/api/Events");
  },
  getEvent(eventId: number) {
    return request<SharedEvent>(`/api/Events/${eventId}`);
  },
  createEvent(event: Omit<SharedEvent, "id">) {
    return request<SharedEvent>("/api/Events", {
      method: "POST",
      body: JSON.stringify(event),
    });
  },
  updateEvent(eventId: number, event: Partial<SharedEvent>) {
    return request<SharedEvent>(`/api/Events/${eventId}`, {
      method: "POST",
      body: JSON.stringify(event),
    });
  },
  getEventGuests(eventId: number) {
    return request<DashboardGuest[]>(`/api/Events/${eventId}/Guests`);
  },
  syncEventGuests(eventId: number, guests: DashboardGuest[]) {
    return request<DashboardGuest[]>(`/api/Events/${eventId}/Guests/sync`, {
      method: "POST",
      body: JSON.stringify({ guests }),
    });
  },
  async getEventTodos(eventId: number) {
    const todos = await request<Array<Omit<WeddingTodo, "dueDate"> & { dueDate?: string }>>(
      `/api/Events/${eventId}/Todos`,
    );
    return todos.map((todo) => ({
      ...todo,
      dueDate: todo.dueDate ? new Date(todo.dueDate) : undefined,
    }));
  },
  syncEventTodos(eventId: number, todos: WeddingTodo[]) {
    return request<WeddingTodo[]>(`/api/Events/${eventId}/Todos/sync`, {
      method: "POST",
      body: JSON.stringify({ todos }),
    });
  },
  getEventVendors(eventId: number) {
    return request<WeddingVendor[]>(`/api/Events/${eventId}/Vendors`);
  },
  syncEventVendors(eventId: number, vendors: WeddingVendor[]) {
    return request<WeddingVendor[]>(`/api/Events/${eventId}/Vendors/sync`, {
      method: "POST",
      body: JSON.stringify({ vendors }),
    });
  },
  getEventBudgetItems(eventId: number) {
    return request<BudgetItem[]>(`/api/Events/${eventId}/BudgetItems`);
  },
  syncEventBudgetItems(eventId: number, items: BudgetItem[]) {
    return request<BudgetItem[]>(`/api/Events/${eventId}/BudgetItems/sync`, {
      method: "POST",
      body: JSON.stringify({ items }),
    });
  },
  getVenues() {
    return request<EventHall[]>("/api/Venues");
  },
  getMenus() {
    return request<WeddingMenu[]>("/api/Menus");
  },
  createMenu(menu: Omit<WeddingMenu, "id">) {
    return request<WeddingMenu>("/api/Menus", {
      method: "POST",
      body: JSON.stringify(menu),
    });
  },
  getAvailableVenues({ date, guestCount }: AvailableVenueFilters) {
    const params = new URLSearchParams({
      date,
      guestCount: String(guestCount),
    });
    return request<EventHall[]>(`/api/Venues/available?${params.toString()}`);
  },
  createVenue(venue: Omit<EventHall, "id" | "createdAt" | "updatedAt">) {
    return request<EventHall>("/api/Venues", {
      method: "POST",
      body: JSON.stringify(venue),
    });
  },
};
