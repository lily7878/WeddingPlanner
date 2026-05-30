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
import { getCurrentUser } from "@/lib/storage";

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

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-background via-sage-light/20 to-background">
      <DashboardSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <ActiveComponent />
      </main>
    </div>
  );
};

export default Dashboard;
