const { sql, connectDatabase } = require("../config/database");

const Review = {

    // Create a new review
    async createReview({
        bookingId,
        tutorId,
        studentId,
        rating,
        review
    }) {

        const pool = await connectDatabase();

        await pool.request()
            .input("bookingId", sql.Int, bookingId)
            .input("tutorId", sql.Int, tutorId)
            .input("studentId", sql.Int, studentId)
            .input("rating", sql.Int, rating)
            .input("review", sql.NVarChar(1000), review || null)
            .query(`
                INSERT INTO TutorReviews
                (
                    BookingID,
                    TutorID,
                    StudentID,
                    Rating,
                    Review,
                    CreatedAt
                )
                VALUES
                (
                    @bookingId,
                    @tutorId,
                    @studentId,
                    @rating,
                    @review,
                    GETDATE()
                )
            `);
    },

    // Find review by booking
    async findByBookingId(bookingId) {

        const pool = await connectDatabase();

        const result = await pool.request()
            .input("bookingId", sql.Int, bookingId)
            .query(`
                SELECT *
                FROM TutorReviews
                WHERE BookingID=@bookingId
            `);

        return result.recordset[0];
    },

    // Get all reviews for a tutor
    async getTutorReviews(tutorId) {

        const pool = await connectDatabase();

        const result = await pool.request()
            .input("tutorId", sql.Int, tutorId)
            .query(`
                SELECT
                    r.*,
                    u.FullName AS StudentName
                FROM TutorReviews r
                INNER JOIN Users u
                    ON r.StudentID=u.UserID
                WHERE TutorID=@tutorId
                ORDER BY CreatedAt DESC
            `);

        return result.recordset;
    },

    // Calculate tutor average rating
    async getAverageRating(tutorId) {

        const pool = await connectDatabase();

        const result = await pool.request()
            .input("tutorId", sql.Int, tutorId)
            .query(`
                SELECT
                    AVG(CAST(Rating AS FLOAT)) AS AverageRating,
                    COUNT(*) AS TotalReviews
                FROM TutorReviews
                WHERE TutorID=@tutorId
            `);

        return result.recordset[0];
    }

};

module.exports = Review;