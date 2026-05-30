import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DollarSign,
  Download,
  FileText,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  UploadCloud,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  getVendors,
  getCurrentWeddingEvent,
  saveVendors,
  VENDOR_CATEGORIES,
  type VendorPaymentStatus,
  type WeddingVendor,
} from "@/lib/weddingData";
import { formatCurrency } from "@/lib/formatters";
import {
  buildVendorImportTemplate,
  parseVendorCsv,
  VENDOR_IMPORT_COLUMNS,
} from "@/lib/vendorImport";
import {
  cleanVendor,
  createEmptyVendorDraft,
  createVendorFromDraft,
  getVendorPaidAmount,
  getVendorRemainingAmount,
  getVendorSummary,
} from "@/lib/vendorService";
import { api } from "@/lib/api";

const paymentStatusMeta: Record<VendorPaymentStatus, { label: string; className: string }> = {
  none: {
    label: "Nothing paid",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  advance: {
    label: "Advance paid",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  paid: {
    label: "Fully paid",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

const VendorsTab = () => {
  const [vendors, setVendors] = useState<WeddingVendor[]>(() => getVendors());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [isDraggingImport, setIsDraggingImport] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [newVendor, setNewVendor] = useState(() => createEmptyVendorDraft());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { totalEstimated, totalPaid, totalRemaining, advanceCount } = getVendorSummary(vendors);

  useEffect(() => {
    const eventId = getCurrentWeddingEvent()?.id;
    if (!eventId) {
      return;
    }

    let isMounted = true;
    api.getEventVendors(eventId)
      .then((remoteVendors) => {
        if (isMounted && remoteVendors.length > 0) {
          setVendors(remoteVendors);
          saveVendors(remoteVendors);
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredVendors = vendors.filter((vendor) => {
    const searchText = `${vendor.name} ${vendor.category} ${vendor.email} ${vendor.phone}`.toLowerCase();
    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "all" || vendor.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const commitVendors = (nextVendors: WeddingVendor[]) => {
    const cleaned = nextVendors.map(cleanVendor);
    setVendors(cleaned);
    saveVendors(cleaned);
  };

  const addVendor = () => {
    const { vendor, error } = createVendorFromDraft(newVendor);
    if (error || !vendor) {
      toast.error(error || "Vendor could not be added");
      return;
    }

    commitVendors([...vendors, vendor]);
    setNewVendor(createEmptyVendorDraft());
    setDialogOpen(false);
    toast.success("Vendor added");
  };

  const updateVendor = (id: number, patch: Partial<WeddingVendor>) => {
    commitVendors(vendors.map((vendor) => (
      vendor.id === id ? cleanVendor({ ...vendor, ...patch }) : vendor
    )));
  };

  const removeVendor = (id: number) => {
    commitVendors(vendors.filter((vendor) => vendor.id !== id));
    toast.success("Vendor removed");
  };

  const downloadTemplate = () => {
    const blob = new Blob([buildVendorImportTemplate()], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "vendor_import_template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Template downloaded");
  };

  const importVendorFile = (file?: File) => {
    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Only .csv files are accepted");
      return;
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const { imported, skipped } = parseVendorCsv(readerEvent.target?.result as string, vendors);
      commitVendors([...vendors, ...imported]);
      setImportDialogOpen(false);
      toast.success(`${imported.length} vendors imported${skipped ? `, ${skipped} skipped` : ""}`);
    };
    reader.readAsText(file);
  };

  const importCSV = (event: React.ChangeEvent<HTMLInputElement>) => {
    importVendorFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleImportDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingImport(false);
    importVendorFile(event.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-sage-dark">Vendors</h2>
          <p className="text-sm text-muted-foreground">
            Track the wedding services chosen by the couple and their payment status.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="rounded-xl border-sage text-sage-dark hover:bg-sage-light">
                <Upload className="mr-2 h-4 w-4" /> Import
              </Button>
            </DialogTrigger>
            <DialogContent className="glass max-h-[88vh] max-w-5xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-2xl text-sage-dark">Import Vendors</DialogTitle>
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
                          {VENDOR_IMPORT_COLUMNS.map((item) => (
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
                      <li>Same email, phone or vendor name plus category is skipped.</li>
                      <li>Rows without vendor name or total price are skipped.</li>
                      <li>Invalid category or payment status values use defaults.</li>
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
                          Download a ready-to-edit CSV with vendor names, prices and payment status.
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
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={importCSV} />

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-xl bg-sage font-semibold text-white shadow-md hover:bg-sage-dark">
                <Plus className="mr-2 h-4 w-4" /> Add Vendor
              </Button>
            </DialogTrigger>
            <DialogContent className="glass max-h-[88vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display">Add Vendor</DialogTitle>
              </DialogHeader>
              <div className="mt-4 space-y-4">
                <div>
                  <Label>Vendor Name *</Label>
                  <Input value={newVendor.name} onChange={(event) => setNewVendor({ ...newVendor, name: event.target.value })} className="mt-1 bg-white/50" />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={newVendor.category} onValueChange={(value) => setNewVendor({ ...newVendor, category: value })}>
                    <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                    <SelectContent>{VENDOR_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Phone</Label>
                    <Input value={newVendor.phone} onChange={(event) => setNewVendor({ ...newVendor, phone: event.target.value })} className="mt-1 bg-white/50" />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input value={newVendor.email} onChange={(event) => setNewVendor({ ...newVendor, email: event.target.value })} className="mt-1 bg-white/50" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <Label>Total Price ($) *</Label>
                    <Input type="number" min="0" value={newVendor.totalPrice} onChange={(event) => setNewVendor({ ...newVendor, totalPrice: event.target.value })} className="mt-1 bg-white/50" />
                  </div>
                  <div>
                    <Label>Payment Status</Label>
                    <Select value={newVendor.paymentStatus} onValueChange={(value) => setNewVendor({ ...newVendor, paymentStatus: value as VendorPaymentStatus })}>
                      <SelectTrigger className="mt-1 bg-white/50"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(paymentStatusMeta).map(([value, meta]) => (
                          <SelectItem key={value} value={value}>{meta.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Advance Paid ($)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={newVendor.advancePaid}
                      onChange={(event) => setNewVendor({ ...newVendor, advancePaid: event.target.value })}
                      className="mt-1 bg-white/50"
                      disabled={newVendor.paymentStatus !== "advance"}
                    />
                  </div>
                </div>
                <div>
                  <Label>Notes</Label>
                  <Input value={newVendor.notes} onChange={(event) => setNewVendor({ ...newVendor, notes: event.target.value })} className="mt-1 bg-white/50" />
                </div>
                <Button onClick={addVendor} className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white shadow-lg hover:bg-emerald-700">
                  Add Vendor
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: "Vendors", value: vendors.length, icon: Wallet, color: "text-sage-dark" },
          { label: "Estimated", value: formatCurrency(totalEstimated), icon: DollarSign, color: "text-amber-600" },
          { label: "Paid", value: formatCurrency(totalPaid), icon: Wallet, color: "text-emerald-600" },
          { label: "Remaining", value: formatCurrency(totalRemaining), icon: DollarSign, color: "text-rose-500" },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="glass-card flex items-center gap-3 p-4"
          >
            <stat.icon className={cn("h-8 w-8", stat.color)} />
            <div>
              <p className="font-display text-xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search vendors..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="border-sage-light bg-white/50 pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full border-sage-light bg-white/50 sm:w-[190px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {VENDOR_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>{category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredVendors.map((vendor, index) => {
          const paidAmount = getVendorPaidAmount(vendor);
          const remainingAmount = getVendorRemainingAmount(vendor);
          const meta = paymentStatusMeta[vendor.paymentStatus];

          return (
            <motion.div
              key={vendor.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-display text-lg font-semibold text-foreground">{vendor.name}</h4>
                  <span className="mt-1 inline-flex rounded-full bg-sage-light px-2 py-0.5 text-xs text-sage-dark">
                    {vendor.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeVendor(vendor.id)}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  title="Remove vendor"
                  aria-label="Remove vendor"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <div className="rounded-xl bg-white/45 p-3">
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="mt-1 font-semibold text-sage-dark">{formatCurrency(vendor.totalPrice)}</p>
                </div>
                <div className="rounded-xl bg-white/45 p-3">
                  <p className="text-xs text-muted-foreground">Paid</p>
                  <p className="mt-1 font-semibold text-emerald-700">{formatCurrency(paidAmount)}</p>
                </div>
                <div className="rounded-xl bg-white/45 p-3">
                  <p className="text-xs text-muted-foreground">Remaining</p>
                  <p className="mt-1 font-semibold text-rose-600">{formatCurrency(remainingAmount)}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_130px_130px]">
                <div>
                  <Label className="text-xs">Payment Status</Label>
                  <Select value={vendor.paymentStatus} onValueChange={(value) => updateVendor(vendor.id, { paymentStatus: value as VendorPaymentStatus })}>
                    <SelectTrigger className="mt-1 h-9 bg-white/50 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(paymentStatusMeta).map(([value, status]) => (
                        <SelectItem key={value} value={value}>{status.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Total Price</Label>
                  <Input
                    type="number"
                    min="0"
                    value={vendor.totalPrice}
                    onChange={(event) => updateVendor(vendor.id, { totalPrice: Number(event.target.value) || 0 })}
                    className="mt-1 h-9 bg-white/50 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs">Advance</Label>
                  <Input
                    type="number"
                    min="0"
                    value={vendor.paymentStatus === "advance" ? vendor.advancePaid : ""}
                    onChange={(event) => updateVendor(vendor.id, { advancePaid: Number(event.target.value) || 0 })}
                    className="mt-1 h-9 bg-white/50 text-xs"
                    disabled={vendor.paymentStatus !== "advance"}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span className={cn("rounded-full border px-3 py-1 text-xs font-semibold", meta.className)}>{meta.label}</span>
                {vendor.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{vendor.phone}</span>}
                {vendor.email && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{vendor.email}</span>}
              </div>

              {vendor.notes && <p className="mt-3 text-sm text-foreground/70">{vendor.notes}</p>}
            </motion.div>
          );
        })}
      </div>

      {filteredVendors.length === 0 && (
        <div className="glass-card p-8 text-center text-muted-foreground">
          No vendors found.
        </div>
      )}

      {advanceCount > 0 && (
        <p className="text-xs text-muted-foreground">
          Vendors with advance payments are counted in Budget with their full estimated price and current paid amount.
        </p>
      )}
    </div>
  );
};

export default VendorsTab;
