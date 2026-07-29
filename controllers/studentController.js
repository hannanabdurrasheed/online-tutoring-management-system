const bcrypt = require("bcrypt");

const TutorProfile = require("../models/TutorProfile");
const Review = require("../models/Review");
const Student = require("../models/Student");
const User = require("../models/User");

/*
|--------------------------------------------------------------------------
| Helper Functions
|--------------------------------------------------------------------------
*/

function getLoggedInStudentId(req) {
    if (
        !req.session ||
        !req.session.user
    ) {
        return null;
    }

    return (
        req.session.user.id ||
        req.session.user.UserID ||
        req.session.user.userId ||
        null
    );
}

function redirectWithMessage(
    res,
    route,
    type,
    message
) {
    return res.redirect(
        `${route}?${type}=${encodeURIComponent(message)}`
    );
}

/*
|--------------------------------------------------------------------------
| Student Profile
|--------------------------------------------------------------------------
*/

exports.showProfile = async (req, res) => {
    try {
        const studentId = Number(
            getLoggedInStudentId(req)
        );

        if (
            !Number.isInteger(studentId) ||
            studentId <= 0
        ) {
            return res.redirect("/login");
        }

        const student =
            await Student.findById(studentId);

        if (!student) {
            return res
                .status(404)
                .send("Student profile not found.");
        }

        return res.render("studentProfile", {
            user: req.session.user,
            student,
            success:
                req.query.success || null,
            error:
                req.query.error || null
        });
    } catch (error) {
        console.error(
            "Student profile error:",
            error
        );

        return res.status(500).send(
            "Unable to load student profile."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Update Student Profile
|--------------------------------------------------------------------------
*/

exports.updateProfile = async (req, res) => {
    try {
        const studentId = Number(
            getLoggedInStudentId(req)
        );

        if (
            !Number.isInteger(studentId) ||
            studentId <= 0
        ) {
            return res.redirect("/login");
        }

        const fullName = String(
            req.body.fullName || ""
        ).trim();

        const phoneNumber = String(
            req.body.phoneNumber || ""
        ).trim();

        if (!fullName) {
            return redirectWithMessage(
                res,
                "/student/profile",
                "error",
                "Full name is required."
            );
        }

        if (fullName.length > 150) {
            return redirectWithMessage(
                res,
                "/student/profile",
                "error",
                "Full name cannot exceed 150 characters."
            );
        }

        if (phoneNumber.length > 30) {
            return redirectWithMessage(
                res,
                "/student/profile",
                "error",
                "Phone number cannot exceed 30 characters."
            );
        }

        const updated =
            await Student.updateProfile(
                studentId,
                fullName,
                phoneNumber
            );

        if (!updated) {
            return redirectWithMessage(
                res,
                "/student/profile",
                "error",
                "The profile could not be updated."
            );
        }

        /*
         * Keep the session information synchronized
         * with the updated database information.
         */
        req.session.user.name = fullName;

        if (
            Object.prototype.hasOwnProperty.call(
                req.session.user,
                "FullName"
            )
        ) {
            req.session.user.FullName =
                fullName;
        }

        return req.session.save(
            (sessionError) => {
                if (sessionError) {
                    console.error(
                        "Profile session save error:",
                        sessionError
                    );
                }

                return redirectWithMessage(
                    res,
                    "/student/profile",
                    "success",
                    "Profile updated successfully."
                );
            }
        );
    } catch (error) {
        console.error(
            "Update student profile error:",
            error
        );

        return redirectWithMessage(
            res,
            "/student/profile",
            "error",
            "Unable to update the profile."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Show Change Password Page
|--------------------------------------------------------------------------
*/

exports.showChangePassword = (
    req,
    res
) => {
    return res.render(
        "studentChangePassword",
        {
            user:
                req.session.user || null,
            success:
                req.query.success || null,
            error:
                req.query.error || null
        }
    );
};

/*
|--------------------------------------------------------------------------
| Change Student Password
|--------------------------------------------------------------------------
*/

exports.changePassword = async (
    req,
    res
) => {
    try {
        const studentId = Number(
            getLoggedInStudentId(req)
        );

        if (
            !Number.isInteger(studentId) ||
            studentId <= 0
        ) {
            return res.redirect("/login");
        }

        const currentPassword = String(
            req.body.currentPassword || ""
        );

        const newPassword = String(
            req.body.newPassword || ""
        );

        const confirmPassword = String(
            req.body.confirmPassword || ""
        );

        if (
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "Please complete all password fields."
            );
        }

        if (newPassword.length < 8) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The new password must contain at least 8 characters."
            );
        }

        if (newPassword.length > 100) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The new password cannot exceed 100 characters."
            );
        }

        if (
            newPassword !==
            confirmPassword
        ) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The new passwords do not match."
            );
        }

        if (
            currentPassword ===
            newPassword
        ) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The new password must be different from the current password."
            );
        }

        const user =
            await User.findById(studentId);

        if (!user) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The student account could not be found."
            );
        }

        const normalizedRole = String(
            user.Role || ""
        )
            .trim()
            .toLowerCase();

        if (
            normalizedRole !== "student"
        ) {
            return res
                .status(403)
                .send("Access denied.");
        }

        if (!user.PasswordHash) {
            console.error(
                "PasswordHash was not returned for user:",
                studentId
            );

            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The current password could not be verified."
            );
        }

        const currentPasswordMatches =
            await bcrypt.compare(
                currentPassword,
                user.PasswordHash
            );

        if (!currentPasswordMatches) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The current password is incorrect."
            );
        }

        const sameAsExistingPassword =
            await bcrypt.compare(
                newPassword,
                user.PasswordHash
            );

        if (sameAsExistingPassword) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The new password must be different from the current password."
            );
        }

        const newPasswordHash =
            await bcrypt.hash(
                newPassword,
                12
            );

        const passwordUpdated =
            await User.updatePassword(
                studentId,
                newPasswordHash
            );

        if (!passwordUpdated) {
            return redirectWithMessage(
                res,
                "/student/change-password",
                "error",
                "The password could not be updated."
            );
        }

        return redirectWithMessage(
            res,
            "/student/change-password",
            "success",
            "Password changed successfully."
        );
    } catch (error) {
        console.error(
            "Student change password error:",
            error
        );

        return redirectWithMessage(
            res,
            "/student/change-password",
            "error",
            "Unable to change the password. Please try again."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Search Tutors
|--------------------------------------------------------------------------
*/

exports.showTutors = async (
    req,
    res
) => {
    try {
        const search = String(
            req.query.search || ""
        ).trim();

        const allTutors =
            await TutorProfile.findAll();

        const tutors = search
            ? allTutors.filter(
                (tutor) => {
                    const searchableText = [
                        tutor.FullName,
                        tutor.Email,
                        tutor.Subject,
                        tutor.Qualification,
                        tutor.Biography
                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();

                    return searchableText.includes(
                        search.toLowerCase()
                    );
                }
            )
            : allTutors;

        return res.render(
            "searchTutors",
            {
                user:
                    req.session.user,
                tutors,
                search
            }
        );
    } catch (error) {
        console.error(
            "Search tutors error:",
            error
        );

        return res.status(500).send(
            "Unable to load tutors."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Tutor Details
|--------------------------------------------------------------------------
*/

exports.showTutorDetails = async (
    req,
    res
) => {
    try {
        const tutorProfileId =
            Number(req.params.id);

        if (
            !Number.isInteger(
                tutorProfileId
            ) ||
            tutorProfileId <= 0
        ) {
            return res
                .status(400)
                .send(
                    "Invalid tutor profile."
                );
        }

        const tutor =
            await TutorProfile.findByProfileId(
                tutorProfileId
            );

        if (!tutor) {
            return res
                .status(404)
                .send("Tutor not found.");
        }

        /*
         * TutorProfileID and UserID are different.
         * Reviews store the tutor's Users.UserID
         * in the TutorID column.
         */
        const tutorUserId =
            tutor.UserID ||
            tutor.TutorID;

        const reviews =
            await Review.getTutorReviews(
                tutorUserId
            );

        const ratingSummary =
            await Review.getAverageRating(
                tutorUserId
            );

        tutor.AverageRating =
            ratingSummary &&
            ratingSummary.AverageRating
                ? ratingSummary.AverageRating
                : 0;

        tutor.TotalReviews =
            ratingSummary &&
            ratingSummary.TotalReviews
                ? ratingSummary.TotalReviews
                : 0;

        return res.render(
            "tutorDetails",
            {
                user:
                    req.session.user,
                tutor,
                reviews
            }
        );
    } catch (error) {
        console.error(
            "Tutor details error:",
            error
        );

        return res.status(500).send(
            "Unable to load tutor details."
        );
    }
};