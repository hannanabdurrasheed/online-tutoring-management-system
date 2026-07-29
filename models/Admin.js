const {
    sql,
    connectDatabase
} = require("../config/database");

const Admin = {
    async getDashboardStats() {
        const pool = await connectDatabase();

        const result = await pool.request().query(`
            SELECT
                (
                    SELECT COUNT(*)
                    FROM dbo.Users
                    WHERE LOWER(LTRIM(RTRIM(Role))) = 'student'
                ) AS TotalStudents,

                (
                    SELECT COUNT(*)
                    FROM dbo.Users
                    WHERE LOWER(LTRIM(RTRIM(Role))) = 'tutor'
                ) AS TotalTutors,

                (
                    SELECT COUNT(*)
                    FROM dbo.Bookings
                ) AS TotalBookings,

                (
                    SELECT COUNT(*)
                    FROM dbo.TutorReviews
                ) AS TotalReviews
        `);

        return result.recordset[0];
    },

    async getAllStudents(search = "") {
        const pool = await connectDatabase();

        const cleanedSearch =
            String(search || "").trim();

        const result = await pool
            .request()
            .input(
                "Search",
                sql.NVarChar(255),
                `%${cleanedSearch}%`
            )
            .query(`
                SELECT
                    UserID,
                    FullName,
                    Email,
                    PhoneNumber,
                    CreatedAt
                FROM dbo.Users
                WHERE
                    LOWER(LTRIM(RTRIM(Role))) = 'student'
                    AND
                    (
                        @Search = '%%'
                        OR FullName LIKE @Search
                        OR Email LIKE @Search
                        OR PhoneNumber LIKE @Search
                    )
                ORDER BY CreatedAt DESC
            `);

        return result.recordset;
    },

    async findStudentById(studentId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "StudentID",
                sql.Int,
                studentId
            )
            .query(`
                SELECT TOP 1
                    UserID,
                    FullName,
                    Email,
                    PhoneNumber,
                    CreatedAt
                FROM dbo.Users
                WHERE
                    UserID = @StudentID
                    AND LOWER(LTRIM(RTRIM(Role))) = 'student'
            `);

        return result.recordset[0] || null;
    },

    async studentHasBookings(studentId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "StudentID",
                sql.Int,
                studentId
            )
            .query(`
                SELECT COUNT(*) AS BookingCount
                FROM dbo.Bookings
                WHERE StudentID = @StudentID
            `);

        return result.recordset[0].BookingCount > 0;
    },

    async deleteStudent(studentId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "StudentID",
                sql.Int,
                studentId
            )
            .query(`
                DELETE FROM dbo.Users
                WHERE
                    UserID = @StudentID
                    AND LOWER(LTRIM(RTRIM(Role))) = 'student'
            `);

        return result.rowsAffected[0] > 0;
    },

    async getAllTutors(search = "") {
        const pool = await connectDatabase();

        const cleanedSearch =
            String(search || "").trim();

        const result = await pool
            .request()
            .input(
                "Search",
                sql.NVarChar(255),
                `%${cleanedSearch}%`
            )
            .query(`
                SELECT
                    U.UserID,
                    U.FullName,
                    U.Email,
                    U.PhoneNumber,
                    U.CreatedAt,

                    TP.Subject,
                    TP.Qualification,
                    TP.Biography,
                    TP.HourlyRate,

                    COALESCE(
                        AVG(
                            CAST(
                                TR.Rating AS DECIMAL(10, 2)
                            )
                        ),
                        0
                    ) AS AverageRating,

                    COUNT(TR.ReviewID) AS TotalReviews

                FROM dbo.Users U

                LEFT JOIN dbo.TutorProfiles TP
                    ON U.UserID = TP.UserID

                LEFT JOIN dbo.TutorReviews TR
                    ON U.UserID = TR.TutorID

                WHERE
                    LOWER(LTRIM(RTRIM(U.Role))) = 'tutor'
                    AND
                    (
                        @Search = '%%'
                        OR U.FullName LIKE @Search
                        OR U.Email LIKE @Search
                        OR TP.Subject LIKE @Search
                        OR TP.Qualification LIKE @Search
                    )

                GROUP BY
                    U.UserID,
                    U.FullName,
                    U.Email,
                    U.PhoneNumber,
                    U.CreatedAt,
                    TP.Subject,
                    TP.Qualification,
                    TP.Biography,
                    TP.HourlyRate

                ORDER BY U.CreatedAt DESC
            `);

        return result.recordset;
    },
async findTutorById(tutorId) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "TutorID",
            sql.Int,
            tutorId
        )
        .query(`
            SELECT TOP 1
                U.UserID,
                U.FullName,
                U.Email,
                U.PhoneNumber,
                U.CreatedAt,
                TP.Subject,
                TP.Qualification,
                TP.Biography,
                TP.HourlyRate
            FROM dbo.Users U

            LEFT JOIN dbo.TutorProfiles TP
                ON U.UserID = TP.UserID

            WHERE
                U.UserID = @TutorID
                AND LOWER(LTRIM(RTRIM(U.Role))) = 'tutor'
        `);

    return result.recordset[0] || null;
},

async tutorHasBookings(tutorId) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "TutorID",
            sql.Int,
            tutorId
        )
        .query(`
            SELECT COUNT(*) AS BookingCount
            FROM dbo.Bookings
            WHERE TutorID = @TutorID
        `);

    return Number(
        result.recordset[0].BookingCount
    ) > 0;
},

async tutorHasReviews(tutorId) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "TutorID",
            sql.Int,
            tutorId
        )
        .query(`
            SELECT COUNT(*) AS ReviewCount
            FROM dbo.TutorReviews
            WHERE TutorID = @TutorID
        `);

    return Number(
        result.recordset[0].ReviewCount
    ) > 0;
},

async deleteTutor(tutorId) {
    const pool = await connectDatabase();

    const transaction =
        new sql.Transaction(pool);

    try {
        await transaction.begin();

        /*
            Remove the tutor profile first because
            it references the Users table.
        */
        await new sql.Request(transaction)
            .input(
                "TutorID",
                sql.Int,
                tutorId
            )
            .query(`
                DELETE FROM dbo.TutorProfiles
                WHERE UserID = @TutorID
            `);

        /*
            Delete the user only when the account
            still has the Tutor role.
        */
        const result =
            await new sql.Request(transaction)
                .input(
                    "TutorID",
                    sql.Int,
                    tutorId
                )
                .query(`
                    DELETE FROM dbo.Users
                    WHERE
                        UserID = @TutorID
                        AND LOWER(
                            LTRIM(RTRIM(Role))
                        ) = 'tutor'
                `);

        await transaction.commit();

        return result.rowsAffected[0] > 0;
    } catch (error) {
        try {
            await transaction.rollback();
        } catch (rollbackError) {
            console.error(
                "Tutor deletion rollback error:",
                rollbackError
            );
        }

        throw error;
    }
},
    async getAllBookings(
    search = "",
    status = ""
) {
    const pool =
        await connectDatabase();

    const cleanedSearch = String(
        search || ""
    ).trim();

    const cleanedStatus = String(
        status || ""
    ).trim();

    const result = await pool
        .request()
        .input(
            "Search",
            sql.NVarChar(255),
            `%${cleanedSearch}%`
        )
        .input(
            "Status",
            sql.NVarChar(50),
            cleanedStatus
        )
        .query(`
            SELECT
                B.BookingID,

                B.StudentID,
                Student.FullName
                    AS StudentName,
                Student.Email
                    AS StudentEmail,

                B.TutorID,
                Tutor.FullName
                    AS TutorName,
                Tutor.Email
                    AS TutorEmail,

                B.SessionDate,
                B.StartTime,
                B.EndTime,
                B.Subject,
                B.Status,
                B.StudentMessage,
                B.TutorResponse,
                B.CreatedAt,
                B.UpdatedAt

            FROM dbo.Bookings B

            INNER JOIN dbo.Users Student
                ON B.StudentID =
                    Student.UserID

            INNER JOIN dbo.Users Tutor
                ON B.TutorID =
                    Tutor.UserID

            WHERE
                (
                    @Search = '%%'
                    OR Student.FullName
                        LIKE @Search
                    OR Student.Email
                        LIKE @Search
                    OR Tutor.FullName
                        LIKE @Search
                    OR Tutor.Email
                        LIKE @Search
                    OR B.Subject
                        LIKE @Search
                    OR CAST(
                        B.BookingID
                        AS NVARCHAR(50)
                    ) LIKE @Search
                )

                AND
                (
                    @Status = ''
                    OR B.Status = @Status
                )

            ORDER BY
                B.CreatedAt DESC
        `);

    return result.recordset;
},

async getBookingStats() {
    const pool =
        await connectDatabase();

    const result =
        await pool.request().query(`
            SELECT
                COUNT(*) AS TotalBookings,

                SUM(
                    CASE
                        WHEN LOWER(
                            LTRIM(
                                RTRIM(Status)
                            )
                        ) = 'pending'
                        THEN 1
                        ELSE 0
                    END
                ) AS PendingBookings,

                SUM(
                    CASE
                        WHEN LOWER(
                            LTRIM(
                                RTRIM(Status)
                            )
                        ) = 'approved'
                        THEN 1
                        ELSE 0
                    END
                ) AS ApprovedBookings,

                SUM(
                    CASE
                        WHEN LOWER(
                            LTRIM(
                                RTRIM(Status)
                            )
                        ) = 'rejected'
                        THEN 1
                        ELSE 0
                    END
                ) AS RejectedBookings,

                SUM(
                    CASE
                        WHEN LOWER(
                            LTRIM(
                                RTRIM(Status)
                            )
                        ) = 'completed'
                        THEN 1
                        ELSE 0
                    END
                ) AS CompletedBookings,

                SUM(
                    CASE
                        WHEN LOWER(
                            LTRIM(
                                RTRIM(Status)
                            )
                        ) = 'cancelled'
                        THEN 1
                        ELSE 0
                    END
                ) AS CancelledBookings

            FROM dbo.Bookings
        `);

    const stats =
        result.recordset[0];

    return {
        TotalBookings:
            Number(
                stats.TotalBookings || 0
            ),

        PendingBookings:
            Number(
                stats.PendingBookings || 0
            ),

        ApprovedBookings:
            Number(
                stats.ApprovedBookings || 0
            ),

        RejectedBookings:
            Number(
                stats.RejectedBookings || 0
            ),

        CompletedBookings:
            Number(
                stats.CompletedBookings || 0
            ),

        CancelledBookings:
            Number(
                stats.CancelledBookings || 0
            )
    };
},

async findBookingById(bookingId) {
    const pool =
        await connectDatabase();

    const result = await pool
        .request()
        .input(
            "BookingID",
            sql.Int,
            bookingId
        )
        .query(`
            SELECT TOP 1
                B.BookingID,
                B.StudentID,
                B.TutorID,
                B.Subject,
                B.SessionDate,
                B.StartTime,
                B.EndTime,
                B.Status,
                B.StudentMessage,
                B.TutorResponse,
                B.CreatedAt,
                B.UpdatedAt,

                Student.FullName
                    AS StudentName,
                Student.Email
                    AS StudentEmail,

                Tutor.FullName
                    AS TutorName,
                Tutor.Email
                    AS TutorEmail

            FROM dbo.Bookings B

            INNER JOIN dbo.Users Student
                ON B.StudentID =
                    Student.UserID

            INNER JOIN dbo.Users Tutor
                ON B.TutorID =
                    Tutor.UserID

            WHERE
                B.BookingID =
                    @BookingID
        `);

    return (
        result.recordset[0] ||
        null
    );
},

async cancelBooking(bookingId) {
    const pool =
        await connectDatabase();

    const result = await pool
        .request()
        .input(
            "BookingID",
            sql.Int,
            bookingId
        )
        .query(`
            UPDATE dbo.Bookings

            SET
                Status = 'Cancelled',
                UpdatedAt = GETDATE()

            WHERE
                BookingID = @BookingID

                AND LOWER(
                    LTRIM(
                        RTRIM(Status)
                    )
                ) IN (
                    'pending',
                    'approved'
                )
        `);

    return (
        result.rowsAffected[0] > 0
    );
},

    async getAllReviews() {
        const pool = await connectDatabase();

        const result = await pool.request().query(`
            SELECT
                TR.ReviewID,
                TR.BookingID,
                TR.Rating,
                TR.Review,
                TR.CreatedAt,

                Student.FullName AS StudentName,
                Student.Email AS StudentEmail,

                Tutor.FullName AS TutorName,
                Tutor.Email AS TutorEmail,

                B.Subject,
                B.SessionDate

            FROM dbo.TutorReviews TR

            INNER JOIN dbo.Users Student
                ON TR.StudentID = Student.UserID

            INNER JOIN dbo.Users Tutor
                ON TR.TutorID = Tutor.UserID

            INNER JOIN dbo.Bookings B
                ON TR.BookingID = B.BookingID

            ORDER BY TR.CreatedAt DESC
        `);

        return result.recordset;
    }
};

module.exports = Admin;