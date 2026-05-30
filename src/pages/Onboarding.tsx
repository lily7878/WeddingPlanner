import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  Heart,
  CalendarIcon,
  Users,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { getCurrentUser, getSharedEvents, saveCurrentWedding, setSharedEvents } from "@/lib/storage";

const venues = [
  {
    id: 1,
    name: "Rosewood Gardens",
    image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=400&q=80",
    minCapacity: 50,
    maxCapacity: 200,
    type: "Garden",
  },
  {
    id: 2,
    name: "The Grand Ballroom",
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400&q=80",
    minCapacity: 100,
    maxCapacity: 500,
    type: "Indoor",
  },
  {
    id: 3,
    name: "Lakeside Pavilion",
    image: "https://images.unsplash.com/photo-1478146059778-26028b07395a?w=400&q=80",
    minCapacity: 30,
    maxCapacity: 150,
    type: "Waterfront",
  },
  {
    id: 4,
    name: "Vineyard Estate",
    image: "https://images.unsplash.com/photo-1510076857177-7470076d4098?w=400&q=80",
    minCapacity: 80,
    maxCapacity: 300,
    type: "Countryside",
  },
];

const steps = [
  { icon: Heart, label: "Wedding Details" },
  { icon: CalendarIcon, label: "Pick a Date" },
  { icon: Users, label: "Guest Count" },
  { icon: MapPin, label: "Choose Venue" },
];

const Onboarding = () => {
  const [step, setStep] = useState(0);
  const [eventName, setEventName] = useState("");
  const [date, setDate] = useState<Date>();
  const [guestCount, setGuestCount] = useState("");
  const [selectedVenue, setSelectedVenue] = useState<number | null>(null);
  const navigate = useNavigate();

  const guestNum = parseInt(guestCount) || 0;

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

  const availableVenues = useMemo(
    () => venues.filter((venue) => guestNum >= venue.minCapacity && guestNum <= venue.maxCapacity),
    [guestNum],
  );

  const unavailableVenues = useMemo(
    () => venues.filter((venue) => guestNum < venue.minCapacity || guestNum > venue.maxCapacity),
    [guestNum],
  );

  const nextStep = async () => {
    if (step === 0 && !eventName.trim()) {
      toast.error("Please enter the wedding name");
      return;
    }

    if (step === 1 && !date) {
      toast.error("Please select a date");
      return;
    }

    if (step === 2 && !guestCount) {
      toast.error("Please enter the number of guests");
      return;
    }

    if (step < 3) {
      if (step === 2 && selectedVenue) {
        const stillAvailable = venues.find(
          (venue) =>
            venue.id === selectedVenue &&
            guestNum >= venue.minCapacity &&
            guestNum <= venue.maxCapacity,
        );

        if (!stillAvailable) {
          setSelectedVenue(null);
        }
      }

      setStep(step + 1);
      return;
    }

    const venueName = venues.find((venue) => venue.id === selectedVenue)?.name || "To be decided";
    const wedding = saveCurrentWedding({
      name: eventName.trim(),
      date: date?.toISOString() ?? new Date().toISOString(),
      guestCount: guestNum,
      venue: venueName,
    });

    try {
      const createdWedding = await api.createEvent({
        ...wedding,
        createdBy: wedding.ownerEmail || wedding.createdBy,
      });
      const syncedWedding = {
        ...wedding,
        ...createdWedding,
        ownerId: wedding.ownerId,
        ownerName: wedding.ownerName,
        ownerEmail: wedding.ownerEmail,
      };

      setSharedEvents(
        getSharedEvents().map((event) => (event.id === wedding.id ? syncedWedding : event)),
      );
      localStorage.setItem("everafter_event", JSON.stringify(syncedWedding));
    } catch {
      toast.warning("API unavailable. Wedding saved locally for this browser.");
    }

    toast.success("Your wedding is set up. Let's start planning.");
    navigate("/dashboard");
  };

  const prevStep = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1519741497674-611481863552?w=1920&q=80')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-sage/80 via-sage-dark/50 to-sage/70 backdrop-blur-md" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-2xl mx-4"
      >
        <div className="glass-card p-8 md:p-10">
          <div className="flex items-center justify-between mb-8">
            {steps.map((stepItem, index) => (
              <div key={stepItem.label} className="flex items-center">
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                    index <= step
                      ? "bg-sage text-primary-foreground shadow-md"
                      : "bg-sage-light text-muted-foreground",
                  )}
                >
                  {index < step ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <stepItem.icon className="w-5 h-5" />
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "hidden sm:block w-12 md:w-20 h-0.5 mx-2 transition-all",
                      index < step ? "bg-sage" : "bg-sage-light",
                    )}
                  />
                )}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-display font-bold text-sage-dark">
                    Tell us about the wedding
                  </h2>
                  <p className="text-muted-foreground mt-1">
                    Add the couple name or the planning title
                  </p>
                </div>
                <div>
                  <Label className="text-foreground/80">Wedding Name</Label>
                  <Input
                    value={eventName}
                    onChange={(event) => setEventName(event.target.value)}
                    placeholder="e.g. Sarah & Tom's Wedding"
                    className="mt-1.5 bg-white/50 border-sage-light"
                  />
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-display font-bold text-sage-dark">
                    When's the big day?
                  </h2>
                  <p className="text-muted-foreground mt-1">Pick the wedding date</p>
                </div>
                <div className="flex justify-center">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-[280px] justify-start text-left font-normal h-12 bg-white/50 border-sage-light",
                          !date && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : "Select a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="center">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        disabled={(calendarDate) => calendarDate < today}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                {date && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-sage-dark font-medium"
                  >
                    <Sparkles className="inline w-4 h-4 mr-1" />
                    {format(date, "EEEE, MMMM do, yyyy")}
                  </motion.p>
                )}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-display font-bold text-sage-dark">
                    How many guests?
                  </h2>
                  <p className="text-muted-foreground mt-1">An estimate is perfectly fine</p>
                </div>
                <div className="flex justify-center">
                  <Input
                    type="number"
                    min="1"
                    value={guestCount}
                    onChange={(event) => setGuestCount(event.target.value)}
                    placeholder="Number of guests"
                    className="w-[280px] text-center text-lg h-12 bg-white/50 border-sage-light"
                  />
                </div>
                <div className="flex justify-center gap-3">
                  {["30", "80", "150", "250"].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setGuestCount(num)}
                      className="px-4 py-2 rounded-full text-sm bg-sage-light/60 hover:bg-sage-light text-sage-dark transition-all"
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-display font-bold text-sage-dark">
                    Choose a venue
                  </h2>
                  <p className="text-muted-foreground mt-1">
                    Venues matching your {guestNum} guests, or skip and decide later
                  </p>
                </div>

                {availableVenues.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4">
                    {availableVenues.map((venue) => (
                      <button
                        key={venue.id}
                        type="button"
                        onClick={() => setSelectedVenue(venue.id)}
                        className={cn(
                          "relative rounded-xl overflow-hidden border-2 transition-all group",
                          selectedVenue === venue.id
                            ? "border-sage shadow-lg scale-[1.02]"
                            : "border-transparent hover:border-sage/30",
                        )}
                      >
                        <img
                          src={venue.image}
                          alt={venue.name}
                          className="w-full h-28 object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="p-3 bg-white/80 backdrop-blur-sm">
                          <p className="font-display font-semibold text-sm text-sage-dark">
                            {venue.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {venue.type} - {venue.minCapacity}-{venue.maxCapacity} guests
                          </p>
                        </div>
                        {selectedVenue === venue.id && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-sage rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <AlertCircle className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      No venues match {guestNum} guests. Try adjusting your guest count.
                    </p>
                  </div>
                )}

                {unavailableVenues.length > 0 && availableVenues.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2 font-medium">
                      Not available for {guestNum} guests:
                    </p>
                    <div className="grid grid-cols-2 gap-4 opacity-40 pointer-events-none">
                      {unavailableVenues.map((venue) => (
                        <div
                          key={venue.id}
                          className="relative rounded-xl overflow-hidden border-2 border-transparent"
                        >
                          <img
                            src={venue.image}
                            alt={venue.name}
                            className="w-full h-28 object-cover grayscale"
                          />
                          <div className="p-3 bg-white/80 backdrop-blur-sm">
                            <p className="font-display font-semibold text-sm text-muted-foreground">
                              {venue.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {venue.type} - {venue.minCapacity}-{venue.maxCapacity} guests
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between mt-8">
            <Button
              variant="ghost"
              onClick={prevStep}
              disabled={step === 0}
              className="text-sage-dark hover:bg-sage-light/50"
            >
              <ArrowLeft className="mr-2 w-4 h-4" /> Back
            </Button>
            <Button
              onClick={nextStep}
              className="bg-sage hover:bg-sage-dark text-primary-foreground px-8 rounded-xl"
            >
              {step === 3 ? "Start Planning" : "Next"}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Onboarding;
