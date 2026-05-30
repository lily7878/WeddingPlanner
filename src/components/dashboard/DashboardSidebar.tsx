import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import {
  Users, MapPin, UtensilsCrossed, LayoutGrid, ListTodo,
  ShoppingBag, DollarSign, Heart, LogOut, LayoutDashboard,
} from "lucide-react";
import { signOut } from "@/lib/storage";

const tabs = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "guests", label: "Guests", icon: Users },
  { id: "venue", label: "Venue", icon: MapPin },
  { id: "menus", label: "Menus", icon: UtensilsCrossed },
  { id: "tables", label: "Table Plan", icon: LayoutGrid },
  { id: "todo", label: "To-Do List", icon: ListTodo },
  { id: "vendors", label: "Vendors", icon: ShoppingBag },
  { id: "budget", label: "Budget", icon: DollarSign },
];

interface Props {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const DashboardSidebar = ({ activeTab, onTabChange }: Props) => {
  const navigate = useNavigate();
  return (
    <aside className="w-64 min-h-screen bg-white/60 backdrop-blur-xl border-r border-border p-4 flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2 px-3 mb-8">
        <div className="w-9 h-9 rounded-full bg-sage/20 flex items-center justify-center">
          <Heart className="w-5 h-5 text-sage-dark" />
        </div>
        <span className="font-display font-bold text-lg text-sage-dark">
          EverAfter
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
              activeTab === tab.id
                ? "bg-sage-light text-sage-dark ring-1 ring-sage/30 shadow-sm"
                : "text-muted-foreground hover:bg-sage-light/50 hover:text-foreground"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Logout */}
      <button onClick={() => { signOut(); navigate("/"); }} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all mt-2">
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>
    </aside>
  );
};

export default DashboardSidebar;
