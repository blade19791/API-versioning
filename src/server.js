import "dotenv/config";
import express from "express";
const app = express();
const port = process.env.PORT;

app.use(express.json());

//URl versioning routes
import userRoutesV2 from "./routes/v2/user.route.js";
app.use("/api/v2", userRoutesV2);
app.use("/api/v1", (req, res, next) => {
  res.set("Deprecation", "true");
  res.set("Sunset", "Sat 30 Dec 2023 00:00:00 GMT");
  next();
});
app.use("/api/v1", (req, res) => {
  res.status(410).json({
    message:
      "This API version is no longer supported. Please upgrade to the latest version.",
    replacement: "/api/v2/user",
  });
});

//Header versioning routes
import userRoutesHeader from "./routes/header-versioning/user.route.js";
app.use("/", userRoutesHeader);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
