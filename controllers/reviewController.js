const Booking = require("../models/Booking");
const Review = require("../models/Review");

// Show the review form
exports.showReviewForm = async (req, res) => {
    try {
        const studentId = req.session.user.id;
        const bookingId = req.params.id;

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent("Booking not found.")
            );
        }

        if (
            Number(booking.StudentID) !==
            Number(studentId)
        ) {
            return res.status(403).send(
                "Access denied."
            );
        }

        if (booking.Status !== "Completed") {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent(
                    "You can only review a completed booking."
                )
            );
        }

        const existingReview =
            await Review.findByBookingId(bookingId);

        if (existingReview) {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent(
                    "You have already reviewed this booking."
                )
            );
        }

        return res.render("reviewForm", {
            user: req.session.user,
            booking,
            error: req.query.error || ""
        });

    } catch (error) {
        console.error(
            "Show review form error:",
            error
        );

        return res.status(500).send(
            "Unable to load the review page."
        );
    }
};

// Submit a review
exports.createReview = async (req, res) => {
    try {
        const studentId = req.session.user.id;
        const bookingId = req.params.id;

        const rating = Number(req.body.rating);

        const review =
            typeof req.body.review === "string"
                ? req.body.review.trim()
                : "";

        if (
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            return res.redirect(
                `/student/bookings/${bookingId}/review?error=${encodeURIComponent(
                    "Please select a rating between 1 and 5."
                )}`
            );
        }

        if (review.length > 1000) {
            return res.redirect(
                `/student/bookings/${bookingId}/review?error=${encodeURIComponent(
                    "Your review cannot exceed 1000 characters."
                )}`
            );
        }

        const booking = await Booking.findById(
            bookingId
        );

        if (!booking) {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent(
                    "Booking not found."
                )
            );
        }

        if (
            Number(booking.StudentID) !==
            Number(studentId)
        ) {
            return res.status(403).send(
                "Access denied."
            );
        }

        if (booking.Status !== "Completed") {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent(
                    "You can only review a completed booking."
                )
            );
        }

        const existingReview =
            await Review.findByBookingId(
                bookingId
            );

        if (existingReview) {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent(
                    "You have already reviewed this booking."
                )
            );
        }

        await Review.createReview({
            bookingId,
            tutorId: booking.TutorID,
            studentId,
            rating,
            review
        });

        return res.redirect(
            "/student/bookings?reviewSuccess=1"
        );

    } catch (error) {
        console.error(
            "Create review error:",
            error
        );

        if (
            error.number === 2627 ||
            error.number === 2601
        ) {
            return res.redirect(
                "/student/bookings?reviewError=" +
                encodeURIComponent(
                    "You have already reviewed this booking."
                )
            );
        }

        return res.status(500).send(
            "Unable to submit the review."
        );
    }
};