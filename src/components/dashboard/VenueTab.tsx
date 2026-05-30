import { motion } from "framer-motion";
import { MapPin, Users, Phone, Globe, Star } from "lucide-react";

const venue = {
  name: "Rosewood Gardens",
  address: "123 Blossom Lane, Countryside Estate",
  phone: "+1 (555) 123-4567",
  website: "www.rosewoodgardens.com",
  capacity: "50-200 guests",
  rating: 4.8,
  description:
    "A stunning garden venue surrounded by lush greenery, blooming roses, and elegant fountains. Perfect for romantic celebrations with indoor and outdoor spaces.",
  images: [
    "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=600&q=80",
    "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=600&q=80",
    "https://images.unsplash.com/photo-1478146059778-26028b07395a?w=600&q=80",
    "https://images.unsplash.com/photo-1510076857177-7470076d4098?w=600&q=80",
    "https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=600&q=80",
    "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=600&q=80",
  ],
  amenities: ["Parking", "Catering Kitchen", "Bridal Suite", "Sound System", "Garden", "Wheelchair Access"],
};

const VenueTab = () => {
  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl overflow-hidden h-64"
      >
        <img
          src={venue.images[0]}
          alt={venue.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white">
          <h2 className="text-3xl font-display font-bold">{venue.name}</h2>
          <div className="flex items-center gap-2 mt-1 text-white/80">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">{venue.address}</span>
          </div>
        </div>
        <div className="absolute top-4 right-4 flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1.5">
          <Star className="w-4 h-4 text-gold fill-gold" />
          <span className="text-sm font-bold text-sage-dark">{venue.rating}</span>
        </div>
      </motion.div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Users, label: "Capacity", value: venue.capacity },
          { icon: Phone, label: "Phone", value: venue.phone },
          { icon: Globe, label: "Website", value: venue.website },
        ].map((info, i) => (
          <motion.div
            key={info.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-sage-light flex items-center justify-center">
              <info.icon className="w-5 h-5 text-sage-dark" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{info.label}</p>
              <p className="text-sm font-medium">{info.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Description */}
      <div className="glass-card p-6">
        <h3 className="font-display font-semibold text-lg text-sage-dark mb-2">About</h3>
        <p className="text-muted-foreground leading-relaxed">{venue.description}</p>
      </div>

      {/* Amenities */}
      <div className="glass-card p-6">
        <h3 className="font-display font-semibold text-lg text-sage-dark mb-3">Amenities</h3>
        <div className="flex flex-wrap gap-2">
          {venue.amenities.map((a) => (
            <span key={a} className="px-3 py-1.5 rounded-full bg-sage-light text-sage-dark text-sm font-medium">
              {a}
            </span>
          ))}
        </div>
      </div>

      {/* Gallery */}
      <div>
        <h3 className="font-display font-semibold text-lg text-sage-dark mb-3">Gallery</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {venue.images.map((img, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl overflow-hidden aspect-[4/3]"
            >
              <img src={img} alt={`Venue ${i + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform" />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Map Placeholder */}
      <div className="glass-card p-6">
        <h3 className="font-display font-semibold text-lg text-sage-dark mb-3">Location</h3>
        <div className="h-64 rounded-xl bg-sage-light/50 flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <MapPin className="w-10 h-10 mx-auto mb-2 text-sage" />
            <p className="text-sm">Map integration coming soon</p>
            <p className="text-xs mt-1">{venue.address}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VenueTab;
