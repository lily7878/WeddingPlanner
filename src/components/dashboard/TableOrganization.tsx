import { useEffect, useRef, useState, type SetStateAction } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Download, GripVertical, Plus, Settings2, Trash2, Upload, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  getCurrentWeddingVenue,
  getGuests,
  getMenuCatalog,
  getMenuById,
  refreshMenuCatalog,
  refreshVenueCatalog,
  saveGuests,
  type DashboardGuest,
  type GuestGroup,
  type WeddingMenu,
} from "@/lib/weddingData";

interface TableGuest {
  id: number;
  firstName: string;
  lastName: string;
  group: GuestGroup;
  menuId?: string;
}

interface EventTable {
  id: number;
  name: string;
  seats: (TableGuest | null)[];
  capacity: number;
  shape: "round" | "rectangular";
  isHeadTable?: boolean;
}

const TABLE_SEAT_OPTIONS = [4, 5, 6, 7, 8];
const GODPARENT_PAIR_OPTIONS = [1, 2, 3];
const DEFAULT_TABLE_SEATS = 8;
const DEFAULT_GODPARENT_PAIRS = 2;

const groupColors: Record<string, { bg: string; ring: string; text: string; dot: string; seat: string }> = {
  family: { bg: "bg-rose-100", ring: "ring-rose-400", text: "text-rose-700", dot: "bg-rose-400", seat: "from-rose-300 to-pink-400" },
  friends: { bg: "bg-emerald-100", ring: "ring-emerald-400", text: "text-emerald-700", dot: "bg-emerald-400", seat: "from-emerald-300 to-teal-400" },
  colleagues: { bg: "bg-violet-100", ring: "ring-violet-400", text: "text-violet-700", dot: "bg-violet-400", seat: "from-violet-300 to-purple-400" },
  other: { bg: "bg-amber-100", ring: "ring-amber-400", text: "text-amber-700", dot: "bg-amber-400", seat: "from-amber-300 to-orange-400" },
};

const getInitials = (guest: TableGuest) => `${guest.firstName[0]}${guest.lastName[0]}`;
const getDisplayName = (guest: TableGuest) => `${guest.firstName} ${guest.lastName[0]}.`;

const getHeadTableLabels = (godparentPairs: number) => {
  const leftSide = Array.from({ length: godparentPairs }, (_, index) => `Godmother ${godparentPairs - index}`);
  const rightSide = Array.from({ length: godparentPairs }, (_, index) => `Godfather ${index + 1}`);

  return [...leftSide, "Bride", "Groom", ...rightSide];
};

const createEmptySeats = (capacity: number, guests: TableGuest[] = []) => [
  ...guests.slice(0, capacity),
  ...Array(Math.max(capacity - guests.length, 0)).fill(null),
];

const toTableGuest = (guest: DashboardGuest): TableGuest => ({
  id: guest.id,
  firstName: guest.firstName,
  lastName: guest.lastName,
  group: guest.group,
  menuId: guest.menuId,
});

const createTable = (id: number, name: string, capacity: number, isHeadTable = false): EventTable => ({
  id,
  name,
  capacity,
  shape: isHeadTable ? "rectangular" : "round",
  isHeadTable,
  seats: Array(capacity).fill(null),
});

const buildInitialSeating = (
  regularTableSeats = DEFAULT_TABLE_SEATS,
  godparentPairs = DEFAULT_GODPARENT_PAIRS,
) => {
  const confirmedGuests = getGuests().filter((guest) => guest.status === "confirmed");
  const highestTableId = confirmedGuests.reduce((highest, guest) => Math.max(highest, guest.tableId || 0), 0);
  const regularTableCount = Math.max(1, Math.ceil(confirmedGuests.length / regularTableSeats), highestTableId);
  const tables: EventTable[] = [
    createTable(0, "Head Table", getHeadTableLabels(godparentPairs).length, true),
    ...Array.from({ length: regularTableCount }).map((_, index) => createTable(index + 1, `Table ${index + 1}`, regularTableSeats)),
  ];
  const pool: TableGuest[] = [];

  confirmedGuests.forEach((guest) => {
    const tableGuest = toTableGuest(guest);
    const targetTable = guest.tableId ? tables.find((table) => table.id === guest.tableId && !table.isHeadTable) : undefined;
    const emptySeatIndex = targetTable?.seats.findIndex((seat) => seat === null) ?? -1;

    if (targetTable && emptySeatIndex >= 0) {
      targetTable.seats[emptySeatIndex] = tableGuest;
    } else {
      pool.push(tableGuest);
    }
  });

  return { tables, pool };
};

function applyState<T>(currentValue: T, nextValue: SetStateAction<T>) {
  return typeof nextValue === "function"
    ? (nextValue as (value: T) => T)(currentValue)
    : nextValue;
}

const TableOrganization = () => {
  const [venue, setVenue] = useState(() => getCurrentWeddingVenue());
  const venueCapacity = venue?.maxCapacity || 500;
  const [menus, setMenus] = useState<WeddingMenu[]>(() => getMenuCatalog());
  const [regularTableSeats, setRegularTableSeats] = useState(DEFAULT_TABLE_SEATS);
  const [godparentPairs, setGodparentPairs] = useState(DEFAULT_GODPARENT_PAIRS);
  const [seating, setSeating] = useState(() => buildInitialSeating(DEFAULT_TABLE_SEATS, DEFAULT_GODPARENT_PAIRS));
  const [draggedGuest, setDraggedGuest] = useState<TableGuest | null>(null);
  const [dragSource, setDragSource] = useState<{ type: "pool" } | { type: "table"; tableId: number; seatIndex: number } | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [addGuestOpen, setAddGuestOpen] = useState(false);
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newGuestGroup, setNewGuestGroup] = useState<TableGuest["group"]>("friends");
  const [assignToTable, setAssignToTable] = useState<string>("pool");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tables = seating.tables;
  const pool = seating.pool;
  const setTables = (nextTables: SetStateAction<EventTable[]>) => {
    setSeating((current) => ({ ...current, tables: applyState(current.tables, nextTables) }));
  };
  const setPool = (nextPool: SetStateAction<TableGuest[]>) => {
    setSeating((current) => ({ ...current, pool: applyState(current.pool, nextPool) }));
  };

  const totalGuests = pool.length + tables.reduce((sum, table) => sum + table.seats.filter(Boolean).length, 0);
  const totalSeats = tables.reduce((sum, table) => sum + table.capacity, 0);
  const seatedCount = tables.reduce((sum, table) => sum + table.seats.filter(Boolean).length, 0);
  const canAddTable = totalSeats + regularTableSeats <= venueCapacity;
  const remainingVenueSeats = Math.max(venueCapacity - totalSeats, 0);
  const headTableLabels = getHeadTableLabels(godparentPairs);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      refreshMenuCatalog(),
      refreshVenueCatalog().catch(() => []),
    ])
      .then(([remoteMenus]) => {
        if (isMounted) {
          setMenus(remoteMenus);
          setVenue(getCurrentWeddingVenue());
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  const updateStoredGuestTable = (guestId: number, tableId: number | null) => {
    saveGuests(getGuests().map((guest) => (
      guest.id === guestId ? { ...guest, tableId } : guest
    )));
  };

  const clearStoredGuestTables = (guests: TableGuest[]) => {
    if (!guests.length) {
      return;
    }

    const guestIds = new Set(guests.map((guest) => guest.id));
    saveGuests(getGuests().map((guest) => (
      guestIds.has(guest.id) ? { ...guest, tableId: null } : guest
    )));
  };

  const handleRegularTableSeatsChange = (value: string) => {
    setRegularTableSeats(Number(value));
  };

  const handleTableCapacityChange = (tableId: number, value: string) => {
    const nextCapacity = Number(value);
    const table = tables.find((item) => item.id === tableId);
    if (!table || table.isHeadTable) {
      return;
    }

    const nextTotalSeats = totalSeats - table.capacity + nextCapacity;
    if (nextTotalSeats > venueCapacity) {
      toast.error(`The selected venue allows ${venueCapacity} seats.`);
      return;
    }

    setSeating((current) => {
      const overflow: TableGuest[] = [];
      const tables = current.tables.map((item) => {
        if (item.id !== tableId) {
          return item;
        }

        const seatedGuests = item.seats.filter(Boolean) as TableGuest[];
        const keptGuests = seatedGuests.slice(0, nextCapacity);
        overflow.push(...seatedGuests.slice(nextCapacity));

        return {
          ...item,
          capacity: nextCapacity,
          seats: createEmptySeats(nextCapacity, keptGuests),
        };
      });

      clearStoredGuestTables(overflow);
      return { tables, pool: [...current.pool, ...overflow] };
    });
  };

  const handleGodparentPairsChange = (value: string) => {
    const nextPairs = Number(value);
    const nextCapacity = getHeadTableLabels(nextPairs).length;
    const headTable = tables.find((table) => table.isHeadTable);
    const nextTotalSeats = totalSeats - (headTable?.capacity || 0) + nextCapacity;

    if (nextTotalSeats > venueCapacity) {
      toast.error(`The selected venue allows ${venueCapacity} seats.`);
      return;
    }

    setGodparentPairs(nextPairs);
    setSeating((current) => {
      const overflow: TableGuest[] = [];
      const tables = current.tables.map((table) => {
        if (!table.isHeadTable) {
          return table;
        }

        const seatedGuests = table.seats.filter(Boolean) as TableGuest[];
        const keptGuests = seatedGuests.slice(0, nextCapacity);
        overflow.push(...seatedGuests.slice(nextCapacity));

        return {
          ...table,
          capacity: nextCapacity,
          seats: createEmptySeats(nextCapacity, keptGuests),
        };
      });

      clearStoredGuestTables(overflow);
      return { tables, pool: [...current.pool, ...overflow] };
    });
  };

  const handleDragStart = (guest: TableGuest, source: { type: "pool" } | { type: "table"; tableId: number; seatIndex: number }) => {
    setDraggedGuest(guest);
    setDragSource(source);
  };

  const handleDropOnSeat = (targetTableId: number, seatIndex: number) => {
    if (!draggedGuest || !dragSource) return;
    setDragOverTarget(null);
    const targetTable = tables.find((table) => table.id === targetTableId);
    if (!targetTable) return;
    const existingGuest = targetTable.seats[seatIndex];

    if (dragSource.type === "pool") {
      setPool((currentPool) => currentPool.filter((guest) => guest.id !== draggedGuest.id));
      if (existingGuest) setPool((currentPool) => [...currentPool, existingGuest]);
      if (existingGuest) updateStoredGuestTable(existingGuest.id, null);
    } else {
      setTables((currentTables) => currentTables.map((table) => {
        if (table.id === dragSource.tableId) {
          const newSeats = [...table.seats];
          newSeats[dragSource.seatIndex] = existingGuest && dragSource.tableId === targetTableId ? existingGuest : null;
          return { ...table, seats: newSeats };
        }
        return table;
      }));
      if (existingGuest && dragSource.tableId !== targetTableId) {
        updateStoredGuestTable(existingGuest.id, dragSource.tableId);
        setTables((currentTables) => currentTables.map((table) => {
          if (table.id === dragSource.tableId) {
            const newSeats = [...table.seats];
            newSeats[dragSource.seatIndex] = existingGuest;
            return { ...table, seats: newSeats };
          }
          return table;
        }));
      }
    }

    setTables((currentTables) => currentTables.map((table) => {
      if (table.id === targetTableId) {
        const newSeats = [...table.seats];
        newSeats[seatIndex] = draggedGuest;
        return { ...table, seats: newSeats };
      }
      return table;
    }));

    updateStoredGuestTable(draggedGuest.id, targetTable.isHeadTable ? null : targetTableId);
    setDraggedGuest(null);
    setDragSource(null);
  };

  const handleDropOnPool = () => {
    if (!draggedGuest || !dragSource) return;
    setDragOverTarget(null);
    if (dragSource.type === "pool") {
      setDraggedGuest(null);
      setDragSource(null);
      return;
    }

    setTables((currentTables) => currentTables.map((table) => {
      if (table.id === dragSource.tableId) {
        const newSeats = [...table.seats];
        newSeats[dragSource.seatIndex] = null;
        return { ...table, seats: newSeats };
      }
      return table;
    }));
    setPool((currentPool) => [...currentPool, draggedGuest]);
    updateStoredGuestTable(draggedGuest.id, null);
    setDraggedGuest(null);
    setDragSource(null);
  };

  const addTable = () => {
    if (!canAddTable) {
      toast.error(`The selected venue allows ${venueCapacity} seats. Change table size or remove a table first.`);
      return;
    }

    const roundTables = tables.filter((table) => !table.isHeadTable);
    const nextId = Math.max(...tables.map((table) => table.id)) + 1;
    setTables([...tables, createTable(nextId, `Table ${roundTables.length + 1}`, regularTableSeats)]);
  };

  const removeTable = (tableId: number) => {
    const table = tables.find((item) => item.id === tableId);
    if (!table || table.isHeadTable) return;

    const seatedGuests = table.seats.filter(Boolean) as TableGuest[];
    setPool((currentPool) => [...currentPool, ...seatedGuests]);
    clearStoredGuestTables(seatedGuests);
    setTables((currentTables) => currentTables.filter((item) => item.id !== tableId));
    toast.success("Table removed, guests returned to pool");
  };

  const addGuestToPool = () => {
    if (!newFirstName.trim() || !newLastName.trim()) {
      toast.error("Enter first and last name");
      return;
    }

    const guest: TableGuest = { id: Date.now(), firstName: newFirstName.trim(), lastName: newLastName.trim(), group: newGuestGroup };
    let assignedTableId: number | null = null;

    if (assignToTable === "pool") {
      setPool((currentPool) => [...currentPool, guest]);
    } else {
      const tableId = Number(assignToTable);
      const table = tables.find((item) => item.id === tableId);

      if (!table) {
        setPool((currentPool) => [...currentPool, guest]);
      } else {
        const firstEmpty = table.seats.findIndex((seat) => seat === null);
        if (firstEmpty === -1) {
          toast.error("That table is full. Adding to pool instead.");
          setPool((currentPool) => [...currentPool, guest]);
        } else {
          assignedTableId = tableId;
          setTables((currentTables) => currentTables.map((item) => {
            if (item.id === tableId) {
              const newSeats = [...item.seats];
              newSeats[firstEmpty] = guest;
              return { ...item, seats: newSeats };
            }
            return item;
          }));
        }
      }
    }

    const dashboardGuest: DashboardGuest = {
      id: guest.id,
      firstName: guest.firstName,
      lastName: guest.lastName,
      email: "",
      phone: "",
      age: "",
      gender: "",
      dietaryRequirements: "none",
      group: guest.group,
      status: "confirmed",
      plusOne: false,
      tableId: assignedTableId,
    };
    saveGuests([...getGuests(), dashboardGuest]);
    setNewFirstName("");
    setNewLastName("");
    setNewGuestGroup("friends");
    setAssignToTable("pool");
    setAddGuestOpen(false);
    toast.success("Guest added!");
  };

  const removeGuestFromPool = (guestId: number) => {
    setPool((currentPool) => currentPool.filter((guest) => guest.id !== guestId));
    toast.success("Guest removed");
  };

  const removeGuestFromSeat = (tableId: number, seatIndex: number) => {
    const table = tables.find((item) => item.id === tableId);
    const removedGuest = table?.seats[seatIndex] || null;

    setTables((currentTables) => currentTables.map((table) => {
      if (table.id === tableId) {
        const newSeats = [...table.seats];
        newSeats[seatIndex] = null;
        return { ...table, seats: newSeats };
      }
      return table;
    }));

    if (removedGuest) {
      setPool((currentPool) => [...currentPool, removedGuest]);
      updateStoredGuestTable(removedGuest.id, null);
      toast.success("Guest returned to pool");
    }
  };

  const getSeatPositions = (capacity: number, radius: number) => {
    const positions = [];
    for (let i = 0; i < capacity; i++) {
      const angle = (i / capacity) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    }
    return positions;
  };

  const exportCSV = () => {
    const rows = [["FirstName", "LastName", "Group", "Menu", "Table", "Seat"]];
    tables.forEach((table) => table.seats.forEach((guest, index) => {
      if (guest) rows.push([guest.firstName, guest.lastName, guest.group, getMenuById(guest.menuId, menus)?.name || "", table.name, `Seat ${index + 1}`]);
    }));
    pool.forEach((guest) => rows.push([guest.firstName, guest.lastName, guest.group, getMenuById(guest.menuId, menus)?.name || "", "Unassigned", ""]));
    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "seating_chart.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Seating chart exported!");
  };

  const importCSV = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const text = readerEvent.target?.result as string;
      const lines = text.split("\n").slice(1).filter(Boolean);
      const imported: TableGuest[] = lines.map((line, index) => {
        const [firstName, lastName, group] = line.split(",").map((item) => item.trim());
        return {
          id: Date.now() + index,
          firstName: firstName || "Guest",
          lastName: lastName || "",
          group: (["family", "friends", "colleagues", "other"].includes(group) ? group : "other") as TableGuest["group"],
        };
      });
      setPool((currentPool) => [...currentPool, ...imported]);
      toast.success(`${imported.length} guests imported!`);
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const renderSeatBubble = (guest: TableGuest | null, table: EventTable, seatIndex: number, seatLabel?: string) => {
    const colors = guest ? groupColors[guest.group] : null;
    const seatKey = `${table.id}-${seatIndex}`;
    const menuName = guest ? getMenuById(guest.menuId, menus)?.name : undefined;

    return (
      <div
        key={seatIndex}
        className={cn("transition-all", dragOverTarget === seatKey && "scale-125")}
        onDragOver={(event) => { event.preventDefault(); event.stopPropagation(); setDragOverTarget(seatKey); }}
        onDragLeave={() => setDragOverTarget(null)}
        onDrop={(event) => { event.preventDefault(); event.stopPropagation(); handleDropOnSeat(table.id, seatIndex); }}
      >
        {guest ? (
          <div className="group relative">
            <motion.div
              draggable
              onDragStart={() => handleDragStart(guest, { type: "table", tableId: table.id, seatIndex })}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className={cn(
                "flex h-10 w-10 cursor-grab items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-bold text-white shadow-md ring-2 transition-transform hover:scale-110 active:cursor-grabbing",
                colors?.ring,
                colors?.seat,
              )}
              title={`${guest.firstName} ${guest.lastName}${menuName ? ` - ${menuName}` : ""} - ${seatLabel || `Seat ${seatIndex + 1}`}`}
            >
              {getInitials(guest)}
            </motion.div>
            <button
              onClick={() => removeGuestFromSeat(table.id, seatIndex)}
              className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </div>
        ) : (
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/20 bg-white/40 transition-all",
              dragOverTarget === seatKey && "scale-110 border-sage bg-sage-light/50",
            )}
            title={`${seatLabel || `Seat ${seatIndex + 1}`} - Drop a guest here`}
          >
            <span className="text-center text-[8px] font-bold leading-tight text-muted-foreground/50">
              {seatLabel ? seatLabel.split(" ").map((word) => word[0]).join("") : seatIndex + 1}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderHeadTable = (table: EventTable) => {
    const filledCount = table.seats.filter(Boolean).length;

    return (
      <motion.div
        key={table.id}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card col-span-full flex flex-col items-center p-6"
      >
        <div className="mb-4 flex w-full items-center justify-between">
          <div>
            <h4 className="font-display text-lg font-semibold text-sage-dark">{table.name}</h4>
            <p className="text-xs text-muted-foreground">
              Bride, Groom and {godparentPairs} godparent pair{godparentPairs === 1 ? "" : "s"}
            </p>
          </div>
          <span className={cn("rounded-full px-2 py-1 text-xs font-bold", filledCount >= table.capacity ? "bg-rose-100 text-rose-600" : "bg-sage-light text-sage-dark")}>
            {filledCount}/{table.capacity}
          </span>
        </div>

        <div className="relative w-full max-w-3xl">
          <div className="mx-8 flex h-16 items-center justify-center rounded-xl border-2 border-sage/30 bg-gradient-to-br from-sage-light/80 to-sage/20 shadow-inner">
            <span className="text-xs font-semibold text-muted-foreground">Head Table</span>
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-4">
            {table.seats.map((guest, index) => (
              <div key={index} className="flex w-20 flex-col items-center gap-1">
                {renderSeatBubble(guest, table, index, headTableLabels[index])}
                <span className="text-center text-[9px] font-medium text-muted-foreground">{headTableLabels[index]}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    );
  };

  const renderRoundTable = (table: EventTable) => {
    const radius = table.capacity >= 7 ? 84 : 78;
    const seats = getSeatPositions(table.capacity, radius);
    const filledCount = table.seats.filter(Boolean).length;

    return (
      <motion.div
        key={table.id}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card relative flex flex-col items-center p-6 transition-all"
      >
        <button
          onClick={() => removeTable(table.id)}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-500"
          title="Remove table"
        >
          <Trash2 className="h-4 w-4" />
        </button>

        <div className="mb-3 flex w-full items-start justify-between gap-3 pr-8">
          <div>
            <h4 className="font-display text-lg font-semibold text-sage-dark">{table.name}</h4>
            <div className="mt-2 w-32">
              <Select value={String(table.capacity)} onValueChange={(value) => handleTableCapacityChange(table.id, value)}>
                <SelectTrigger className="h-8 bg-white/50 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TABLE_SEAT_OPTIONS.map((option) => (
                    <SelectItem key={option} value={String(option)}>{option} seats</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <span className={cn("rounded-full px-2 py-1 text-xs font-bold", filledCount >= table.capacity ? "bg-rose-100 text-rose-600" : "bg-sage-light text-sage-dark")}>
            {filledCount}/{table.capacity}
          </span>
        </div>

        <div className="relative my-2 h-[230px] w-[230px]">
          <div className="absolute inset-[38px] flex items-center justify-center rounded-full border-2 border-sage/30 bg-gradient-to-br from-sage-light/80 to-sage/20 shadow-inner">
            <span className="text-xs font-semibold text-muted-foreground">{table.capacity} seats</span>
          </div>
          {seats.map((position, index) => (
            <div
              key={index}
              className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${115 + position.x}px`, top: `${115 + position.y}px` }}
            >
              {renderSeatBubble(table.seats[index], table, index)}
            </div>
          ))}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="flex h-[calc(100vh-6rem)] gap-6">
      <div className="flex-1 space-y-6 overflow-y-auto pr-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-sage-dark">Table Plan</h2>
            <p className="text-sm text-muted-foreground">
              Confirmed guests only - {seatedCount}/{totalGuests} seated - {totalSeats}/{venueCapacity} venue seats used
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={importCSV} />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="rounded-xl border-sage text-sage-dark hover:bg-sage-light">
              <Upload className="mr-2 h-4 w-4" /> Import
            </Button>
            <Button variant="outline" onClick={exportCSV} className="rounded-xl border-sage text-sage-dark hover:bg-sage-light">
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
            <Button
              onClick={addTable}
              disabled={!canAddTable}
              className="rounded-xl bg-emerald-600 px-5 font-semibold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50"
            >
              <Plus className="mr-2 h-5 w-5" /> Add Table
            </Button>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-sage-dark" />
            <h3 className="font-display font-semibold text-sage-dark">Table Configuration</h3>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <Label>New table seats</Label>
              <Select value={String(regularTableSeats)} onValueChange={handleRegularTableSeatsChange}>
                <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TABLE_SEAT_OPTIONS.map((option) => (
                    <SelectItem key={option} value={String(option)}>{option} seats/table</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Godparent pairs</Label>
              <Select value={String(godparentPairs)} onValueChange={handleGodparentPairsChange}>
                <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GODPARENT_PAIR_OPTIONS.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      Bride, Groom + {option} pair{option === 1 ? "" : "s"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-xl bg-white/50 px-4 py-3">
              <p className="text-xs text-muted-foreground">Venue capacity</p>
              <p className="text-sm font-semibold text-foreground">
                {venue?.name || "Selected venue"} - {remainingVenueSeats} seats remaining
              </p>
            </div>
          </div>
        </div>

        {totalSeats > venueCapacity && (
          <div className="rounded-xl bg-rose-50 px-4 py-2 text-xs text-rose-700">
            The current seating plan exceeds the venue capacity.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-5">
          {Object.entries(groupColors).map(([group, colors]) => (
            <div key={group} className="flex items-center gap-2">
              <div className={cn("h-4 w-4 rounded-full shadow-sm", colors.dot)} />
              <span className="text-sm font-medium capitalize text-muted-foreground">{group}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {tables.filter((table) => table.isHeadTable).map(renderHeadTable)}
          {tables.filter((table) => !table.isHeadTable).map(renderRoundTable)}
        </div>
      </div>

      <div
        className={cn(
          "glass-card flex w-72 shrink-0 flex-col overflow-y-auto p-4 transition-all",
          dragOverTarget === "pool" && "ring-2 ring-sage",
        )}
        onDragOver={(event) => { event.preventDefault(); setDragOverTarget("pool"); }}
        onDragLeave={() => setDragOverTarget(null)}
        onDrop={() => handleDropOnPool()}
      >
        <div className="mb-1 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-sage-dark">Guest Pool</h3>
          <Dialog open={addGuestOpen} onOpenChange={setAddGuestOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 rounded-lg bg-emerald-600 px-3 text-white shadow-md hover:bg-emerald-700">
                <UserPlus className="mr-1 h-4 w-4" /> Add
              </Button>
            </DialogTrigger>
            <DialogContent className="glass">
              <DialogHeader><DialogTitle className="font-display">Add Guest</DialogTitle></DialogHeader>
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>First Name</Label>
                    <Input value={newFirstName} onChange={(event) => setNewFirstName(event.target.value)} className="mt-1 bg-white/50" placeholder="John" />
                  </div>
                  <div>
                    <Label>Last Name</Label>
                    <Input value={newLastName} onChange={(event) => setNewLastName(event.target.value)} className="mt-1 bg-white/50" placeholder="Doe" />
                  </div>
                </div>
                <div>
                  <Label>Group</Label>
                  <Select value={newGuestGroup} onValueChange={(value) => setNewGuestGroup(value as TableGuest["group"])}>
                    <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="family">Family</SelectItem>
                      <SelectItem value="friends">Friends</SelectItem>
                      <SelectItem value="colleagues">Colleagues</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Assign to</Label>
                  <Select value={assignToTable} onValueChange={setAssignToTable}>
                    <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pool">Guest Pool (unassigned)</SelectItem>
                      {tables.map((table) => {
                        const filled = table.seats.filter(Boolean).length;
                        return (
                          <SelectItem key={table.id} value={String(table.id)} disabled={filled >= table.capacity}>
                            {table.name} ({filled}/{table.capacity}) {filled >= table.capacity ? "- Full" : ""}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={addGuestToPool} className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white shadow-lg hover:bg-emerald-700">
                  Add Guest
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">{pool.length} unassigned</p>

        <div className="flex-1 space-y-2">
          <AnimatePresence>
            {pool.map((guest) => {
              const colors = groupColors[guest.group];
              const menu = getMenuById(guest.menuId, menus);

              return (
                <motion.div
                  key={guest.id}
                  draggable
                  onDragStart={() => handleDragStart(guest, { type: "pool" })}
                  layout
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className={cn(
                    "group flex cursor-grab items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 transition-all hover:scale-[1.02] hover:shadow-md active:cursor-grabbing",
                    colors.bg,
                    colors.ring,
                    colors.text,
                  )}
                >
                  <GripVertical className="h-3.5 w-3.5 shrink-0 opacity-40" />
                  <div className={cn("flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-bold text-white shadow-sm", colors.seat)}>
                    {getInitials(guest)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p>{getDisplayName(guest)}</p>
                    {menu && <p className="truncate text-[10px] font-medium opacity-70">{menu.name}</p>}
                  </div>
                  <button
                    onClick={(event) => { event.stopPropagation(); removeGuestFromPool(guest.id); }}
                    className="rounded-md p-1 text-red-500 opacity-0 transition-all hover:bg-red-100 group-hover:opacity-100"
                    title="Remove guest"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {pool.length === 0 && (
            <p className="py-6 text-center text-sm italic text-muted-foreground">All confirmed guests assigned.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TableOrganization;
