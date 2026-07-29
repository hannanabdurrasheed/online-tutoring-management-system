const express = require("express");
const router = express.Router();

const Booking = require("../models/Booking");
const Review = require("../models/Review");

/* Student Dashboard */

router.get("/student/dashboard", (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    if (req.session.user.role !== "Student") {
        return res.status(403).send("Access denied.");
    }

    res.render("studentDashboard", {
        user: req.session.user
    });
});

/* Tutor Dashboard */

router.get("/tutor/dashboard", async (req, res) => {
    try {
        if (!req.session.user) {
            return res.redirect("/login");
        }

        if (req.session.user.role !== "Tutor") {
            return res.status(403).send("Access denied.");
        }

        const tutorId = req.session.user.id;

        const bookingStats =
            await Booking.getTutorDashboardStats(tutorId);

        const ratingStats =
            await Review.getAverageRating(tutorId);

        const stats = {
            totalBookings: Number(
                bookingStats?.TotalBookings || 0
            ),

            pendingRequests: Number(
                bookingStats?.PendingRequests || 0
            ),

            approvedSessions: Number(
                bookingStats?.ApprovedSessions || 0
            ),

            completedSessions: Number(
                bookingStats?.CompletedSessions || 0
            ),

            averageRating: Number(
                ratingStats?.AverageRating || 0
            ),

            totalReviews: Number(
                ratingStats?.TotalReviews || 0
            )
        };

        res.render("tutorDashboard", {
            user: req.session.user,
            stats
        });
    } catch (error) {
        console.error("Tutor dashboard error:", error);

        res.status(500).send(
            "Unable to load tutor dashboard."
        );
    }
});



module.exports = router;