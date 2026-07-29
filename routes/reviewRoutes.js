const express = require("express");
const router = express.Router();

const reviewController = require(
    "../controllers/reviewController"
);

const {
    requireStudent
} = require("../middleware/authMiddleware");

router.get(
    "/student/bookings/:id/review",
    requireStudent,
    reviewController.showReviewForm
);

router.post(
    "/student/bookings/:id/review",
    requireStudent,
    reviewController.createReview
);

module.exports = router;