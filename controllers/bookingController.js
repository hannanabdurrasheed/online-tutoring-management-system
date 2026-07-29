const Booking = require("../models/Booking");
const TutorProfile = require("../models/TutorProfile");
const TutorAvailability = require("../models/TutorAvailability");

// Display booking form
exports.showBookingForm = async (req, res) => {
    try {
        const tutorProfileId = req.params.id;

        const tutor = await TutorProfile.findByProfileId(
            tutorProfileId
        );

        if (!tutor) {
            return res.status(404).send(
                "Tutor not found."
            );
        }

        const availability =
            await TutorAvailability.findAvailableByTutorId(
                tutor.UserID
            );

        return res.render("bookTutor", {
            user: req.session.user,
            tutor,
            availability,
            error: req.query.error || ""
        });

    } catch (error) {
        console.error(
            "Booking form error:",
            error
        );

        return res.status(500).send(
            "Unable to load the booking page."
        );
    }
};

// Create a new booking
exports.createBooking = async (req, res) => {
    try {
        const studentId = req.session.user.id;
        const tutorProfileId = req.params.id;

        const {
            availabilityId,
            studentMessage
        } = req.body;

        if (!availabilityId) {
            return res.redirect(
                `/student/book/${tutorProfileId}?error=${encodeURIComponent(
                    "Please select an available time slot."
                )}`
            );
        }

        const tutor = await TutorProfile.findByProfileId(
            tutorProfileId
        );

        if (!tutor) {
            return res.status(404).send(
                "Tutor not found."
            );
        }

        const selectedSlot =
            await TutorAvailability.findAvailableById(
                availabilityId
            );

        if (!selectedSlot) {
            return res.redirect(
                `/student/book/${tutorProfileId}?error=${encodeURIComponent(
                    "This time slot is no longer available."
                )}`
            );
        }

        if (
            Number(selectedSlot.TutorID) !==
            Number(tutor.UserID)
        ) {
            return res.status(400).send(
                "The selected time slot does not belong to this tutor."
            );
        }

        await Booking.createBooking({
            studentId,
            tutorId: tutor.UserID,
            availabilityId: selectedSlot.AvailabilityID,
            subject: tutor.Subject,
            sessionDate: selectedSlot.AvailableDate,
            startTime: selectedSlot.StartTime,
            endTime: selectedSlot.EndTime,
            studentMessage
        });

        await TutorAvailability.markAsBooked(
            selectedSlot.AvailabilityID
        );

        return res.redirect(
            "/student/bookings?success=1"
        );

    } catch (error) {
        console.error(
            "Create booking error:",
            error
        );

        return res.status(500).send(
            "Unable to create the booking."
        );
    }
};

// Display all bookings belonging to the logged-in student
exports.showStudentBookings = async (req, res) => {
    try {
        const studentId = req.session.user.id;

        const bookings =
            await Booking.findStudentBookings(
                studentId
            );

        return res.render("studentBookings", {
            user: req.session.user,
            bookings,
            success: req.query.success === "1",
            reviewSuccess:
                req.query.reviewSuccess === "1"
        });

    } catch (error) {
        console.error(
            "Student bookings error:",
            error
        );

        return res.status(500).send(
            "Unable to load student bookings."
        );
    }
};

// Display all booking requests belonging to the logged-in tutor
exports.showTutorBookings = async (req, res) => {
    try {
        const tutorId = req.session.user.id;

        const bookings =
            await Booking.findTutorBookings(
                tutorId
            );

        return res.render("tutorBookings", {
            user: req.session.user,
            bookings
        });

    } catch (error) {
        console.error(
            "Tutor bookings error:",
            error
        );

        return res.status(500).send(
            "Unable to load tutor bookings."
        );
    }
};

// Allow a tutor to approve or reject a booking
exports.updateBookingStatus = async (req, res) => {
    try {
        const tutorId = req.session.user.id;
        const bookingId = req.params.id;

        const {
            status,
            tutorResponse
        } = req.body;

        const allowedStatuses = [
            "Approved",
            "Rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).send(
                "Invalid booking status."
            );
        }

        const booking = await Booking.findById(
            bookingId
        );

        if (!booking) {
            return res.status(404).send(
                "Booking not found."
            );
        }

        if (
            Number(booking.TutorID) !==
            Number(tutorId)
        ) {
            return res.status(403).send(
                "Access denied."
            );
        }

        if (booking.Status !== "Pending") {
            return res.status(400).send(
                "This booking has already been processed."
            );
        }

        const rowsAffected =
            await Booking.updateBookingStatus(
                bookingId,
                tutorId,
                status,
                tutorResponse
            );

        if (rowsAffected === 0) {
            return res.status(400).send(
                "The booking could not be updated."
            );
        }

        return res.redirect(
            "/tutor/bookings"
        );

    } catch (error) {
        console.error(
            "Update booking error:",
            error
        );

        return res.status(500).send(
            "Unable to update the booking."
        );
    }
};

// Allow a tutor to mark an approved booking as completed
exports.completeBooking = async (req, res) => {
    try {
        const tutorId = req.session.user.id;
        const bookingId = req.params.id;

        const booking = await Booking.findById(
            bookingId
        );

        if (!booking) {
            return res.status(404).send(
                "Booking not found."
            );
        }

        if (
            Number(booking.TutorID) !==
            Number(tutorId)
        ) {
            return res.status(403).send(
                "Access denied."
            );
        }

        if (booking.Status !== "Approved") {
            return res.status(400).send(
                "Only approved bookings can be marked as completed."
            );
        }

        const rowsAffected =
            await Booking.markAsCompleted(
                bookingId,
                tutorId
            );

        if (rowsAffected === 0) {
            return res.status(400).send(
                "The booking could not be marked as completed."
            );
        }

        return res.redirect(
            "/tutor/bookings"
        );

    } catch (error) {
        console.error(
            "Complete booking error:",
            error
        );

        return res.status(500).send(
            "Unable to complete the booking."
        );
    }
};