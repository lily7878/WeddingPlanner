import { useEffect, useState } from "react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Plus, Check, Trash2, Flag, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { getTodos, saveTodos, type WeddingTodo } from "@/lib/todoService";
import { api } from "@/lib/api";
import { getCurrentWeddingEvent } from "@/lib/weddingData";

const priorityConfig = {
  high: { color: "text-red-500", bg: "bg-red-50 border-red-200", label: "High" },
  medium: { color: "text-amber-500", bg: "bg-amber-50 border-amber-200", label: "Medium" },
  low: { color: "text-sage", bg: "bg-sage-light border-sage", label: "Low" },
};

const TodoList = () => {
  const [todos, setTodos] = useState<WeddingTodo[]>(() => getTodos());
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [newText, setNewText] = useState("");
  const [newPriority, setNewPriority] = useState<WeddingTodo["priority"]>("medium");
  const [newDueDate, setNewDueDate] = useState<Date | undefined>();
  const [filterPriority, setFilterPriority] = useState<string>("all");

  useEffect(() => {
    const eventId = getCurrentWeddingEvent()?.id;
    if (!eventId) {
      return;
    }

    let isMounted = true;
    api.getEventTodos(eventId)
      .then((remoteTodos) => {
        if (isMounted) {
          setTodos(remoteTodos);
          if (remoteTodos.length > 0 || todos.length > 0) {
            saveTodos(remoteTodos);
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) {
          setRemoteLoaded(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const commitTodos = (nextTodos: WeddingTodo[]) => {
    setTodos(nextTodos);
    saveTodos(nextTodos);
  };

  const addTodo = () => {
    if (!newText.trim()) {
      toast.error("Enter a task");
      return;
    }

    commitTodos([
      ...todos,
      {
        id: Date.now(),
        text: newText.trim(),
        completed: false,
        priority: newPriority,
        category: "General",
        dueDate: newDueDate,
      },
    ]);
    setNewText("");
    setNewDueDate(undefined);
    toast.success("Task added!");
  };

  const toggleTodo = (id: number) => {
    commitTodos(todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)));
  };

  const removeTodo = (id: number) => {
    commitTodos(todos.filter((todo) => todo.id !== id));
  };

  const isOverdue = (todo: WeddingTodo) => {
    if (!todo.dueDate || todo.completed) return false;
    return new Date(todo.dueDate) < new Date(new Date().toDateString());
  };

  const filtered = todos.filter((todo) => filterPriority === "all" || todo.priority === filterPriority);
  const completed = todos.filter((todo) => todo.completed).length;
  const progress = todos.length ? (completed / todos.length) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="glass-card p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-sage-dark">To-Do List</h2>
          <span className="text-sm font-medium text-muted-foreground">
            {completed}/{todos.length} completed
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-sage-light">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-sage to-sage-dark"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.25 }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          value={newText}
          onChange={(event) => setNewText(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && addTodo()}
          placeholder="Add a new task..."
          className="min-w-[200px] flex-1 border-sage-light bg-white/50"
        />
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-[150px] justify-start border-sage-light bg-white/50 text-left font-normal",
                !newDueDate && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {newDueDate ? format(newDueDate, "MMM d, yyyy") : "Due date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={newDueDate} onSelect={setNewDueDate} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>
        <Select value={newPriority} onValueChange={(value) => setNewPriority(value as WeddingTodo["priority"])}>
          <SelectTrigger className="w-[120px] border-sage-light bg-white/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={addTodo} className="rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700">
          <Plus className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex gap-2">
        {["all", "high", "medium", "low"].map((priority) => (
          <button
            key={priority}
            onClick={() => setFilterPriority(priority)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium capitalize transition-all",
              filterPriority === priority
                ? "bg-sage text-primary-foreground"
                : "bg-sage-light/50 text-muted-foreground hover:bg-sage-light",
            )}
          >
            {priority === "all" ? "All" : priority}
          </button>
        ))}
      </div>

      <motion.div layout className="space-y-2">
        <AnimatePresence initial={false}>
          {filtered.map((todo) => (
            <motion.div
              key={todo.id}
              layout
              initial={remoteLoaded ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={cn(
                "glass-card group flex items-center gap-3 p-4",
                todo.completed && "opacity-60",
                isOverdue(todo) && "border-red-300 bg-red-50/30",
              )}
            >
              <button
                onClick={() => toggleTodo(todo.id)}
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                  todo.completed
                    ? "border-sage bg-sage text-white"
                    : "border-sage-light hover:border-sage",
                )}
              >
                {todo.completed && <Check className="h-3.5 w-3.5" />}
              </button>
              <span className={cn("flex-1 text-sm", todo.completed && "text-muted-foreground line-through")}>
                {todo.text}
              </span>
              {todo.dueDate && (
                <span className={cn(
                  "flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs",
                  isOverdue(todo) ? "border-red-200 bg-red-50 text-red-600" : "border-blue-200 bg-blue-50 text-blue-600",
                )}>
                  <CalendarIcon className="h-3 w-3" />
                  {format(new Date(todo.dueDate), "MMM d")}
                </span>
              )}
              <span className={cn("rounded-full border px-2 py-0.5 text-xs", priorityConfig[todo.priority].bg)}>
                <Flag className={cn("mr-1 inline h-3 w-3", priorityConfig[todo.priority].color)} />
                {priorityConfig[todo.priority].label}
              </span>
              <span className="hidden text-xs text-muted-foreground sm:block">{todo.category}</span>
              <button
                onClick={() => removeTodo(todo.id)}
                className="p-1 text-muted-foreground opacity-0 transition-all hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default TodoList;
