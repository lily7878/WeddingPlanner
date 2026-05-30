import { getCurrentUser } from "@/lib/storage";
import { api } from "@/lib/api";
import { getCurrentWeddingEvent } from "@/lib/weddingData";

export type TodoPriority = "high" | "medium" | "low";

export interface WeddingTodo {
  id: number;
  text: string;
  completed: boolean;
  priority: TodoPriority;
  category: string;
  dueDate?: Date;
}

const TODOS_PREFIX = "everafter_todos";
const DEMO_SEED_VERSION = "rich-ana-2026-05-07";

const demoTodosByAccountId: Record<string, WeddingTodo[]> = {
  "planner-ana": [
    makeTodo(1, "Confirm final guest list with both families", true, "high", "Guests", "2026-05-10"),
    makeTodo(2, "Send save-the-dates to pending guests", true, "high", "Invitations", "2026-05-12"),
    makeTodo(3, "Approve floral moodboard and ceremony arch", false, "high", "Decor", "2026-05-15"),
    makeTodo(4, "Choose final cake flavors after tasting", false, "medium", "Cake", "2026-05-18"),
    makeTodo(5, "Pay second advance for photo and video team", false, "high", "Vendors", "2026-05-20"),
    makeTodo(6, "Book transportation for family and bridal party", false, "medium", "Transportation", "2026-05-22"),
    makeTodo(7, "Finalize table plan with godparents at head table", false, "high", "Seating", "2026-05-25"),
    makeTodo(8, "Collect dietary restrictions from pending guests", false, "medium", "Guests", "2026-05-27"),
    makeTodo(9, "Print seating chart and welcome sign", false, "medium", "Decor", "2026-06-01"),
    makeTodo(10, "Confirm DJ playlist and first dance song", false, "medium", "Music", "2026-06-03"),
    makeTodo(11, "Prepare wedding favors and gift tags", false, "low", "Details", "2026-06-05"),
    makeTodo(12, "Confirm final menu counts with venue", false, "high", "Catering", "2026-06-08"),
    makeTodo(13, "Schedule makeup and hair timeline", false, "medium", "Beauty", "2026-06-10"),
    makeTodo(14, "Pack emergency kit for wedding day", false, "low", "Details", "2026-06-18"),
  ],
};

function makeTodo(
  id: number,
  text: string,
  completed: boolean,
  priority: TodoPriority,
  category: string,
  dueDate?: string,
): WeddingTodo {
  return {
    id,
    text,
    completed,
    priority,
    category,
    dueDate: dueDate ? new Date(dueDate) : undefined,
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUserScope() {
  return getCurrentUser()?.id || "anonymous";
}

function getScopedKey(prefix: string) {
  return `${prefix}_${getUserScope()}`;
}

function shouldRefreshDemoSeed(prefix: string) {
  const user = getCurrentUser();
  return user?.id === "planner-ana" && localStorage.getItem(getScopedKey(`${prefix}_seed_version`)) !== DEMO_SEED_VERSION;
}

function markDemoSeedRefreshed(prefix: string) {
  const user = getCurrentUser();
  if (user?.id === "planner-ana") {
    localStorage.setItem(getScopedKey(`${prefix}_seed_version`), DEMO_SEED_VERSION);
  }
}

function getDemoTodoSeed() {
  const user = getCurrentUser();
  if (!user) {
    return [];
  }

  return demoTodosByAccountId[user.id]?.map((todo) => ({ ...todo })) || [];
}

function normalizeTodo(raw: any): WeddingTodo {
  const safePriority: TodoPriority = ["high", "medium", "low"].includes(raw?.priority)
    ? raw.priority
    : "medium";

  return {
    id: Number(raw?.id) || Date.now(),
    text: String(raw?.text || "Wedding task"),
    completed: Boolean(raw?.completed),
    priority: safePriority,
    category: String(raw?.category || "General"),
    dueDate: raw?.dueDate ? new Date(raw.dueDate) : undefined,
  };
}

function serializeTodo(todo: WeddingTodo) {
  return {
    ...todo,
    dueDate: todo.dueDate ? todo.dueDate.toISOString() : undefined,
  };
}

export function getTodos() {
  const key = getScopedKey(TODOS_PREFIX);
  const stored = readJson<any[] | null>(key, null);

  if (shouldRefreshDemoSeed(TODOS_PREFIX)) {
    const seeded = getDemoTodoSeed();
    writeJson(key, seeded.map(serializeTodo));
    markDemoSeedRefreshed(TODOS_PREFIX);
    return seeded;
  }

  if (Array.isArray(stored)) {
    const todos = stored.map(normalizeTodo);
    writeJson(key, todos.map(serializeTodo));
    return todos;
  }

  const seeded = getDemoTodoSeed();
  writeJson(key, seeded.map(serializeTodo));
  markDemoSeedRefreshed(TODOS_PREFIX);
  return seeded;
}

export function saveTodos(todos: WeddingTodo[]) {
  writeJson(getScopedKey(TODOS_PREFIX), todos.map(serializeTodo));

  const eventId = getCurrentWeddingEvent()?.id;
  if (eventId) {
    void api.syncEventTodos(eventId, todos).catch(() => undefined);
  }
}
