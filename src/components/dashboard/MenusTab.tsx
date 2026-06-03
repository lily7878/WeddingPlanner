import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Beef, CakeSlice, CheckCircle2, Leaf, Soup, Users, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";
import {
  getBookedMenuIds,
  getMenuCatalog,
  getGuests,
  refreshMenuCatalog,
  toggleBookedMenu,
  type WeddingMenu,
} from "@/lib/weddingData";
import { toast } from "sonner";

const typeLabels: Record<WeddingMenu["type"], string> = {
  traditional: "Traditional",
  vegan: "Vegan",
  vegetarian: "Vegetarian",
  fasting: "Fasting",
};

const typeIcons: Record<WeddingMenu["type"], typeof UtensilsCrossed> = {
  traditional: Beef,
  vegan: Leaf,
  vegetarian: CakeSlice,
  fasting: UtensilsCrossed,
};

const typeStyles: Record<WeddingMenu["type"], string> = {
  traditional: "bg-rose-100 text-rose-700 border-rose-200",
  vegan: "bg-emerald-100 text-emerald-700 border-emerald-200",
  vegetarian: "bg-lime-100 text-lime-700 border-lime-200",
  fasting: "bg-amber-100 text-amber-700 border-amber-200",
};

const tierStyles: Record<WeddingMenu["tier"], string> = {
  simple: "bg-sage-light text-sage-dark border-sage-light",
  premium: "bg-gold/15 text-amber-700 border-gold/40",
};

const sectionIcons: Record<WeddingMenu["sections"][number]["title"], typeof UtensilsCrossed> = {
  Appetizer: UtensilsCrossed,
  "Soup / Broth": Soup,
  "Main Course": Beef,
  Dessert: CakeSlice,
  Dinner: Leaf,
};

const MenusTab = () => {
  const [menus, setMenus] = useState<WeddingMenu[]>(() => getMenuCatalog());
  const [bookedMenuIds, setBookedMenuIds] = useState(() => getBookedMenuIds(getMenuCatalog()));
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<WeddingMenu["type"] | "all">("all");
  const [tierFilter, setTierFilter] = useState<WeddingMenu["tier"] | "all">("all");
  const [menusLoading, setMenusLoading] = useState(false);
  const [menusError, setMenusError] = useState("");

  const guests = getGuests();
  const selectedMenu = menus.find((menu) => menu.id === selectedMenuId);
  const guestsWithMenu = guests.filter((guest) => Boolean(guest.menuId));
  const guestsWithoutMenu = guests.length - guestsWithMenu.length;
  const bookedMenuStats = bookedMenuIds
    .map((menuId) => menus.find((menu) => menu.id === menuId))
    .filter(Boolean)
    .map((menu) => {
      const assignedGuests = guests.filter((guest) => guest.menuId === menu.id);

      return {
        menu,
        assigned: assignedGuests.length,
        confirmed: assignedGuests.filter((guest) => guest.status === "confirmed").length,
      };
    });
  const filteredMenus = menus.filter((menu) => {
    const matchesType = typeFilter === "all" || menu.type === typeFilter;
    const matchesTier = tierFilter === "all" || menu.tier === tierFilter;
    return matchesType && matchesTier;
  });

  useEffect(() => {
    let isMounted = true;
    setMenusLoading(menus.length === 0);
    setMenusError("");

    refreshMenuCatalog()
      .then((remoteMenus) => {
        if (!isMounted) {
          return;
        }

        setMenus(remoteMenus);
        setBookedMenuIds(getBookedMenuIds(remoteMenus));
        setSelectedMenuId((currentMenuId) =>
          currentMenuId && remoteMenus.some((menu) => menu.id === currentMenuId)
            ? currentMenuId
            : null,
        );
      })
      .catch((error) => {
        if (!isMounted) {
          return;
        }

        setMenusError(error instanceof Error ? error.message : "Could not load menus from database.");
      })
      .finally(() => {
        if (isMounted) {
          setMenusLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleBooked = (menuId: string) => {
    const selectedMenu = menus.find((menu) => menu.id === menuId);
    const replacedMenu = selectedMenu
      ? bookedMenuIds
          .map((bookedMenuId) => menus.find((menu) => menu.id === bookedMenuId))
          .find((menu) => menu && menu.type === selectedMenu.type && menu.id !== menuId)
      : undefined;
    const nextMenuIds = toggleBookedMenu(menuId, menus);
    setBookedMenuIds(nextMenuIds);

    if (!nextMenuIds.includes(menuId)) {
      toast.success("Menu unbooked");
    } else if (replacedMenu) {
      toast.success(`${selectedMenu?.name} replaced ${replacedMenu.name} for ${typeLabels[replacedMenu.type]}`);
    } else {
      toast.success("Menu booked");
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-sage-dark">Menu Selection</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Menus available from the database for every event hall.
        </p>
      </div>

      {menusLoading && (
        <div className="glass-card p-8 text-center text-sm text-muted-foreground">
          Loading menus from database...
        </div>
      )}

      {!menusLoading && menusError && menus.length === 0 && (
        <div className="glass-card p-8 text-center text-sm text-muted-foreground">
          {menusError}
        </div>
      )}

      <div className="glass-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-sage-dark">Menu Assignment Stats</h3>
            <p className="text-sm text-muted-foreground">Guests assigned to each booked menu.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="border-sage-light bg-white/60 text-sage-dark">
              {guestsWithMenu.length} assigned
            </Badge>
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
              {guestsWithoutMenu} without menu
            </Badge>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {bookedMenuStats.map(({ menu, assigned, confirmed }) => {
            const Icon = typeIcons[menu.type];

            return (
              <div key={menu.id} className="rounded-xl bg-white/50 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-light">
                    <Icon className="h-5 w-5 text-sage-dark" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{menu.name}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(menu.pricePerPerson)}/person</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-lg bg-white/55 px-3 py-2 text-sm">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    Guests
                  </span>
                  <span className="font-display text-lg font-bold text-sage-dark">{assigned}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{confirmed} confirmed</p>
              </div>
            );
          })}
          {bookedMenuStats.length === 0 && (
            <div className="rounded-xl bg-white/50 p-4 text-sm text-muted-foreground md:col-span-2 xl:col-span-4">
              No booked menus yet.
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {(["all", "traditional", "vegan", "vegetarian", "fasting"] as const).map((type) => (
          <button
            key={type}
            onClick={() => setTypeFilter(type)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-all",
              typeFilter === type
                ? "border-sage bg-sage-light text-sage-dark"
                : "border-border bg-white/40 text-muted-foreground hover:border-sage",
            )}
          >
            {type === "all" ? "All types" : typeLabels[type]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {(["all", "simple", "premium"] as const).map((tier) => (
          <button
            key={tier}
            onClick={() => setTierFilter(tier)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-all",
              tierFilter === tier
                ? "border-sage bg-sage text-white"
                : "border-border bg-white/40 text-muted-foreground hover:border-sage",
            )}
          >
            {tier === "all" ? "All tiers" : tier}
          </button>
        ))}
      </div>

      {!selectedMenu ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredMenus.map((menu, index) => {
            const Icon = typeIcons[menu.type];
            const isBooked = bookedMenuIds.includes(menu.id);

            return (
              <motion.div
                key={menu.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  "glass-card relative p-5 transition-all border-2",
                  isBooked ? "border-emerald-500 shadow-lg" : "border-transparent",
                )}
              >
                {isBooked && (
                  <div className="absolute right-3 top-3">
                    <Badge className="bg-emerald-600 text-white">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Booked
                    </Badge>
                  </div>
                )}

                <div className="flex items-start gap-3 pr-24">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-light">
                    <Icon className="h-5 w-5 text-sage-dark" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-semibold text-foreground">{menu.name}</h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge variant="outline" className={typeStyles[menu.type]}>
                        {typeLabels[menu.type]}
                      </Badge>
                      <Badge variant="outline" className={tierStyles[menu.tier]}>
                        {menu.tier}
                      </Badge>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-muted-foreground">{menu.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {menu.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-white/60 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <Button
                    onClick={() => setSelectedMenuId(menu.id)}
                    variant="outline"
                    className="h-11 flex-1 rounded-xl border-2 border-sage font-semibold text-sage-dark hover:bg-sage-light"
                  >
                    View Menu
                  </Button>
                  <Button
                    onClick={() => handleToggleBooked(menu.id)}
                    className={cn(
                      "h-11 flex-1 rounded-xl font-bold text-white shadow-md",
                      isBooked
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-rose-500 shadow-rose-200 hover:bg-rose-600",
                    )}
                  >
                    {isBooked ? "Booked" : "Book Menu"}
                  </Button>
                </div>

                <p className="mt-3 font-display text-xl font-bold text-sage-dark">
                  {formatCurrency(menu.pricePerPerson)}
                  <span className="text-xs font-normal text-muted-foreground">/person</span>
                </p>
              </motion.div>
            );
          })}
          {!menusLoading && filteredMenus.length === 0 && menus.length > 0 && (
            <div className="glass-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
              No menus match the selected filters.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-sage-dark">{selectedMenu.name}</h3>
              <p className="text-sm text-muted-foreground">
                {typeLabels[selectedMenu.type]} - {selectedMenu.tier} - {formatCurrency(selectedMenu.pricePerPerson)}/person
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => handleToggleBooked(selectedMenu.id)}
                className={cn(
                  "h-11 rounded-xl font-bold text-white shadow-md",
                  bookedMenuIds.includes(selectedMenu.id)
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-500 shadow-rose-200 hover:bg-rose-600",
                )}
              >
                {bookedMenuIds.includes(selectedMenu.id) ? "Booked" : "Book This Menu"}
              </Button>
              <Button variant="ghost" onClick={() => setSelectedMenuId(null)} className="rounded-xl text-sage-dark hover:bg-sage-light/50">
                Back
              </Button>
            </div>
          </div>

          <div className="glass-card p-5">
            <p className="text-sm leading-6 text-muted-foreground">{selectedMenu.description}</p>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {selectedMenu.sections.map((section, index) => {
                const SectionIcon = sectionIcons[section.title];

                return (
                  <motion.div
                    key={section.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="rounded-xl bg-white/55 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-light">
                        <SectionIcon className="h-4 w-4 text-sage-dark" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">{section.title}</p>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {section.items.map((item) => (
                        <li key={item} className="text-sm text-muted-foreground">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenusTab;
