import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Building2, DollarSign, ExternalLink, Globe, MapPin, Phone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  getCurrentWeddingEvent,
  getCurrentWeddingVenue,
  getVenueCatalog,
  getVenueById,
  getVenueByName,
  refreshVenueCatalog,
  type WeddingVenueInfo,
} from "@/lib/weddingData";

const formatPrice = (value?: number) =>
  `$${Number(value || 0).toLocaleString()}`;

const hasCoordinates = (
  venue: WeddingVenueInfo,
): venue is WeddingVenueInfo & { latitude: number; longitude: number } =>
  typeof venue.latitude === "number" &&
  Number.isFinite(venue.latitude) &&
  typeof venue.longitude === "number" &&
  Number.isFinite(venue.longitude);

const VenueMap = ({
  latitude,
  longitude,
  name,
  address,
}: {
  latitude: number;
  longitude: number;
  name: string;
  address?: string;
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) {
      return;
    }

    const center: L.LatLngExpression = [latitude, longitude];
    const map = L.map(mapContainerRef.current, {
      center,
      zoom: 15,
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: false,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    L.control.attribution({ prefix: false }).addTo(map);

    const popupContent = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = name;
    popupContent.appendChild(title);

    if (address) {
      const location = document.createElement("p");
      location.textContent = address;
      location.style.margin = "4px 0 0";
      popupContent.appendChild(location);
    }

    L.marker(center, {
      icon: L.divIcon({
        className: "venue-map-marker",
        html: '<span aria-hidden="true"></span>',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -28],
      }),
    })
      .addTo(map)
      .bindPopup(popupContent);

    window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [address, latitude, longitude, name]);

  return <div ref={mapContainerRef} className="h-64 w-full rounded-xl" />;
};

const VenueTab = () => {
  const [venue, setVenue] = useState<WeddingVenueInfo | undefined>(() => getCurrentWeddingVenue());
  const [loading, setLoading] = useState(false);
  const event = getCurrentWeddingEvent();

  useEffect(() => {
    if (!event) {
      return;
    }

    let isMounted = true;
    setLoading(!venue);

    Promise.all([
      event.id ? api.getEvent(event.id).catch(() => event) : Promise.resolve(event),
      refreshVenueCatalog().catch(() => getVenueCatalog()),
    ])
      .then(([remoteEvent, venues]) => {
        if (!isMounted) {
          return;
        }

        const venueCatalog = venues;
        const resolvedVenue =
          getVenueById(remoteEvent.venueId ?? event.venueId, venueCatalog) ||
          getVenueByName(remoteEvent.venue || event.venue, venueCatalog);

        setVenue(resolvedVenue);
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [event?.id]);

  if (loading) {
    return (
      <div className="glass-card p-10 text-center text-muted-foreground">
        Loading venue from database...
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="glass-card p-10 text-center text-muted-foreground">
        No venue selected for this wedding.
      </div>
    );
  }

  const infoCards = [
    { icon: Users, label: "Capacity", value: `${venue.minCapacity}-${venue.maxCapacity} guests` },
    { icon: Phone, label: "Phone", value: venue.phone || "Not set" },
    { icon: Globe, label: "Website", value: venue.website || "Not set" },
    { icon: DollarSign, label: "Estimate", value: formatPrice(venue.estimatedPrice || venue.price) },
  ];

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative h-48 overflow-hidden rounded-xl md:h-56"
      >
        {venue.image ? (
          <img
            src={venue.image}
            alt={venue.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-sage-light">
            <Building2 className="h-16 w-16 text-sage-dark" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white">
          <h2 className="font-display text-2xl font-bold md:text-3xl">{venue.name}</h2>
          <div className="mt-1 flex items-center gap-2 text-white/80">
            <MapPin className="h-4 w-4" />
            <span className="text-sm">{venue.address || "Address not set"}</span>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {infoCards.map((info, index) => (
          <motion.div
            key={info.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="glass-card flex items-center gap-3 p-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-light">
              <info.icon className="h-5 w-5 text-sage-dark" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{info.label}</p>
              <p className="truncate text-sm font-medium">{info.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="glass-card p-5">
          <h3 className="mb-3 font-display text-lg font-semibold text-sage-dark">Amenities</h3>
          {venue.amenities?.length ? (
            <div className="flex flex-wrap gap-2">
              {venue.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="rounded-full bg-sage-light px-3 py-1.5 text-sm font-medium text-sage-dark"
                >
                  {amenity}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No amenities added for this venue.</p>
          )}
        </div>

        <div className="glass-card overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-sage-dark">Location</h3>
              <p className="text-xs text-muted-foreground">
                {hasCoordinates(venue)
                  ? `${venue.latitude.toFixed(5)}, ${venue.longitude.toFixed(5)}`
                  : "Coordinates not set"}
              </p>
            </div>
            {hasCoordinates(venue) && (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="rounded-xl text-sage-dark hover:bg-sage-light"
              >
                <a
                  href={`https://www.openstreetmap.org/?mlat=${venue.latitude}&mlon=${venue.longitude}#map=16/${venue.latitude}/${venue.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${venue.name} in OpenStreetMap`}
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
          </div>

          {hasCoordinates(venue) ? (
            <VenueMap
              latitude={venue.latitude}
              longitude={venue.longitude}
              name={venue.name}
              address={venue.address}
            />
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl bg-sage-light/60 text-sm text-muted-foreground">
              Add latitude and longitude in Admin.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VenueTab;
