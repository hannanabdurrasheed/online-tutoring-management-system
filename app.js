require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");

const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const { connectDatabase } = require("./config/database");
const tutorRoutes = require("./routes/tutorRoutes");
const studentRoutes = require("./routes/studentRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const adminRoutes =
    require("./routes/adminRoutes");
const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 60 * 60 * 1000
        }
    })
);

app.use("/", authRoutes);
app.use("/", dashboardRoutes);
app.use("/", tutorRoutes);
app.use("/", studentRoutes);
app.use("/", bookingRoutes);
app.use(reviewRoutes);
app.use(adminRoutes);
app.get("/", (req, res) => {
    res.render("home");
});

const PORT = process.env.PORT || 3000;

async function startApplication() {
    try {
        await connectDatabase();

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("The application could not start.");
        console.error(error.message);
    }
}

startApplication();