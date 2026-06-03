import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, DollarSign, TrendingUp, TrendingDown, Wallet, Trash2, Pencil, Check, X, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  BUDGET_CATEGORIES,
  getBudgetItems,
  getBudgetSummary,
  saveBudgetItems,
  type BudgetItem,
} from "@/lib/budgetService";
import { formatCurrency } from "@/lib/formatters";
import {
  getCurrentWeddingEvent,
  getMenuCatalog,
  refreshMenuCatalog,
  refreshVenueCatalog,
  getTotalBudget,
  saveTotalBudget,
  type WeddingMenu,
} from "@/lib/weddingData";
import { api } from "@/lib/api";

const BudgetTab = () => {
  const [items, setItems] = useState<BudgetItem[]>(() => getBudgetItems());
  const [menus, setMenus] = useState<WeddingMenu[]>(() => getMenuCatalog());
  const [totalBudget, setTotalBudget] = useState(() => getTotalBudget());
  const [budgetDraft, setBudgetDraft] = useState(() => {
    const storedBudget = getTotalBudget();
    return storedBudget ? String(storedBudget) : "";
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newItem, setNewItem] = useState({ name: "", category: "Other", estimated: "", actual: "" });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<{ name: string; estimated: string; actual: string; category: string }>({ name: "", estimated: "", actual: "", category: "" });

  const { allRows, automaticTotal, totalEstimated, totalPaid } = getBudgetSummary(items, menus);
  const remaining = totalBudget ? totalBudget - totalEstimated : 0;
  const pct = totalBudget ? Math.round((totalEstimated / totalBudget) * 100) : 0;

  useEffect(() => {
    const eventId = getCurrentWeddingEvent()?.id;
    if (!eventId) {
      return;
    }

    let isMounted = true;
    Promise.all([api.getEvent(eventId), api.getEventBudgetItems(eventId)])
      .then(([event, remoteItems]) => {
        if (!isMounted) {
          return;
        }

        if (typeof event.totalBudget === "number") {
          setTotalBudget(event.totalBudget);
          setBudgetDraft(String(event.totalBudget));
        }

        if (remoteItems.length > 0) {
          setItems(remoteItems);
          saveBudgetItems(remoteItems);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      refreshMenuCatalog(),
      refreshVenueCatalog().catch(() => undefined),
    ])
      .then(([remoteMenus]) => {
        if (isMounted) {
          setMenus(remoteMenus);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  const commitItems = (nextItems: BudgetItem[]) => {
    setItems(nextItems);
    saveBudgetItems(nextItems);
  };

  const handleSaveTotalBudget = () => {
    const parsedBudget = Number(budgetDraft);
    if (Number.isNaN(parsedBudget) || parsedBudget < 0) {
      toast.error("Enter a valid total budget");
      return;
    }

    setTotalBudget(saveTotalBudget(parsedBudget));
    toast.success("Total budget saved");
  };

  const addItem = () => {
    if (!newItem.name || !newItem.estimated) {
      toast.error("Enter name and estimated cost");
      return;
    }

    commitItems([
      ...items,
      {
        id: Date.now(),
        name: newItem.name,
        category: newItem.category,
        estimated: Number(newItem.estimated),
        actual: Number(newItem.actual) || 0,
        paid: false,
      },
    ]);
    setNewItem({ name: "", category: "Other", estimated: "", actual: "" });
    setDialogOpen(false);
    toast.success("Budget item added!");
  };

  const startEdit = (item: BudgetItem) => {
    setEditingId(item.id);
    setEditValues({ name: item.name, estimated: String(item.estimated), actual: String(item.actual), category: item.category });
  };

  const saveEdit = (id: number) => {
    commitItems(items.map((item) => (
      item.id === id
        ? { ...item, name: editValues.name, estimated: Number(editValues.estimated), actual: Number(editValues.actual), category: editValues.category }
        : item
    )));
    setEditingId(null);
    toast.success("Updated!");
  };

  const togglePaid = (id: number) => commitItems(items.map((item) => (item.id === id ? { ...item, paid: !item.paid } : item)));
  const removeItem = (id: number) => commitItems(items.filter((item) => item.id !== id));

  return (
    <div className="space-y-6">
      <div className="glass-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-sage-dark">Total Budget</h2>
            <p className="text-sm text-muted-foreground">
              Set the full wedding budget and compare it with venue, menu and manual costs.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[320px] sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label>Total Budget ($)</Label>
              <Input
                type="number"
                min="0"
                value={budgetDraft}
                onChange={(event) => setBudgetDraft(event.target.value)}
                className="mt-1 bg-white/50"
                placeholder="50000"
              />
            </div>
            <Button onClick={handleSaveTotalBudget} className="rounded-xl bg-sage text-white hover:bg-sage-dark">
              Save Budget
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Budget", value: totalBudget ? formatCurrency(totalBudget) : "Not set", icon: Wallet, color: "text-sage-dark" },
          { label: "Estimated Costs", value: formatCurrency(totalEstimated), icon: TrendingDown, color: "text-amber-600" },
          { label: "Auto Calculated", value: formatCurrency(automaticTotal), icon: Lock, color: "text-violet-600" },
          { label: "Budget Left", value: totalBudget ? formatCurrency(remaining) : "Set budget", icon: remaining >= 0 ? TrendingUp : DollarSign, color: !totalBudget || remaining >= 0 ? "text-sage" : "text-red-500" },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} className="glass-card p-4">
            <div className="flex items-center gap-3">
              <stat.icon className={cn("h-8 w-8", stat.color)} />
              <div>
                <p className="font-display text-xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="glass-card p-4">
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-muted-foreground">Budget Used</span>
          <span className={cn("font-bold", pct > 100 ? "text-red-500" : "text-sage-dark")}>
            {totalBudget ? `${pct}%` : "Set a total budget"}
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-muted">
          <motion.div
            className={cn("h-full rounded-full", pct > 100 ? "bg-red-400" : "bg-gradient-to-r from-sage to-emerald-400")}
            initial={{ width: 0 }}
            animate={{ width: `${totalBudget ? Math.min(pct, 100) : 0}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Paid so far: {formatCurrency(totalPaid)}
        </p>
      </div>

      <div className="flex justify-end">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-auto rounded-xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700">
              <Plus className="mr-2 h-5 w-5" /> Add Expense
            </Button>
          </DialogTrigger>
          <DialogContent className="glass">
            <DialogHeader><DialogTitle className="font-display">Add Budget Item</DialogTitle></DialogHeader>
            <div className="mt-4 space-y-3">
              <div><Label>Name</Label><Input value={newItem.name} onChange={(event) => setNewItem({ ...newItem, name: event.target.value })} className="mt-1 bg-white/50" /></div>
              <div>
                <Label>Category</Label>
                <Select value={newItem.category} onValueChange={(value) => setNewItem({ ...newItem, category: value })}>
                  <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                  <SelectContent>{BUDGET_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Estimated Cost ($)</Label><Input type="number" value={newItem.estimated} onChange={(event) => setNewItem({ ...newItem, estimated: event.target.value })} className="mt-1 bg-white/50" /></div>
              <div><Label>Actual Cost ($)</Label><Input type="number" value={newItem.actual} onChange={(event) => setNewItem({ ...newItem, actual: event.target.value })} className="mt-1 bg-white/50" /></div>
              <Button onClick={addItem} className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white shadow-lg hover:bg-emerald-700">Add Item</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="p-4 text-left text-xs font-medium uppercase text-muted-foreground">Item</th>
              <th className="p-4 text-left text-xs font-medium uppercase text-muted-foreground">Category</th>
              <th className="p-4 text-right text-xs font-medium uppercase text-muted-foreground">Estimated</th>
              <th className="p-4 text-right text-xs font-medium uppercase text-muted-foreground">Actual</th>
              <th className="p-4 text-center text-xs font-medium uppercase text-muted-foreground">Status</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {allRows.map((item) => (
              <tr key={item.id} className={cn("border-b border-border/50 transition-colors hover:bg-sage-light/20", item.auto && "bg-white/30")}>
                {editingId === item.id && !item.auto ? (
                  <>
                    <td className="p-3"><Input value={editValues.name} onChange={(event) => setEditValues({ ...editValues, name: event.target.value })} className="h-8 bg-white/50 text-sm" /></td>
                    <td className="p-3">
                      <Select value={editValues.category} onValueChange={(value) => setEditValues({ ...editValues, category: value })}>
                        <SelectTrigger className="h-8 bg-white/50 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{BUDGET_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
                      </Select>
                    </td>
                    <td className="p-3"><Input type="number" value={editValues.estimated} onChange={(event) => setEditValues({ ...editValues, estimated: event.target.value })} className="h-8 bg-white/50 text-right text-sm" /></td>
                    <td className="p-3"><Input type="number" value={editValues.actual} onChange={(event) => setEditValues({ ...editValues, actual: event.target.value })} className="h-8 bg-white/50 text-right text-sm" /></td>
                    <td className="p-3 text-center">
                      <div className="flex justify-center gap-1">
                        <button onClick={() => saveEdit(item.id)} className="rounded-md p-1 text-green-600 hover:bg-green-50"><Check className="h-4 w-4" /></button>
                        <button onClick={() => setEditingId(null)} className="rounded-md p-1 text-red-500 hover:bg-red-50"><X className="h-4 w-4" /></button>
                      </div>
                    </td>
                    <td></td>
                  </>
                ) : (
                  <>
                    <td className="p-4">
                      <p className="text-sm font-medium">{item.name}</p>
                      {item.details && <p className="mt-1 text-xs text-muted-foreground">{item.details}</p>}
                    </td>
                    <td className="p-4"><span className="rounded-full bg-sage-light px-2 py-0.5 text-xs text-sage-dark">{item.category}</span></td>
                    <td className="p-4 text-right text-sm">{formatCurrency(item.estimated)}</td>
                    <td className={cn("p-4 text-right text-sm font-medium", item.actual > item.estimated && "text-red-500")}>{item.actual ? formatCurrency(item.actual) : "Not set"}</td>
                    <td className="p-4 text-center">
                      {item.auto ? (
                        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">Auto</span>
                      ) : (
                        <button onClick={() => togglePaid(item.id)} className={cn("rounded-full px-3 py-1 text-xs font-medium transition-all", item.paid ? "bg-sage text-primary-foreground" : "bg-sage-light text-muted-foreground hover:bg-sage hover:text-primary-foreground")}>
                          {item.paid ? "Paid" : "Unpaid"}
                        </button>
                      )}
                    </td>
                    <td className="p-4">
                      {!item.auto && (
                        <div className="flex gap-1">
                          <button onClick={() => startEdit(item)} className="text-muted-foreground transition-colors hover:text-sage-dark"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => removeItem(item.id)} className="text-muted-foreground transition-colors hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      )}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BudgetTab;
