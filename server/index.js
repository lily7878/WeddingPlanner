const app = require("./app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`EverAfter API running on http://localhost:${PORT}`);
});
