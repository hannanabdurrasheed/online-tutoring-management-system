const express = require("express");
const router = express.Router();

const studentController =
    require("../controllers/studentController");

function requireStudent(req, res, next) {
    if (
        !req.session ||
        !req.session.user
    ) {
        return res.redirect("/login");
    }

    const role = String(
        req.session.user.role ||
        req.session.user.Role ||
        ""
    )
        .trim()
        .toLowerCase();

    if (role !== "student") {
        return res
            .status(403)
            .send("Access denied.");
    }

    next();
}

/*
|--------------------------------------------------------------------------
| Student Dashboard
|--------------------------------------------------------------------------
*/

router.get(
    "/student/dashboard",
    requireStudent,
    (req, res) => {
        return res.render(
            "studentDashboard",
            {
                user: req.session.user
            }
        );
    }
);

/*
|--------------------------------------------------------------------------
| Student Profile
|--------------------------------------------------------------------------
*/

router.get(
    "/student/profile",
    requireStudent,
    studentController.showProfile
);

router.post(
    "/student/profile",
    requireStudent,
    studentController.updateProfile
);

/*
|--------------------------------------------------------------------------
| Student Change Password
|--------------------------------------------------------------------------
*/

router.get(
    "/student/change-password",
    requireStudent,
    studentController.showChangePassword
);

router.post(
    "/student/change-password",
    requireStudent,
    studentController.changePassword
);

/*
|--------------------------------------------------------------------------
| Search Tutors
|--------------------------------------------------------------------------
*/

router.get(
    "/student/tutors",
    requireStudent,
    studentController.showTutors
);

/*
|--------------------------------------------------------------------------
| Tutor Details
|--------------------------------------------------------------------------
*/

router.get(
    "/student/tutors/:id",
    requireStudent,
    studentController.showTutorDetails
);

module.exports = router;