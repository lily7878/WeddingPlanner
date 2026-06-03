import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Timer,
  UtensilsCrossed,
  Users,
  XCircle,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";
import { getBudgetSummary } from "@/lib/budgetService";
import {
  getBookedMenus,
  getCurrentWeddingEvent,
  getGuests,
  getGuestStats,
  getMenuCatalog,
  refreshMenuCatalog,
  refreshVenueCatalog,
  getTotalBudget,
  type WeddingMenu,
} from "@/lib/weddingData";

const formatDate = (date?: string) => {
  if (!date) {
    return "Date not set";
  }

  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
};

const getDaysUntil = (date?: string) => {
  if (!date) {
    return null;
  }

  const today = new Date();
  const eventDate = new Date(date);
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);

  return Math.ceil((eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const chartColors = ["#5f7f67", "#e0a84f", "#d97757", "#7c6f91", "#94a3b8"];

const OverviewTab = () => {
  const [menus, setMenus] = useState<WeddingMenu[]>(() => getMenuCatalog());
  const event = getCurrentWeddingEvent();
  const guests = getGuests();
  const stats = getGuestStats(guests);
  const bookedMenus = getBookedMenus(menus);
  const daysUntil = getDaysUntil(event?.date);
  const totalBudget = getTotalBudget();
  const { automaticRows, totalEstimated, totalPaid } = getBudgetSummary([], menus);
  const assignedGuests = guests.filter((guest) => guest.status === "confirmed" && guest.tableId).length;
  const confirmedGuests = guests.filter((guest) => guest.status === "confirmed");
  const menuCoverage = confirmedGuests.length
    ? Math.round((confirmedGuests.filter((guest) => Boolean(guest.menuId)).length / confirmedGuests.length) * 100)
    : 0;
  const budgetByCategory = automaticRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.category] = (acc[row.category] || 0) + row.estimated;
    return acc;
  }, {});
  const budgetChartData = Object.entries(budgetByCategory)
    .map(([name, value]) => ({ name, value }))
    .filter((item) => item.value > 0);
  const budgetLeft = totalBudget ? Math.max(totalBudget - totalEstimated, 0) : 0;

  if (budgetLeft > 0) {
    budgetChartData.push({ name: "Budget Left", value: budgetLeft });
  }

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

  const rsvpData = [
    { label: "Confirmed", value: stats.confirmed, color: "bg-emerald-500", textColor: "text-emerald-700" },
    { label: "Pending", value: stats.pending, color: "bg-amber-500", textColor: "text-amber-700" },
    { label: "Declined", value: stats.declined, color: "bg-rose-500", textColor: "text-rose-700" },
  ];

  const statCards = [
    { label: "Confirmed Guests", value: stats.confirmed, icon: CheckCircle2, color: "text-emerald-600" },
    { label: "Pending RSVP", value: stats.pending, icon: Clock, color: "text-amber-600" },
    { label: "Declined", value: stats.declined, icon: XCircle, color: "text-rose-500" },
    { label: "Booked Menus", value: bookedMenus.length, icon: UtensilsCrossed, color: "text-sage-dark" },
  ];

  const highlights = [
    {
      label: "Wedding Date",
      value: formatDate(event?.date),
      icon: CalendarDays,
    },
    {
      label: "Venue",
      value: event?.venue || "Venue not selected",
      icon: MapPin,
    },
    {
      label: "Estimated Guests",
      value: event?.guestCount ? `${event.guestCount} people` : `${stats.total} people`,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card overflow-hidden"
      >
        <div className="grid gap-6 p-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <Badge className="mb-4 bg-sage-light text-sage-dark hover:bg-sage-light">
              Wedding Dashboard
            </Badge>
            <h2 className="font-display text-3xl font-bold text-sage-dark">
              {event?.name || "Your Wedding"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {event?.venue
                ? `${event.venue} is selected, with ${stats.confirmed} confirmed guests and ${bookedMenus.length} booked menu package${bookedMenus.length === 1 ? "" : "s"}.`
                : `${stats.confirmed} guests are confirmed and ${bookedMenus.length} menu package${bookedMenus.length === 1 ? "" : "s"} are booked.`}
            </p>
          </div>

          <div className="rounded-2xl bg-sage-light/70 p-5 text-sage-dark">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/70">
                <Timer className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sage-dark/70">
                  Countdown
                </p>
                <p className="font-display text-3xl font-bold">
                  {daysUntil === null ? "--" : Math.max(daysUntil, 0)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-sage-dark/75">
              {daysUntil === null
                ? "Date not set"
                : daysUntil <= 0
                  ? "Wedding day"
                  : `days until ${formatDate(event?.date)}`}
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              <stat.icon className={cn("h-8 w-8", stat.color)} />
              <div>
                <p className="font-display text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="glass-card p-5">
          <h3 className="font-display text-lg font-semibold text-sage-dark">Essential Info</h3>
          <div className="mt-4 space-y-3">
            {highlights.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-xl bg-white/50 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-light">
                  <item.icon className="h-5 w-5 text-sage-dark" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-semibold text-foreground">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-sage-dark">Budget Overview</h3>
            <Badge variant="outline" className="border-sage-light text-sage-dark">
              {totalBudget ? `${Math.round((totalEstimated / totalBudget) * 100)}% used` : "Budget not set"}
            </Badge>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
            <div className="h-[180px]">
              {budgetChartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={budgetChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {budgetChartData.map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl bg-white/50 text-sm text-muted-foreground">
                  No budget data
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/50 p-3">
                  <p className="text-xs text-muted-foreground">Estimated</p>
                  <p className="mt-1 font-display text-lg font-bold text-sage-dark">{formatCurrency(totalEstimated)}</p>
                </div>
                <div className="rounded-xl bg-white/50 p-3">
                  <p className="text-xs text-muted-foreground">Paid</p>
                  <p className="mt-1 font-display text-lg font-bold text-emerald-700">{formatCurrency(totalPaid)}</p>
                </div>
              </div>
              {budgetChartData.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between gap-3 rounded-xl bg-white/45 px-3 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                    <span className="text-foreground">{item.name}</span>
                  </div>
                  <span className="font-semibold text-sage-dark">{formatCurrency(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="glass-card p-5">
          <h3 className="font-display text-lg font-semibold text-sage-dark">Guest RSVP Status</h3>
          <div className="mt-4 space-y-4">
            {rsvpData.map((item) => {
              const pct = stats.total ? Math.round((item.value / stats.total) * 100) : 0;

              return (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className={cn("font-semibold", item.textColor)}>{item.label}</span>
                    <span className="text-muted-foreground">{item.value} guests</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", item.color)} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-sage-dark">Planning Snapshot</h3>
            <Badge variant="outline" className="border-sage-light text-sage-dark">
              {menuCoverage}% menu assigned
            </Badge>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>Confirmed guests seated</span>
                <span>
                  {assignedGuests}/{stats.confirmed}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sage to-emerald-400"
                  style={{ width: `${stats.confirmed ? (assignedGuests / stats.confirmed) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>Menu choices assigned</span>
                <span>{menuCoverage}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blush-dark to-gold"
                  style={{ width: `${menuCoverage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {bookedMenus.slice(0, 4).map((menu) => (
                <div key={menu.id} className="rounded-xl bg-white/50 p-3">
                  <p className="text-sm font-semibold text-foreground">{menu.name}</p>
                  <p className="text-xs text-muted-foreground">{formatCurrency(menu.pricePerPerson)}/person</p>
                </div>
              ))}
              {bookedMenus.length === 0 && (
                <div className="rounded-xl bg-white/50 p-4 text-sm text-muted-foreground sm:col-span-2">
                  No menus booked yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
