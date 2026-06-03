const express = require("express");
const cors = require("cors");
const eventsRouter = require("./routes/events");
const menusRouter = require("./routes/menus");
const venuesRouter = require("./routes/venues");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    name: "EverAfter API",
    status: "ok",
    endpoints: ["/api/Events", "/api/Events/:eventId/Guests", "/api/Menus", "/api/Venues"],
  });
});

app.use("/api/Events", eventsRouter);
app.use("/api/Menus", menusRouter);
app.use("/api/Venues", venuesRouter);

app.use((req, res) => {
  res.status(404).json({
    message: "Endpoint not found",
    path: req.originalUrl,
  });
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || "Internal server error",
    details: err.details,
  });
});

module.exports = app;
