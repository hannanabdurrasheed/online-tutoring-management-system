const { sql, connectDatabase } = require("../config/database");

const Booking = {
    // Create a new booking
    async createBooking({
        studentId,
        tutorId,
        availabilityId,
        subject,
        sessionDate,
        startTime,
        endTime,
        studentMessage
    }) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("studentId", sql.Int, studentId)
            .input("tutorId", sql.Int, tutorId)
            .input("availabilityId", sql.Int, availabilityId)
            .input("subject", sql.NVarChar(200), subject)
            .input("sessionDate", sql.Date, sessionDate)
            .input("startTime", sql.Time, startTime)
            .input("endTime", sql.Time, endTime)
            .input(
                "studentMessage",
                sql.NVarChar(1000),
                studentMessage || null
            )
            .query(`
                INSERT INTO Bookings
                (
                    StudentID,
                    TutorID,
                    AvailabilityID,
                    Subject,
                    SessionDate,
                    StartTime,
                    EndTime,
                    Status,
                    StudentMessage,
                    TutorResponse,
                    CreatedAt,
                    UpdatedAt
                )
                VALUES
                (
                    @studentId,
                    @tutorId,
                    @availabilityId,
                    @subject,
                    @sessionDate,
                    @startTime,
                    @endTime,
                    'Pending',
                    @studentMessage,
                    NULL,
                    GETDATE(),
                    GETDATE()
                );

                SELECT SCOPE_IDENTITY() AS BookingID;
            `);

        return result.recordset[0];
    },

    // Find all bookings belonging to a student
    async findStudentBookings(studentId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("studentId", sql.Int, studentId)
            .query(`
                SELECT
                    b.BookingID,
                    b.StudentID,
                    b.TutorID,
                    b.AvailabilityID,
                    u.FullName AS TutorName,
                    u.Email AS TutorEmail,
                    b.Subject,
                    b.SessionDate,
                    b.StartTime,
                    b.EndTime,
                    b.Status,
                    b.StudentMessage,
                    b.TutorResponse,
                    b.CreatedAt,
                    b.UpdatedAt,

                    CASE
                        WHEN tr.ReviewID IS NOT NULL THEN 1
                        ELSE 0
                    END AS HasReview,

                    tr.Rating,
                    tr.Review AS ReviewText

                FROM Bookings b

                INNER JOIN Users u
                    ON b.TutorID = u.UserID

                LEFT JOIN TutorReviews tr
                    ON b.BookingID = tr.BookingID

                WHERE b.StudentID = @studentId

                ORDER BY
                    b.SessionDate DESC,
                    b.StartTime DESC
            `);

        return result.recordset;
    },

    // Find all bookings belonging to a tutor
    async findTutorBookings(tutorId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("tutorId", sql.Int, tutorId)
            .query(`
                SELECT
                    b.BookingID,
                    b.StudentID,
                    b.TutorID,
                    b.AvailabilityID,
                    u.FullName AS StudentName,
                    u.Email AS StudentEmail,
                    b.Subject,
                    b.SessionDate,
                    b.StartTime,
                    b.EndTime,
                    b.Status,
                    b.StudentMessage,
                    b.TutorResponse,
                    b.CreatedAt,
                    b.UpdatedAt

                FROM Bookings b

                INNER JOIN Users u
                    ON b.StudentID = u.UserID

                WHERE b.TutorID = @tutorId

                ORDER BY
                    CASE
                        WHEN b.Status = 'Pending' THEN 1
                        WHEN b.Status = 'Approved' THEN 2
                        WHEN b.Status = 'Completed' THEN 3
                        ELSE 4
                    END,
                    b.SessionDate ASC,
                    b.StartTime ASC
            `);

        return result.recordset;
    },

    // Find one booking by ID
    async findById(bookingId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("bookingId", sql.Int, bookingId)
            .query(`
                SELECT
                    BookingID,
                    StudentID,
                    TutorID,
                    AvailabilityID,
                    Subject,
                    SessionDate,
                    StartTime,
                    EndTime,
                    Status,
                    StudentMessage,
                    TutorResponse,
                    CreatedAt,
                    UpdatedAt
                FROM Bookings
                WHERE BookingID = @bookingId
            `);

        return result.recordset[0] || null;
    },

    // Approve or reject a pending booking
    async updateBookingStatus(
        bookingId,
        tutorId,
        status,
        tutorResponse
    ) {
        const allowedStatuses = [
            "Approved",
            "Rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            throw new Error("Invalid booking status.");
        }

        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("bookingId", sql.Int, bookingId)
            .input("tutorId", sql.Int, tutorId)
            .input("status", sql.NVarChar(50), status)
            .input(
                "tutorResponse",
                sql.NVarChar(1000),
                tutorResponse || null
            )
            .query(`
                UPDATE Bookings
                SET
                    Status = @status,
                    TutorResponse = @tutorResponse,
                    UpdatedAt = GETDATE()
                WHERE BookingID = @bookingId
                  AND TutorID = @tutorId
                  AND Status = 'Pending'
            `);

        return result.rowsAffected[0];
    },

    // Mark an approved booking as completed
    async markAsCompleted(bookingId, tutorId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("bookingId", sql.Int, bookingId)
            .input("tutorId", sql.Int, tutorId)
            .query(`
                UPDATE Bookings
                SET
                    Status = 'Completed',
                    UpdatedAt = GETDATE()
                WHERE BookingID = @bookingId
                  AND TutorID = @tutorId
                  AND Status = 'Approved'
            `);

        return result.rowsAffected[0];
    },

    // Cancel a booking
    async cancelBooking(bookingId, userId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("bookingId", sql.Int, bookingId)
            .input("userId", sql.Int, userId)
            .query(`
                UPDATE Bookings
                SET
                    Status = 'Cancelled',
                    UpdatedAt = GETDATE()
                WHERE BookingID = @bookingId
                  AND (
                        StudentID = @userId
                        OR TutorID = @userId
                  )
                  AND Status IN ('Pending', 'Approved')
            `);

        return result.rowsAffected[0];
    },

    // Get tutor dashboard statistics
    async getTutorDashboardStats(tutorId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("tutorId", sql.Int, tutorId)
            .query(`
                SELECT
                    COUNT(*) AS TotalBookings,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN Status = 'Pending' THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS PendingRequests,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN Status = 'Approved' THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS ApprovedSessions,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN Status = 'Completed' THEN 1
                                ELSE 0
                            END
                        ),
                        0
                    ) AS CompletedSessions

                FROM Bookings
                WHERE TutorID = @tutorId
            `);

        return result.recordset[0];
    }
};

module.exports = Booking;