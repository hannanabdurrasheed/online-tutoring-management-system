const express = require("express");

const bookingController =
    require("../controllers/bookingController");

const router = express.Router();

// Student middleware
function requireStudent(req, res, next) {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    if (req.session.user.role !== "Student") {
        return res.status(403).send(
            "Student access only."
        );
    }

    next();
}

// Tutor middleware
function requireTutor(req, res, next) {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    if (req.session.user.role !== "Tutor") {
        return res.status(403).send(
            "Tutor access only."
        );
    }

    next();
}

// Display booking form
router.get(
    "/student/book/:id",
    requireStudent,
    bookingController.showBookingForm
);

// Create booking
router.post(
    "/student/book/:id",
    requireStudent,
    bookingController.createBooking
);

// Display student bookings
router.get(
    "/student/bookings",
    requireStudent,
    bookingController.showStudentBookings
);

// Display tutor booking requests
router.get(
    "/tutor/bookings",
    requireTutor,
    bookingController.showTutorBookings
);

// Approve or reject booking
router.post(
    "/tutor/bookings/:id/status",
    requireTutor,
    bookingController.updateBookingStatus
);

// Mark booking as completed
router.post(
    "/tutor/bookings/:id/complete",
    requireTutor,
    bookingController.completeBooking
);

module.exports = router;