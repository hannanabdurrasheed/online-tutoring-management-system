const express = require("express");
const router = express.Router();

const tutorController = require("../controllers/tutorController");
const { requireTutor } = require("../middleware/authMiddleware");

// Show tutor profile
router.get(
    "/tutor/profile",
    requireTutor,
    tutorController.showProfileForm
);

// Save tutor profile
router.post(
    "/tutor/profile",
    requireTutor,
    tutorController.saveProfile
);
router.get(
    "/tutor/availability",
    requireTutor,
    tutorController.showAvailability
);

router.post(
    "/tutor/availability",
    requireTutor,
    tutorController.createAvailability
);

router.post(
    "/tutor/availability/:id/delete",
    requireTutor,
    tutorController.deleteAvailability
);
module.exports = router;