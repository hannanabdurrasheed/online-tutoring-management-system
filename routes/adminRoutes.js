const express = require("express");

const router = express.Router();

const adminController = require("../controllers/adminController");

const { requireAdmin } = require("../middleware/authMiddleware");

/*
|--------------------------------------------------------------------------
| Admin Dashboard
|--------------------------------------------------------------------------
*/

router.get(
    "/admin/dashboard",
    requireAdmin,
    adminController.showDashboard
);

/*
|--------------------------------------------------------------------------
| Student Management
|--------------------------------------------------------------------------
*/

router.get(
    "/admin/students",
    requireAdmin,
    adminController.showStudents
);

router.post(
    "/admin/students/:studentId/delete",
    requireAdmin,
    adminController.deleteStudent
);

/*
|--------------------------------------------------------------------------
| Tutor Management
|--------------------------------------------------------------------------
*/

router.get(
    "/admin/tutors",
    requireAdmin,
    adminController.showTutors
);

router.post(
    "/admin/tutors/:tutorId/delete",
    requireAdmin,
    adminController.deleteTutor
);

/*
|--------------------------------------------------------------------------
| Booking Management
|--------------------------------------------------------------------------
*/

router.get(
    "/admin/bookings",
    requireAdmin,
    adminController.showBookings
);

router.post(
    "/admin/bookings/:bookingId/cancel",
    requireAdmin,
    adminController.cancelBooking
);

/*
|--------------------------------------------------------------------------
| Review Management
|--------------------------------------------------------------------------
*/

router.get(
    "/admin/reviews",
    requireAdmin,
    adminController.showReviews
);

module.exports = router;