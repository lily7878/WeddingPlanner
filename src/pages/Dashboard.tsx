import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import OverviewTab from "@/components/dashboard/OverviewTab";
import GuestsTab from "@/components/dashboard/GuestsTab";
import VenueTab from "@/components/dashboard/VenueTab";
import MenusTab from "@/components/dashboard/MenusTab";
import TableOrganization from "@/components/dashboard/TableOrganization";
import TodoList from "@/components/dashboard/TodoList";
import VendorsTab from "@/components/dashboard/VendorsTab";
import BudgetTab from "@/components/dashboard/BudgetTab";
import { Button } from "@/components/ui/button";
import { Heart, LogOut } from "lucide-react";
import { getCurrentUser, signOut } from "@/lib/storage";

const tabs: Record<string, React.ComponentType> = {
  overview: OverviewTab,
  guests: GuestsTab,
  venue: VenueTab,
  menus: MenusTab,
  tables: TableOrganization,
  todo: TodoList,
  vendors: VendorsTab,
  budget: BudgetTab,
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
      navigate("/");
      return;
    }

    if (currentUser.role === "admin") {
      navigate("/admin-dashboard");
    }
  }, [navigate]);
  const ActiveComponent = tabs[activeTab];

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-background via-sage-light/20 to-background">
      <DashboardSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="bg-white/60 backdrop-blur-xl border-b border-border px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center">
              <Heart className="w-5 h-5 text-sage-dark" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-sage-dark">
                Wedding Dashboard
              </h1>
              <p className="text-xs text-muted-foreground">
                Manage your guests, venue, menus and planning details
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl"
          >
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </header>
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <ActiveComponent />
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
