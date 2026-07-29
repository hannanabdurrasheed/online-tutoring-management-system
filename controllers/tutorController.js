const TutorProfile = require("../models/TutorProfile");
const TutorAvailability = require("../models/TutorAvailability");

/*
|--------------------------------------------------------------------------
| Helper Functions
|--------------------------------------------------------------------------
*/

function getLoggedInTutorId(req) {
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
| Show Tutor Profile Form
|--------------------------------------------------------------------------
*/

exports.showProfileForm = async (req, res) => {
    try {
        const tutorId = Number(
            getLoggedInTutorId(req)
        );

        if (
            !Number.isInteger(tutorId) ||
            tutorId <= 0
        ) {
            return res.redirect("/login");
        }

        const account =
            await TutorProfile.findTutorAccountById(
                tutorId
            );

        if (!account) {
            return res
                .status(404)
                .send("Tutor account not found.");
        }

        const tutorProfile =
            await TutorProfile.findByUserId(
                tutorId
            );

        /*
         * Combine the account information and tutor
         * profile information into one object.
         *
         * This also allows the page to load before a
         * tutor has created a TutorProfiles record.
         */
        const profile = {
            UserID: account.UserID,
            FullName: account.FullName,
            Email: account.Email,
            PhoneNumber:
                account.PhoneNumber || "",
            Role: account.Role,
            CreatedAt: account.CreatedAt,

            TutorProfileID:
                tutorProfile
                    ? tutorProfile.TutorProfileID
                    : null,

            Subject:
                tutorProfile
                    ? tutorProfile.Subject
                    : "",

            Qualification:
                tutorProfile &&
                tutorProfile.Qualification
                    ? tutorProfile.Qualification
                    : "",

            Biography:
                tutorProfile &&
                tutorProfile.Biography
                    ? tutorProfile.Biography
                    : "",

            HourlyRate:
                tutorProfile &&
                tutorProfile.HourlyRate !== null &&
                tutorProfile.HourlyRate !== undefined
                    ? tutorProfile.HourlyRate
                    : "",

            AverageRating:
                tutorProfile &&
                tutorProfile.AverageRating
                    ? tutorProfile.AverageRating
                    : 0,

            UpdatedAt:
                tutorProfile
                    ? tutorProfile.UpdatedAt
                    : null
        };

        return res.render("tutorProfile", {
            user: req.session.user,
            profile,
            hasProfile: Boolean(tutorProfile),
            success:
                req.query.success || null,
            error:
                req.query.error || null
        });
    } catch (error) {
        console.error(
            "Tutor profile load error:",
            error
        );

        return res.status(500).send(
            "Unable to load tutor profile."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Create or Update Tutor Profile
|--------------------------------------------------------------------------
*/

exports.saveProfile = async (req, res) => {
    try {
        const tutorId = Number(
            getLoggedInTutorId(req)
        );

        if (
            !Number.isInteger(tutorId) ||
            tutorId <= 0
        ) {
            return res.redirect("/login");
        }

        const fullName = String(
            req.body.fullName || ""
        ).trim();

        const phoneNumber = String(
            req.body.phoneNumber || ""
        ).trim();

        const subject = String(
            req.body.subject || ""
        ).trim();

        const qualification = String(
            req.body.qualification || ""
        ).trim();

        const biography = String(
            req.body.biography || ""
        ).trim();

        const hourlyRateInput = String(
            req.body.hourlyRate || ""
        ).trim();

        /*
         * Required-field validation
         */
        if (!fullName) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Full name is required."
            );
        }

        if (!subject) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Subject is required."
            );
        }

        /*
         * Database length validation
         */
        if (fullName.length > 150) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Full name cannot exceed 150 characters."
            );
        }

        if (phoneNumber.length > 30) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Phone number cannot exceed 30 characters."
            );
        }

        if (subject.length > 200) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Subject cannot exceed 200 characters."
            );
        }

        if (qualification.length > 400) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Qualification cannot exceed 400 characters."
            );
        }

        if (biography.length > 2000) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Biography cannot exceed 2,000 characters."
            );
        }

        /*
         * Hourly-rate validation
         *
         * The rate may be left empty. When supplied,
         * it must be a valid amount greater than zero.
         */
        let hourlyRate = null;

        if (hourlyRateInput !== "") {
            hourlyRate =
                Number(hourlyRateInput);

            if (
                !Number.isFinite(hourlyRate) ||
                hourlyRate <= 0
            ) {
                return redirectWithMessage(
                    res,
                    "/tutor/profile",
                    "error",
                    "Hourly rate must be greater than zero."
                );
            }

            if (hourlyRate > 99999999.99) {
                return redirectWithMessage(
                    res,
                    "/tutor/profile",
                    "error",
                    "Hourly rate is too large."
                );
            }

            /*
             * Keep the value at two decimal places.
             */
            hourlyRate =
                Number(hourlyRate.toFixed(2));
        }

        /*
         * Confirm that the logged-in account is
         * actually a tutor.
         */
        const tutorAccount =
            await TutorProfile.findTutorAccountById(
                tutorId
            );

        if (!tutorAccount) {
            return res
                .status(403)
                .send("Access denied.");
        }

        /*
         * Update the tutor's Users record.
         */
        const accountUpdated =
            await TutorProfile.updateTutorAccount({
                userId: tutorId,
                fullName,
                phoneNumber
            });

        if (!accountUpdated) {
            return redirectWithMessage(
                res,
                "/tutor/profile",
                "error",
                "Tutor account information could not be updated."
            );
        }

        /*
         * Create or update the TutorProfiles record.
         */
        const existingProfile =
            await TutorProfile.findByUserId(
                tutorId
            );

        if (existingProfile) {
            const profileUpdated =
                await TutorProfile.updateProfile({
                    userId: tutorId,
                    subject,
                    qualification,
                    biography,
                    hourlyRate
                });

            if (!profileUpdated) {
                return redirectWithMessage(
                    res,
                    "/tutor/profile",
                    "error",
                    "Tutor profile information could not be updated."
                );
            }
        } else {
            const createdProfile =
                await TutorProfile.createProfile({
                    userId: tutorId,
                    subject,
                    qualification,
                    biography,
                    hourlyRate
                });

            if (!createdProfile) {
                return redirectWithMessage(
                    res,
                    "/tutor/profile",
                    "error",
                    "Tutor profile could not be created."
                );
            }
        }

        /*
         * Keep the session name synchronized with
         * the updated database name.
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
                        "Tutor profile session-save error:",
                        sessionError
                    );
                }

                return redirectWithMessage(
                    res,
                    "/tutor/profile",
                    "success",
                    "Tutor profile updated successfully."
                );
            }
        );
    } catch (error) {
        console.error(
            "Tutor profile save error:",
            error
        );

        return redirectWithMessage(
            res,
            "/tutor/profile",
            "error",
            "Unable to save tutor profile."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Show Tutor Availability
|--------------------------------------------------------------------------
*/

exports.showAvailability = async (
    req,
    res
) => {
    try {
        const tutorId = Number(
            getLoggedInTutorId(req)
        );

        if (
            !Number.isInteger(tutorId) ||
            tutorId <= 0
        ) {
            return res.redirect("/login");
        }

        const availability =
            await TutorAvailability.findByTutorId(
                tutorId
            );

        return res.render(
            "tutorAvailability",
            {
                user:
                    req.session.user,
                availability,
                success:
                    req.query.success === "1",
                error:
                    req.query.error || ""
            }
        );
    } catch (error) {
        console.error(
            "Availability load error:",
            error
        );

        return res.status(500).send(
            "Unable to load availability."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Create Tutor Availability
|--------------------------------------------------------------------------
*/

exports.createAvailability = async (
    req,
    res
) => {
    try {
        const tutorId = Number(
            getLoggedInTutorId(req)
        );

        if (
            !Number.isInteger(tutorId) ||
            tutorId <= 0
        ) {
            return res.redirect("/login");
        }

        const availableDate = String(
            req.body.availableDate || ""
        ).trim();

        const startTime = String(
            req.body.startTime || ""
        ).trim();

        const endTime = String(
            req.body.endTime || ""
        ).trim();

        if (
            !availableDate ||
            !startTime ||
            !endTime
        ) {
            return redirectWithMessage(
                res,
                "/tutor/availability",
                "error",
                "All availability fields are required."
            );
        }

        if (startTime >= endTime) {
            return redirectWithMessage(
                res,
                "/tutor/availability",
                "error",
                "End time must be later than start time."
            );
        }

        await TutorAvailability.createAvailability({
            tutorId,
            availableDate,
            startTime,
            endTime
        });

        return res.redirect(
            "/tutor/availability?success=1"
        );
    } catch (error) {
        console.error(
            "Availability creation error:",
            error
        );

        return redirectWithMessage(
            res,
            "/tutor/availability",
            "error",
            "Unable to create availability."
        );
    }
};

/*
|--------------------------------------------------------------------------
| Delete Tutor Availability
|--------------------------------------------------------------------------
*/

exports.deleteAvailability = async (
    req,
    res
) => {
    try {
        const tutorId = Number(
            getLoggedInTutorId(req)
        );

        const availabilityId = Number(
            req.params.id
        );

        if (
            !Number.isInteger(tutorId) ||
            tutorId <= 0
        ) {
            return res.redirect("/login");
        }

        if (
            !Number.isInteger(
                availabilityId
            ) ||
            availabilityId <= 0
        ) {
            return redirectWithMessage(
                res,
                "/tutor/availability",
                "error",
                "Invalid availability record."
            );
        }

        await TutorAvailability.deleteAvailability(
            availabilityId,
            tutorId
        );

        return res.redirect(
            "/tutor/availability"
        );
    } catch (error) {
        console.error(
            "Availability deletion error:",
            error
        );

        return redirectWithMessage(
            res,
            "/tutor/availability",
            "error",
            "Unable to delete availability."
        );
    }
};