import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  CalendarIcon,
  Building2,
  DollarSign,
  Heart,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  UtensilsCrossed,
  UserRound,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { api, EventHall } from "@/lib/api";
import {
  Account,
  SharedEvent,
  getAccounts,
  getCurrentUser,
  getSharedEvents,
  signOut,
} from "@/lib/storage";
import { saveMenuCatalog, type WeddingMenu } from "@/lib/weddingData";
import { toast } from "sonner";

const formatDate = (value?: string) => {
  if (!value) {
    return "Not set";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : format(date, "PPP");
};

const getAccountName = (account: Account) =>
  `${account.firstName} ${account.lastName}`.trim() || account.email;

const getEventOwner = (event: SharedEvent) =>
  event.ownerName || event.ownerEmail || event.createdBy || "Unknown account";

const menuTypes: Array<WeddingMenu["type"]> = ["traditional", "vegan", "vegetarian", "fasting"];
const menuTiers: Array<WeddingMenu["tier"]> = ["simple", "premium"];
const menuSectionTitles: Array<WeddingMenu["sections"][number]["title"]> = [
  "Appetizer",
  "Soup / Broth",
  "Main Course",
  "Dessert",
  "Dinner",
];

const Admin = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<Account[]>(() => getAccounts());
  const [events, setEvents] = useState<SharedEvent[]>(() => getSharedEvents());
  const [venues, setVenues] = useState<EventHall[]>([]);
  const [menus, setMenus] = useState<WeddingMenu[]>([]);
  const [activeView, setActiveView] = useState<"accounts" | "weddings" | "halls" | "menus">("accounts");
  const [query, setQuery] = useState("");
  const [currentUser] = useState(() => getCurrentUser());
  const [hallDialogOpen, setHallDialogOpen] = useState(false);
  const [menuDialogOpen, setMenuDialogOpen] = useState(false);
  const [newHall, setNewHall] = useState({
    name: "",
    type: "Event Hall",
    address: "",
    phone: "",
    website: "",
    minCapacity: "",
    maxCapacity: "",
    estimatedPrice: "",
    latitude: "",
    longitude: "",
    image: "",
    amenities: "",
  });
  const [newMenu, setNewMenu] = useState({
    name: "",
    type: "traditional" as WeddingMenu["type"],
    tier: "simple" as WeddingMenu["tier"],
    pricePerPerson: "",
    description: "",
    sections: "",
  });
  const [selectedEventId, setSelectedEventId] = useState<number | null>(() => {
    const firstEvent = getSharedEvents()[0];
    return firstEvent?.id ?? null;
  });

  useEffect(() => {
    if (!currentUser) {
      navigate("/");
      return;
    }

    if (currentUser.role !== "admin") {
      navigate("/dashboard");
      return;
    }

    const loadDashboardData = async () => {
      setAccounts(getAccounts());

      try {
        const [apiEvents, apiVenues, apiMenus] = await Promise.all([
          api.getEvents(),
          api.getVenues(),
          api.getMenus(),
        ]);
        setEvents(apiEvents);
        setVenues(apiVenues);
        setMenus(saveMenuCatalog(apiMenus));
      } catch (error) {
        setEvents(getSharedEvents());
        toast.error(
          error instanceof Error
            ? `API unavailable: ${error.message}`
            : "API unavailable. Showing local data.",
        );
      }
    };

    loadDashboardData();
  }, [currentUser, navigate]);

  useEffect(() => {
    if (events.length > 0 && !events.some((event) => event.id === selectedEventId)) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const plannerAccounts = accounts.filter((account) => account.role === "planner");
  const adminAccounts = accounts.filter((account) => account.role === "admin");
  const totalGuests = events.reduce((sum, event) => sum + Number(event.guestCount || 0), 0);
  const averageMenuPrice = menus.reduce((sum, menu) => sum + Number(menu.pricePerPerson || 0), 0) /
    Math.max(menus.length, 1);

  const eventCountsByOwner = useMemo(() => {
    return events.reduce<Record<string, number>>((acc, event) => {
      const key = event.ownerId || event.ownerEmail || event.createdBy;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }, [events]);

  const filteredAccounts = accounts.filter((account) => {
    const haystack = `${getAccountName(account)} ${account.email} ${account.role}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const filteredEvents = events.filter((event) => {
    const haystack = `${event.name} ${event.venue} ${event.ownerName} ${event.ownerEmail}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const filteredVenues = venues.filter((venue) => {
    const haystack = `${venue.name} ${venue.type} ${venue.address}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const filteredMenus = menus.filter((menu) => {
    const haystack = `${menu.name} ${menu.type} ${menu.tier} ${menu.description}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const selectedEvent =
    filteredEvents.find((event) => event.id === selectedEventId) || filteredEvents[0];

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  const handleCreateHall = async () => {
    if (!newHall.name || !newHall.address || !newHall.minCapacity || !newHall.maxCapacity) {
      toast.error("Name, address and capacity are required");
      return;
    }

    const latitude = newHall.latitude === "" ? null : Number(newHall.latitude);
    const longitude = newHall.longitude === "" ? null : Number(newHall.longitude);

    if (
      (latitude === null && longitude !== null) ||
      (latitude !== null && longitude === null)
    ) {
      toast.error("Latitude and longitude must be added together");
      return;
    }

    if (
      (latitude !== null && (Number.isNaN(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (Number.isNaN(longitude) || longitude < -180 || longitude > 180))
    ) {
      toast.error("Coordinates are outside the valid range");
      return;
    }

    try {
      const createdHall = await api.createVenue({
        name: newHall.name,
        type: newHall.type,
        address: newHall.address,
        phone: newHall.phone,
        website: newHall.website,
        minCapacity: Number(newHall.minCapacity),
        maxCapacity: Number(newHall.maxCapacity),
        estimatedPrice: Number(newHall.estimatedPrice) || 0,
        price: Number(newHall.estimatedPrice) || 0,
        latitude,
        longitude,
        image: newHall.image,
        amenities: newHall.amenities
          .split(",")
          .map((amenity) => amenity.trim())
          .filter(Boolean),
      });

      setVenues((currentVenues) => [...currentVenues, createdHall]);
      setNewHall({
        name: "",
        type: "Event Hall",
        address: "",
        phone: "",
        website: "",
        minCapacity: "",
        maxCapacity: "",
        estimatedPrice: "",
        latitude: "",
        longitude: "",
        image: "",
        amenities: "",
      });
      setHallDialogOpen(false);
      toast.success("Event hall added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add event hall");
    }
  };

  const parseMenuSections = () =>
    newMenu.sections
      .split("\n")
      .map((line) => {
        const [rawTitle, rawItems = ""] = line.split(":");
        const title = rawTitle.trim();
        const validTitle = menuSectionTitles.includes(title as WeddingMenu["sections"][number]["title"])
          ? title as WeddingMenu["sections"][number]["title"]
          : "Main Course";
        const items = rawItems
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);

        return { title: validTitle, items };
      })
      .filter((section) => section.items.length > 0);

  const handleCreateMenu = async () => {
    if (!newMenu.name || !newMenu.pricePerPerson) {
      toast.error("Name and price per person are required");
      return;
    }

    try {
      const createdMenu = await api.createMenu({
        name: newMenu.name,
        type: newMenu.type,
        tier: newMenu.tier,
        pricePerPerson: Number(newMenu.pricePerPerson),
        description: newMenu.description,
        sections: parseMenuSections(),
        tags: [],
      });
      const nextMenus = saveMenuCatalog([...menus, createdMenu]);

      setMenus(nextMenus);
      setNewMenu({
        name: "",
        type: "traditional",
        tier: "simple",
        pricePerPerson: "",
        description: "",
        sections: "",
      });
      setMenuDialogOpen(false);
      toast.success("Menu added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add menu");
    }
  };

  if (!currentUser || currentUser.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-sage-light/20 to-background">
      <header className="bg-white/60 backdrop-blur-xl border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-sage-dark" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl text-sage-dark">
              Admin Dashboard
            </h1>
            <p className="text-xs text-muted-foreground">
              View created accounts, weddings and planning details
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

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Accounts", value: accounts.length, icon: Users, color: "text-sage-dark" },
            { label: "Weddings", value: events.length, icon: Heart, color: "text-rose-600" },
            { label: "Event Halls", value: venues.length, icon: Building2, color: "text-violet-600" },
            { label: "Menus", value: menus.length, icon: UtensilsCrossed, color: "text-amber-600" },
            { label: "Total Guests", value: totalGuests, icon: CalendarIcon, color: "text-emerald-600" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-4 flex items-center gap-3"
            >
              <stat.icon className={cn("w-8 h-8", stat.color)} />
              <div>
                <p className="text-2xl font-bold font-display">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </section>

        <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex rounded-xl bg-sage-light/50 p-1 w-fit">
            <button
              type="button"
              onClick={() => setActiveView("accounts")}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                activeView === "accounts"
                  ? "bg-white text-sage-dark shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Accounts
            </button>
            <button
              type="button"
              onClick={() => setActiveView("weddings")}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                activeView === "weddings"
                  ? "bg-white text-sage-dark shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Weddings
            </button>
            <button
              type="button"
              onClick={() => setActiveView("halls")}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                activeView === "halls"
                  ? "bg-white text-sage-dark shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Event Halls
            </button>
            <button
              type="button"
              onClick={() => setActiveView("menus")}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                activeView === "menus"
                  ? "bg-white text-sage-dark shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Menus
            </button>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search accounts, weddings, halls or menus"
              className="pl-10 bg-white/70"
            />
          </div>
        </section>

        {activeView === "accounts" ? (
          <section className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
            <div className="space-y-3">
              {filteredAccounts.map((account, index) => {
                const eventKey = account.id || account.email;
                const weddingCount = eventCountsByOwner[eventKey] || eventCountsByOwner[account.email] || 0;

                return (
                  <motion.div
                    key={account.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="glass-card p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-sage-light flex items-center justify-center">
                        {account.role === "admin" ? (
                          <ShieldCheck className="w-6 h-6 text-sage-dark" />
                        ) : (
                          <UserRound className="w-6 h-6 text-sage-dark" />
                        )}
                      </div>
                      <div>
                        <h2 className="font-display font-semibold text-lg text-foreground">
                          {getAccountName(account)}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {account.email}
                          </span>
                          <span>Created {formatDate(account.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          "capitalize",
                          account.role === "admin"
                            ? "border-sage text-sage-dark bg-sage-light/50"
                            : "border-violet-200 text-violet-700 bg-violet-50",
                        )}
                      >
                        {account.role === "admin" ? "Admin" : "Couple / Planner"}
                      </Badge>
                      <Badge variant="secondary">
                        {weddingCount} wedding{weddingCount === 1 ? "" : "s"}
                      </Badge>
                    </div>
                  </motion.div>
                );
              })}

              {filteredAccounts.length === 0 && (
                <div className="glass-card p-10 text-center text-muted-foreground">
                  No accounts match your search.
                </div>
              )}
            </div>

            <aside className="glass-card p-5 h-fit">
              <h2 className="font-display text-lg font-semibold text-sage-dark">
                Account Summary
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Admin accounts</span>
                  <strong>{adminAccounts.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Couples / planners</span>
                  <strong>{plannerAccounts.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Accounts with weddings</span>
                  <strong>
                    {
                      plannerAccounts.filter(
                        (account) =>
                          eventCountsByOwner[account.id] || eventCountsByOwner[account.email],
                      ).length
                    }
                  </strong>
                </div>
              </div>
            </aside>
          </section>
        ) : activeView === "weddings" ? (
          <section className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
            <div className="space-y-3">
              {filteredEvents.map((event, index) => (
                <motion.button
                  key={event.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  onClick={() => setSelectedEventId(event.id)}
                  className={cn(
                    "glass-card p-5 w-full text-left flex flex-col gap-4 md:flex-row md:items-center md:justify-between transition-all",
                    selectedEvent?.id === event.id && "ring-2 ring-sage",
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-sage-light flex items-center justify-center">
                      <Heart className="w-6 h-6 text-sage-dark" />
                    </div>
                    <div>
                      <h2 className="font-display font-semibold text-lg text-foreground">
                        {event.name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="w-3 h-3" />
                          {formatDate(event.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {event.venue || "Venue not selected"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {event.guestCount} guests
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">by {getEventOwner(event)}</Badge>
                  </div>
                </motion.button>
              ))}

              {filteredEvents.length === 0 && (
                <div className="glass-card p-10 text-center text-muted-foreground">
                  No weddings match your search.
                </div>
              )}
            </div>

            <aside className="glass-card p-5 h-fit xl:sticky xl:top-6">
              <h2 className="font-display text-lg font-semibold text-sage-dark">
                Wedding Details
              </h2>

              {selectedEvent ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="text-xs uppercase font-semibold text-muted-foreground">
                      Wedding
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold">
                      {selectedEvent.name}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-white/60 p-3">
                      <p className="text-xs text-muted-foreground">Date</p>
                      <p className="font-semibold">{formatDate(selectedEvent.date)}</p>
                    </div>
                    <div className="rounded-xl bg-white/60 p-3">
                      <p className="text-xs text-muted-foreground">Guests</p>
                      <p className="font-semibold">{selectedEvent.guestCount}</p>
                    </div>
                    <div className="rounded-xl bg-white/60 p-3 col-span-2">
                      <p className="text-xs text-muted-foreground">Venue</p>
                      <p className="font-semibold">
                        {selectedEvent.venue || "Venue not selected"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/60 p-3 col-span-2">
                      <p className="text-xs text-muted-foreground">Owner</p>
                      <p className="font-semibold">{getEventOwner(selectedEvent)}</p>
                      {selectedEvent.ownerEmail && (
                        <p className="text-xs text-muted-foreground">{selectedEvent.ownerEmail}</p>
                      )}
                    </div>
                    <div className="rounded-xl bg-white/60 p-3">
                      <p className="text-xs text-muted-foreground">Created</p>
                      <p className="font-semibold">{formatDate(selectedEvent.createdAt)}</p>
                    </div>
                    <div className="rounded-xl bg-white/60 p-3">
                      <p className="text-xs text-muted-foreground">Updated</p>
                      <p className="font-semibold">{formatDate(selectedEvent.updatedAt)}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  Weddings created during onboarding will appear here.
                </p>
              )}
            </aside>
          </section>
        ) : activeView === "halls" ? (
          <section className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
            <div className="space-y-3">
              {filteredVenues.map((venue, index) => (
                <motion.div
                  key={venue.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="glass-card overflow-hidden"
                >
                  <div className="grid grid-cols-1 md:grid-cols-[210px_1fr]">
                    <div className="h-44 md:h-full bg-sage-light">
                      {venue.image ? (
                        <img
                          src={venue.image}
                          alt={venue.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center">
                          <Building2 className="w-10 h-10 text-sage-dark" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-semibold text-foreground">
                            {venue.name}
                          </h2>
                          <Badge variant="secondary">{venue.type}</Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {venue.address}
                          </span>
                          {venue.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {venue.phone}
                            </span>
                          )}
                          {typeof venue.latitude === "number" && typeof venue.longitude === "number" && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {venue.latitude.toFixed(5)}, {venue.longitude.toFixed(5)}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {(venue.amenities || []).slice(0, 4).map((amenity) => (
                            <span
                              key={amenity}
                              className="rounded-full bg-sage-light px-2.5 py-1 text-xs font-semibold text-sage-dark"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm md:min-w-52">
                        <div className="rounded-xl bg-white/60 p-3">
                          <p className="text-xs text-muted-foreground">Capacity</p>
                          <p className="font-semibold">
                            {venue.minCapacity}-{venue.maxCapacity}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white/60 p-3">
                          <p className="text-xs text-muted-foreground">Estimate</p>
                          <p className="font-semibold">
                            ${(venue.estimatedPrice || venue.price || 0).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}

              {filteredVenues.length === 0 && (
                <div className="glass-card p-10 text-center text-muted-foreground">
                  No event halls match your search.
                </div>
              )}
            </div>

            <aside className="glass-card p-5 h-fit xl:sticky xl:top-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-sage-dark">
                    Add Event Hall
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    New halls are saved through the API in `server/data/db.json`.
                  </p>
                </div>
                <Building2 className="w-8 h-8 text-sage-dark" />
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total halls</span>
                  <strong>{venues.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Largest capacity</span>
                  <strong>
                    {venues.reduce((max, venue) => Math.max(max, venue.maxCapacity || 0), 0)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average estimate</span>
                  <strong>
                    $
                    {Math.round(
                      venues.reduce(
                        (sum, venue) => sum + Number(venue.estimatedPrice || venue.price || 0),
                        0,
                      ) / Math.max(venues.length, 1),
                    ).toLocaleString()}
                  </strong>
                </div>
              </div>

              <Dialog open={hallDialogOpen} onOpenChange={setHallDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="mt-5 w-full rounded-xl bg-sage hover:bg-sage-dark">
                    <Plus className="mr-2 h-4 w-4" />
                    New Event Hall
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass max-h-[86vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="font-display">New Event Hall</DialogTitle>
                  </DialogHeader>
                  <div className="mt-4 grid gap-4">
                    <div className="grid gap-2">
                      <Label>Name</Label>
                      <Input
                        value={newHall.name}
                        onChange={(event) => setNewHall({ ...newHall, name: event.target.value })}
                        className="bg-white/60"
                        placeholder="Emerald Hall"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label>Type</Label>
                        <Input
                          value={newHall.type}
                          onChange={(event) => setNewHall({ ...newHall, type: event.target.value })}
                          className="bg-white/60"
                          placeholder="Event Hall"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Estimated Price</Label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="number"
                            value={newHall.estimatedPrice}
                            onChange={(event) =>
                              setNewHall({ ...newHall, estimatedPrice: event.target.value })
                            }
                            className="pl-9 bg-white/60"
                            placeholder="15000"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label>Address</Label>
                      <Input
                        value={newHall.address}
                        onChange={(event) => setNewHall({ ...newHall, address: event.target.value })}
                        className="bg-white/60"
                        placeholder="Street, city"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label>Latitude</Label>
                        <Input
                          type="number"
                          step="0.000001"
                          value={newHall.latitude}
                          onChange={(event) =>
                            setNewHall({ ...newHall, latitude: event.target.value })
                          }
                          className="bg-white/60"
                          placeholder="44.427171"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Longitude</Label>
                        <Input
                          type="number"
                          step="0.000001"
                          value={newHall.longitude}
                          onChange={(event) =>
                            setNewHall({ ...newHall, longitude: event.target.value })
                          }
                          className="bg-white/60"
                          placeholder="26.124891"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label>Min Capacity</Label>
                        <Input
                          type="number"
                          value={newHall.minCapacity}
                          onChange={(event) =>
                            setNewHall({ ...newHall, minCapacity: event.target.value })
                          }
                          className="bg-white/60"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Max Capacity</Label>
                        <Input
                          type="number"
                          value={newHall.maxCapacity}
                          onChange={(event) =>
                            setNewHall({ ...newHall, maxCapacity: event.target.value })
                          }
                          className="bg-white/60"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label>Phone</Label>
                        <Input
                          value={newHall.phone}
                          onChange={(event) => setNewHall({ ...newHall, phone: event.target.value })}
                          className="bg-white/60"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Website</Label>
                        <Input
                          value={newHall.website}
                          onChange={(event) =>
                            setNewHall({ ...newHall, website: event.target.value })
                          }
                          className="bg-white/60"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label>Image URL</Label>
                      <Input
                        value={newHall.image}
                        onChange={(event) => setNewHall({ ...newHall, image: event.target.value })}
                        className="bg-white/60"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Amenities</Label>
                      <Input
                        value={newHall.amenities}
                        onChange={(event) =>
                          setNewHall({ ...newHall, amenities: event.target.value })
                        }
                        className="bg-white/60"
                        placeholder="Parking, Dance Floor, Catering Kitchen"
                      />
                    </div>
                    <Button onClick={handleCreateHall} className="h-11 rounded-xl bg-sage hover:bg-sage-dark">
                      Add Event Hall
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </aside>
          </section>
        ) : (
          <section className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
            <div className="space-y-3">
              {filteredMenus.map((menu, index) => (
                <motion.div
                  key={menu.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="glass-card p-5"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-xl bg-sage-light flex items-center justify-center">
                        <UtensilsCrossed className="w-6 h-6 text-sage-dark" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-semibold text-foreground">
                            {menu.name}
                          </h2>
                          <Badge variant="secondary" className="capitalize">{menu.type}</Badge>
                          <Badge variant="outline" className="capitalize">{menu.tier}</Badge>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {menu.description || "No description added."}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {(menu.sections || []).slice(0, 5).map((section) => (
                            <span
                              key={section.title}
                              className="rounded-full bg-sage-light px-2.5 py-1 text-xs font-semibold text-sage-dark"
                            >
                              {section.title}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/60 p-3 text-sm md:min-w-36">
                      <p className="text-xs text-muted-foreground">Price / person</p>
                      <p className="font-display text-2xl font-bold text-sage-dark">
                        ${Number(menu.pricePerPerson || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}

              {filteredMenus.length === 0 && (
                <div className="glass-card p-10 text-center text-muted-foreground">
                  No menus match your search.
                </div>
              )}
            </div>

            <aside className="glass-card p-5 h-fit xl:sticky xl:top-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-sage-dark">
                    Add Menu
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Menus are saved through the API in `server/data/db.json`.
                  </p>
                </div>
                <UtensilsCrossed className="w-8 h-8 text-sage-dark" />
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total menus</span>
                  <strong>{menus.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average price</span>
                  <strong>${Math.round(averageMenuPrice).toLocaleString()}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Premium menus</span>
                  <strong>{menus.filter((menu) => menu.tier === "premium").length}</strong>
                </div>
              </div>

              <Dialog open={menuDialogOpen} onOpenChange={setMenuDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="mt-5 w-full rounded-xl bg-sage hover:bg-sage-dark">
                    <Plus className="mr-2 h-4 w-4" />
                    New Menu
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass max-h-[86vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="font-display">New Menu</DialogTitle>
                  </DialogHeader>
                  <div className="mt-4 grid gap-4">
                    <div className="grid gap-2">
                      <Label>Name</Label>
                      <Input
                        value={newMenu.name}
                        onChange={(event) => setNewMenu({ ...newMenu, name: event.target.value })}
                        className="bg-white/60"
                        placeholder="Traditional Premium Menu"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="grid gap-2">
                        <Label>Type</Label>
                        <Select
                          value={newMenu.type}
                          onValueChange={(value) =>
                            setNewMenu({ ...newMenu, type: value as WeddingMenu["type"] })
                          }
                        >
                          <SelectTrigger className="bg-white/60">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {menuTypes.map((type) => (
                              <SelectItem key={type} value={type}>
                                {type}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label>Tier</Label>
                        <Select
                          value={newMenu.tier}
                          onValueChange={(value) =>
                            setNewMenu({ ...newMenu, tier: value as WeddingMenu["tier"] })
                          }
                        >
                          <SelectTrigger className="bg-white/60">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {menuTiers.map((tier) => (
                              <SelectItem key={tier} value={tier}>
                                {tier}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label>Price / Person</Label>
                        <Input
                          type="number"
                          value={newMenu.pricePerPerson}
                          onChange={(event) =>
                            setNewMenu({ ...newMenu, pricePerPerson: event.target.value })
                          }
                          className="bg-white/60"
                          placeholder="110"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label>Description</Label>
                      <Textarea
                        value={newMenu.description}
                        onChange={(event) =>
                          setNewMenu({ ...newMenu, description: event.target.value })
                        }
                        className="bg-white/60"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Sections</Label>
                      <Textarea
                        value={newMenu.sections}
                        onChange={(event) =>
                          setNewMenu({ ...newMenu, sections: event.target.value })
                        }
                        className="min-h-32 bg-white/60"
                        placeholder={"Appetizer: canapes, cheese selection\nMain Course: beef tenderloin, potato gratin\nDessert: wedding cake, macarons"}
                      />
                    </div>
                    <Button onClick={handleCreateMenu} className="h-11 rounded-xl bg-sage hover:bg-sage-dark">
                      Add Menu
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </aside>
          </section>
        )}
      </main>
    </div>
  );
};

export default Admin;
