import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, Clock, Download, FileText, Plus, Search, Trash2, Upload, UploadCloud, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  addPlusOneForGuest,
  findPlusOneGuest,
  isPlusOneGuest,
  removeGuestAndLinkedPlusOne,
  removePlusOneForGuest,
} from "@/lib/guestService";
import {
  buildGuestExportCsv,
  buildGuestImportTemplate,
  GUEST_IMPORT_COLUMNS,
  parseGuestCsv,
} from "@/lib/guestImport";
import {
  getBookedMenus,
  getCurrentWeddingEvent,
  getGuests,
  getGuestStats,
  getMenuCatalog,
  getMenuById,
  refreshMenuCatalog,
  saveGuests,
  type DashboardGuest,
  type GuestStatus,
  type WeddingMenu,
} from "@/lib/weddingData";
import { api } from "@/lib/api";

const groupColors: Record<string, string> = {
  family: "bg-rose-100 text-rose-700 border-rose-300",
  friends: "bg-emerald-100 text-emerald-700 border-emerald-300",
  colleagues: "bg-violet-100 text-violet-700 border-violet-300",
  other: "bg-amber-100 text-amber-700 border-amber-300",
};

const dietaryOptions = [
  { value: "none", label: "None" },
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "gluten-free", label: "Gluten-Free" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
  { value: "other", label: "Other" },
];

const statusOptions = [
  {
    value: "confirmed",
    label: "Confirmed",
    icon: Check,
    activeClass: "bg-emerald-50 text-emerald-600 shadow-sm",
    inactiveClass: "text-slate-300 hover:text-emerald-500",
  },
  {
    value: "pending",
    label: "Pending",
    icon: Clock,
    activeClass: "bg-amber-50 text-amber-600 shadow-sm",
    inactiveClass: "text-slate-300 hover:text-amber-500",
  },
  {
    value: "declined",
    label: "Declined",
    icon: X,
    activeClass: "bg-rose-50 text-rose-500 shadow-sm",
    inactiveClass: "text-slate-300 hover:text-rose-400",
  },
] satisfies Array<{
  value: GuestStatus;
  label: string;
  icon: typeof Check;
  activeClass: string;
  inactiveClass: string;
}>;

const emptyGuest = (menuId?: string): Omit<DashboardGuest, "id" | "status"> => ({
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  age: "",
  gender: "",
  dietaryRequirements: "none",
  group: "friends",
  plusOne: false,
  menuId,
  tableId: null,
});

function StatusControl({
  value,
  onChange,
}: {
  value: GuestStatus;
  onChange: (status: GuestStatus) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl bg-zinc-100/90 p-1">
      {statusOptions.map((option) => {
        const Icon = option.icon;
        const isActive = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-8 w-10 items-center justify-center rounded-lg transition-all",
              isActive ? option.activeClass : option.inactiveClass,
            )}
            title={option.label}
            aria-label={option.label}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}

const GuestsTab = () => {
  const [guests, setGuests] = useState<DashboardGuest[]>(() => getGuests());
  const [menus, setMenus] = useState<WeddingMenu[]>(() => getMenuCatalog());
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState<string>("all");
  const [newGuest, setNewGuest] = useState(() => emptyGuest(getBookedMenus(getMenuCatalog())[0]?.id));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [isDraggingImport, setIsDraggingImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = getGuestStats(guests);
  const bookedMenus = getBookedMenus(menus);
  const hasBookedMenus = bookedMenus.length > 0;

  useEffect(() => {
    let isMounted = true;

    refreshMenuCatalog()
      .then((remoteMenus) => {
        if (!isMounted) {
          return;
        }

        const remoteBookedMenus = getBookedMenus(remoteMenus);
        setMenus(remoteMenus);
        setNewGuest((currentGuest) => (
          currentGuest.menuId || !remoteBookedMenus[0]?.id
            ? currentGuest
            : { ...currentGuest, menuId: remoteBookedMenus[0].id }
        ));
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const eventId = getCurrentWeddingEvent()?.id;
    if (!eventId) {
      return;
    }

    let isMounted = true;
    api.getEventGuests(eventId)
      .then((remoteGuests) => {
        if (isMounted && remoteGuests.length > 0) {
          setGuests(remoteGuests);
          saveGuests(remoteGuests);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  const commitGuests = (nextGuests: DashboardGuest[]) => {
    setGuests(nextGuests);
    saveGuests(nextGuests);
  };

  const filteredGuests = guests.filter((guest) => {
    const fullName = `${guest.firstName} ${guest.lastName}`.toLowerCase();
    const matchSearch = fullName.includes(search.toLowerCase());
    const matchGroup = filterGroup === "all" || guest.group === filterGroup;
    return matchSearch && matchGroup;
  });

  const addGuest = () => {
    if (!newGuest.firstName || !newGuest.lastName) {
      toast.error("Please enter first and last name");
      return;
    }

    const nextGuests = [
      ...guests,
      {
        ...newGuest,
        id: Date.now(),
        status: "pending" as const,
        menuId: hasBookedMenus ? newGuest.menuId : undefined,
      },
    ];

    commitGuests(nextGuests);
    setNewGuest(emptyGuest(bookedMenus[0]?.id));
    setDialogOpen(false);
    toast.success("Guest added!");
  };

  const updateGuest = (id: number, patch: Partial<DashboardGuest>) => {
    commitGuests(guests.map((guest) => (guest.id === id ? { ...guest, ...patch } : guest)));
  };

  const removeGuest = (id: number) => {
    commitGuests(removeGuestAndLinkedPlusOne(guests, id));
    toast.success("Guest removed");
  };

  const togglePlusOne = (guest: DashboardGuest) => {
    if (isPlusOneGuest(guest)) {
      return;
    }

    const existingPlusOne = findPlusOneGuest(guests, guest.id);
    const nextGuests = existingPlusOne
      ? removePlusOneForGuest(guests, guest.id)
      : addPlusOneForGuest(guests, guest.id);

    commitGuests(nextGuests);
    toast.success(existingPlusOne ? "+1 removed" : "+1 guest added");
  };

  const exportCSV = () => {
    const blob = new Blob([buildGuestExportCsv(guests)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "guest_list.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Guest list exported!");
  };

  const downloadTemplate = () => {
    const blob = new Blob([buildGuestImportTemplate(bookedMenus)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "guest_import_template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Template downloaded");
  };

  const importGuestFile = (file?: File) => {
    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Only .csv files are accepted");
      return;
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const { imported, skipped } = parseGuestCsv(readerEvent.target?.result as string, guests, bookedMenus);
      commitGuests([...guests, ...imported]);
      setImportDialogOpen(false);
      toast.success(`${imported.length} guests imported${skipped ? `, ${skipped} skipped` : ""}`);
    };
    reader.readAsText(file);
  };

  const importCSV = (event: React.ChangeEvent<HTMLInputElement>) => {
    importGuestFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleImportDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingImport(false);
    importGuestFile(event.dataTransfer.files?.[0]);
  };

  const updateNewGuest = (field: keyof Omit<DashboardGuest, "id" | "status">, value: any) => {
    setNewGuest((prev) => ({ ...prev, [field]: value }));
  };

  const renderMenuSelect = (guest: DashboardGuest) => (
    <Select
      value={guest.menuId || "unassigned"}
      onValueChange={(value) => updateGuest(guest.id, { menuId: value === "unassigned" ? undefined : value })}
      disabled={!hasBookedMenus}
    >
      <SelectTrigger className="h-9 w-full min-w-[190px] bg-white/50 border-sage-light text-xs sm:w-[210px]">
        <SelectValue placeholder="Menu" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="unassigned">No menu selected</SelectItem>
        {bookedMenus.map((menu) => (
          <SelectItem key={menu.id} value={menu.id}>
            {menu.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: "Total Guests", value: stats.total, icon: Users, color: "text-sage-dark" },
          { label: "Confirmed", value: stats.confirmed, icon: Check, color: "text-green-600" },
          { label: "Pending", value: stats.pending, icon: Clock, color: "text-amber-600" },
          { label: "Declined", value: stats.declined, icon: X, color: "text-red-500" },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card flex items-center gap-3 p-4"
          >
            <stat.icon className={cn("h-8 w-8", stat.color)} />
            <div>
              <p className="font-display text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search guests..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="border-sage-light bg-white/50 pl-10"
          />
        </div>
        <Select value={filterGroup} onValueChange={setFilterGroup}>
          <SelectTrigger className="w-full border-sage-light bg-white/50 sm:w-[160px]">
            <SelectValue placeholder="All groups" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Groups</SelectItem>
            <SelectItem value="family">Family</SelectItem>
            <SelectItem value="friends">Friends</SelectItem>
            <SelectItem value="colleagues">Colleagues</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={importCSV} />
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="rounded-xl border-sage text-sage-dark hover:bg-sage-light">
              <Upload className="mr-2 h-4 w-4" /> Import
            </Button>
          </DialogTrigger>
          <DialogContent className="glass max-h-[88vh] max-w-5xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl text-sage-dark">Import Guests</DialogTitle>
            </DialogHeader>

            <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-sage-dark/80">Accepted formats</p>
                  <div className="flex items-start gap-3">
                    <span className="rounded-md bg-sage-dark px-3 py-1 text-xs font-bold text-white">CSV</span>
                    <p className="text-sm leading-6 text-muted-foreground">
                      Only .csv files are accepted. Excel files must be saved as CSV first.
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-sage-dark/80">Columns</p>
                  <div className="overflow-hidden rounded-xl border border-sage-light/70 bg-white/50">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-sage-light/70 bg-sage-light/40 text-sage-dark">
                          <th className="px-3 py-2 font-bold uppercase">Column</th>
                          <th className="px-3 py-2 font-bold uppercase">Req.</th>
                          <th className="px-3 py-2 font-bold uppercase">Valid values</th>
                        </tr>
                      </thead>
                      <tbody>
                        {GUEST_IMPORT_COLUMNS.map((item) => (
                          <tr key={item.column} className="border-b border-sage-light/40 last:border-b-0">
                            <td className="px-3 py-2 font-mono font-semibold text-sage-dark">{item.column}</td>
                            <td className="px-3 py-2">
                              <span className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                                item.required ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600",
                              )}>
                                {item.required ? "Yes" : "No"}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex flex-wrap gap-1">
                                {item.values.map((value) => (
                                  <span key={value} className="rounded-md border border-sage-light/80 bg-white/70 px-1.5 py-0.5 text-[11px] text-muted-foreground">
                                    {value}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <p className="font-semibold">Duplicate rules</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    <li>Same email or phone is skipped.</li>
                    <li>Rows without first and last name are skipped.</li>
                    <li>PlusOne Yes creates an extra guest named Guest Name's +1.</li>
                    <li>Invalid group, dietary, status or menu values use defaults.</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-sage-dark/80">Upload file</p>
                  <div
                    className={cn(
                      "flex min-h-[260px] flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white/40 p-8 text-center transition-all",
                      isDraggingImport ? "border-emerald-500 bg-emerald-50/70" : "border-sage-light",
                    )}
                    onDragOver={(event) => { event.preventDefault(); setIsDraggingImport(true); }}
                    onDragLeave={() => setIsDraggingImport(false)}
                    onDrop={handleImportDrop}
                  >
                    <UploadCloud className="mb-4 h-12 w-12 text-sage/50" />
                    <p className="font-semibold text-foreground">Drag and drop your .csv here</p>
                    <p className="mt-2 text-sm text-muted-foreground">or</p>
                    <Button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 rounded-xl bg-emerald-600 px-6 font-bold text-white shadow-md hover:bg-emerald-700"
                    >
                      <Upload className="mr-2 h-4 w-4" /> Browse file
                    </Button>
                    <p className="mt-3 text-xs text-muted-foreground">Accepted: .csv only</p>
                  </div>
                </div>

                <div className="rounded-xl border border-sage-light/70 bg-white/50 p-4">
                  <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 h-5 w-5 text-sage-dark" />
                    <div>
                      <p className="font-semibold text-sage-dark">Template</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        Download a ready-to-edit CSV with the exact columns expected by the app.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={downloadTemplate}
                        className="mt-3 rounded-xl border-sage text-sage-dark hover:bg-sage-light"
                      >
                        <Download className="mr-2 h-4 w-4" /> Download template
                      </Button>
                    </div>
                  </div>
                </div>

                {bookedMenus.length > 0 && (
                  <div className="rounded-xl bg-sage-light/40 p-4">
                    <p className="text-sm font-semibold text-sage-dark">Booked Menu IDs</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {bookedMenus.map((menu) => (
                        <span key={menu.id} className="rounded-md bg-white/70 px-2 py-1 font-mono text-[11px] text-sage-dark">
                          {menu.id}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
        <Button variant="outline" onClick={exportCSV} className="rounded-xl border-sage text-sage-dark hover:bg-sage-light">
          <Download className="mr-2 h-4 w-4" /> Export
        </Button>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="h-auto rounded-xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700">
              <Plus className="mr-2 h-5 w-5" /> Add Guest
            </Button>
          </DialogTrigger>
          <DialogContent className="glass max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">Add New Guest</DialogTitle>
            </DialogHeader>
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>First Name *</Label>
                  <Input value={newGuest.firstName} onChange={(event) => updateNewGuest("firstName", event.target.value)} className="mt-1 bg-white/50" />
                </div>
                <div>
                  <Label>Last Name *</Label>
                  <Input value={newGuest.lastName} onChange={(event) => updateNewGuest("lastName", event.target.value)} className="mt-1 bg-white/50" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Email</Label>
                  <Input value={newGuest.email} onChange={(event) => updateNewGuest("email", event.target.value)} className="mt-1 bg-white/50" />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input value={newGuest.phone} onChange={(event) => updateNewGuest("phone", event.target.value)} className="mt-1 bg-white/50" placeholder="+1234567890" />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <Label>Age</Label>
                  <Input type="number" value={newGuest.age} onChange={(event) => updateNewGuest("age", event.target.value ? Number(event.target.value) : "")} className="mt-1 bg-white/50" />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select value={newGuest.gender || "unset"} onValueChange={(value) => updateNewGuest("gender", value === "unset" ? "" : value)}>
                    <SelectTrigger className="mt-1 bg-white/50">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unset">None</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Dietary</Label>
                  <Select value={newGuest.dietaryRequirements} onValueChange={(value) => updateNewGuest("dietaryRequirements", value)}>
                    <SelectTrigger className="mt-1 bg-white/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {dietaryOptions.map((dietary) => (
                        <SelectItem key={dietary.value} value={dietary.value}>
                          {dietary.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Group</Label>
                  <Select value={newGuest.group} onValueChange={(value) => updateNewGuest("group", value)}>
                    <SelectTrigger className="mt-1 bg-white/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="family">Family</SelectItem>
                      <SelectItem value="friends">Friends</SelectItem>
                      <SelectItem value="colleagues">Colleagues</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Menu</Label>
                  <Select
                    value={newGuest.menuId || "unassigned"}
                    onValueChange={(value) => updateNewGuest("menuId", value === "unassigned" ? undefined : value)}
                    disabled={!hasBookedMenus}
                  >
                    <SelectTrigger className="mt-1 bg-white/50">
                      <SelectValue placeholder="Menu" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">No menu selected</SelectItem>
                      {bookedMenus.map((menu) => (
                        <SelectItem key={menu.id} value={menu.id}>
                          {menu.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {!hasBookedMenus && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  No booked menus yet. Guests can be added now and assigned later.
                </p>
              )}
              <Button onClick={addGuest} className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white shadow-lg hover:bg-emerald-700">
                Add Guest
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {filteredGuests.map((guest, index) => {
          const menu = getMenuById(guest.menuId, menus);

          return (
            <motion.div
              key={guest.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="glass-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-light font-display font-bold text-sage-dark">
                  {guest.firstName[0]}{guest.lastName[0]}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {guest.firstName} {guest.lastName}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="truncate">{guest.email || "No email"}</span>
                    {guest.dietaryRequirements !== "none" && (
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        {guest.dietaryRequirements}
                      </Badge>
                    )}
                    {menu && (
                      <Badge variant="outline" className="border-sage-light px-1.5 py-0 text-[10px] text-sage-dark">
                        {menu.name}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Badge className={cn("border text-xs capitalize", groupColors[guest.group])}>
                  {guest.group}
                </Badge>
                {isPlusOneGuest(guest) ? (
                  <Badge variant="outline" className="border-sage-light bg-white/60 text-sage-dark">
                    +1
                  </Badge>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => togglePlusOne(guest)}
                    className={cn(
                      "h-9 rounded-xl border-sage-light px-3 text-xs font-semibold",
                      findPlusOneGuest(guests, guest.id)
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-white/50 text-sage-dark hover:bg-sage-light",
                    )}
                  >
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    {findPlusOneGuest(guests, guest.id) ? "Remove +1" : "Add +1"}
                  </Button>
                )}
                {renderMenuSelect(guest)}
                <StatusControl value={guest.status} onChange={(status) => updateGuest(guest.id, { status })} />
                <button
                  onClick={() => removeGuest(guest.id)}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  title="Remove guest"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
        {filteredGuests.length === 0 && (
          <div className="glass-card p-10 text-center text-muted-foreground">
            No guests found.
          </div>
        )}
      </div>
    </div>
  );
};

export default GuestsTab;
