const Admin = require("../models/Admin");

function getCurrentUser(req) {
    if (
        req.session &&
        req.session.user
    ) {
        return req.session.user;
    }

    return null;
}

function createRedirectUrl(
    baseUrl,
    type,
    message,
    search = "",
    status = ""
) {
    const parameters =
        new URLSearchParams();

    if (type && message) {
        parameters.set(type, message);
    }

    if (search) {
        parameters.set("search", search);
    }

    if (status) {
        parameters.set("status", status);
    }

    const queryString =
        parameters.toString();

    return queryString
        ? `${baseUrl}?${queryString}`
        : baseUrl;
}

exports.showDashboard = async (
    req,
    res
) => {
    try {
        const stats =
            await Admin.getDashboardStats();

        return res.render(
            "adminDashboard",
            {
                stats,
                currentUser:
                    getCurrentUser(req)
            }
        );
    } catch (error) {
        console.error(
            "Admin dashboard error:",
            error
        );

        return res.status(500).send(
            "Unable to load the admin dashboard."
        );
    }
};

exports.showStudents = async (
    req,
    res
) => {
    try {
        const search = String(
            req.query.search || ""
        ).trim();

        const students =
            await Admin.getAllStudents(
                search
            );

        return res.render(
            "adminStudents",
            {
                students,
                search,
                success:
                    req.query.success ||
                    null,
                error:
                    req.query.error ||
                    null,
                currentUser:
                    getCurrentUser(req)
            }
        );
    } catch (error) {
        console.error(
            "Load students error:",
            error
        );

        return res.status(500).send(
            "Unable to load students."
        );
    }
};

exports.deleteStudent = async (
    req,
    res
) => {
    try {
        const studentId = Number(
            req.params.studentId
        );

        if (
            !Number.isInteger(studentId) ||
            studentId <= 0
        ) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/students",
                    "error",
                    "Invalid student ID."
                )
            );
        }

        const student =
            await Admin.findStudentById(
                studentId
            );

        if (!student) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/students",
                    "error",
                    "Student not found."
                )
            );
        }

        const hasBookings =
            await Admin.studentHasBookings(
                studentId
            );

        if (hasBookings) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/students",
                    "error",
                    "This student cannot be deleted because the account has booking records."
                )
            );
        }

        const deleted =
            await Admin.deleteStudent(
                studentId
            );

        if (!deleted) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/students",
                    "error",
                    "Student could not be deleted."
                )
            );
        }

        return res.redirect(
            createRedirectUrl(
                "/admin/students",
                "success",
                "Student deleted successfully."
            )
        );
    } catch (error) {
        console.error(
            "Delete student error:",
            error
        );

        return res.redirect(
            createRedirectUrl(
                "/admin/students",
                "error",
                "An error occurred while deleting the student."
            )
        );
    }
};

exports.showTutors = async (
    req,
    res
) => {
    try {
        const search = String(
            req.query.search || ""
        ).trim();

        const tutors =
            await Admin.getAllTutors(
                search
            );

        return res.render(
            "adminTutors",
            {
                tutors,
                search,
                success:
                    req.query.success ||
                    null,
                error:
                    req.query.error ||
                    null,
                currentUser:
                    getCurrentUser(req)
            }
        );
    } catch (error) {
        console.error(
            "Load tutors error:",
            error
        );

        return res.status(500).send(
            "Unable to load tutors."
        );
    }
};

exports.deleteTutor = async (
    req,
    res
) => {
    try {
        const tutorId = Number(
            req.params.tutorId
        );

        if (
            !Number.isInteger(tutorId) ||
            tutorId <= 0
        ) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/tutors",
                    "error",
                    "Invalid tutor ID."
                )
            );
        }

        const tutor =
            await Admin.findTutorById(
                tutorId
            );

        if (!tutor) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/tutors",
                    "error",
                    "Tutor not found."
                )
            );
        }

        const hasBookings =
            await Admin.tutorHasBookings(
                tutorId
            );

        if (hasBookings) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/tutors",
                    "error",
                    "This tutor cannot be deleted because the account has booking records."
                )
            );
        }

        const hasReviews =
            await Admin.tutorHasReviews(
                tutorId
            );

        if (hasReviews) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/tutors",
                    "error",
                    "This tutor cannot be deleted because the account has review records."
                )
            );
        }

        const deleted =
            await Admin.deleteTutor(
                tutorId
            );

        if (!deleted) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/tutors",
                    "error",
                    "Tutor could not be deleted."
                )
            );
        }

        return res.redirect(
            createRedirectUrl(
                "/admin/tutors",
                "success",
                `${tutor.FullName} was deleted successfully.`
            )
        );
    } catch (error) {
        console.error(
            "Delete tutor error:",
            error
        );

        let message =
            "An error occurred while deleting the tutor.";

        const originalErrorNumber =
            error &&
            error.originalError &&
            error.originalError.info
                ? error.originalError.info.number
                : null;

        if (
            error.number === 547 ||
            originalErrorNumber === 547
        ) {
            message =
                "This tutor cannot be deleted because other system records still reference the account.";
        }

        return res.redirect(
            createRedirectUrl(
                "/admin/tutors",
                "error",
                message
            )
        );
    }
};

exports.showBookings = async (
    req,
    res
) => {
    try {
        const search = String(
            req.query.search || ""
        ).trim();

        const requestedStatus = String(
            req.query.status || ""
        ).trim();

        const allowedStatuses = [
            "",
            "Pending",
            "Approved",
            "Rejected",
            "Completed",
            "Cancelled"
        ];

        const status =
            allowedStatuses.includes(
                requestedStatus
            )
                ? requestedStatus
                : "";

        const [
            bookings,
            bookingStats
        ] = await Promise.all([
            Admin.getAllBookings(
                search,
                status
            ),
            Admin.getBookingStats()
        ]);

        return res.render(
            "adminBookings",
            {
                bookings,
                bookingStats,
                search,
                status,
                success:
                    req.query.success ||
                    null,
                error:
                    req.query.error ||
                    null,
                currentUser:
                    getCurrentUser(req)
            }
        );
    } catch (error) {
        console.error(
            "Load bookings error:",
            error
        );

        return res.status(500).send(
            "Unable to load bookings."
        );
    }
};

exports.cancelBooking = async (
    req,
    res
) => {
    const search = String(
        req.body.search || ""
    ).trim();

    const requestedStatus = String(
        req.body.status || ""
    ).trim();

    const allowedStatuses = [
        "",
        "Pending",
        "Approved",
        "Rejected",
        "Completed",
        "Cancelled"
    ];

    const status =
        allowedStatuses.includes(
            requestedStatus
        )
            ? requestedStatus
            : "";

    try {
        const bookingId = Number(
            req.params.bookingId
        );

        if (
            !Number.isInteger(bookingId) ||
            bookingId <= 0
        ) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/bookings",
                    "error",
                    "Invalid booking ID.",
                    search,
                    status
                )
            );
        }

        const booking =
            await Admin.findBookingById(
                bookingId
            );

        if (!booking) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/bookings",
                    "error",
                    "Booking not found.",
                    search,
                    status
                )
            );
        }

        const currentStatus = String(
            booking.Status || ""
        )
            .trim()
            .toLowerCase();

        if (
            currentStatus !== "pending" &&
            currentStatus !== "approved"
        ) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/bookings",
                    "error",
                    "Only pending or accepted bookings can be cancelled.",
                    search,
                    status
                )
            );
        }

        const cancelled =
            await Admin.cancelBooking(
                bookingId
            );

        if (!cancelled) {
            return res.redirect(
                createRedirectUrl(
                    "/admin/bookings",
                    "error",
                    "The booking could not be cancelled. It may have already been updated.",
                    search,
                    status
                )
            );
        }

        return res.redirect(
            createRedirectUrl(
                "/admin/bookings",
                "success",
                `Booking #${bookingId} was cancelled successfully.`,
                search,
                status
            )
        );
    } catch (error) {
        console.error(
            "Cancel booking error:",
            error
        );

        return res.redirect(
            createRedirectUrl(
                "/admin/bookings",
                "error",
                "An error occurred while cancelling the booking.",
                search,
                status
            )
        );
    }
};

exports.showReviews = async (
    req,
    res
) => {
    try {
        const reviews =
            await Admin.getAllReviews();

        return res.render(
            "adminReviews",
            {
                reviews,
                currentUser:
                    getCurrentUser(req)
            }
        );
    } catch (error) {
        console.error(
            "Load reviews error:",
            error
        );

        return res.status(500).send(
            "Unable to load reviews."
        );
    }
};