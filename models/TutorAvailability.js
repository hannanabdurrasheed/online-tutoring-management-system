const { sql, connectDatabase } = require("../config/database");

const TutorAvailability = {
    async findByTutorId(tutorId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("tutorId", sql.Int, tutorId)
            .query(`
                SELECT
                    AvailabilityID,
                    TutorID,
                    AvailableDate,
                    StartTime,
                    EndTime,
                    IsAvailable,
                    CreatedAt
                FROM TutorAvailability
                WHERE TutorID = @tutorId
                ORDER BY AvailableDate, StartTime
            `);

        return result.recordset;
    },

    async findAvailableByTutorId(tutorId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("tutorId", sql.Int, tutorId)
            .query(`
                SELECT
                    AvailabilityID,
                    TutorID,
                    AvailableDate,
                    StartTime,
                    EndTime,
                    IsAvailable,
                    CreatedAt
                FROM TutorAvailability
                WHERE TutorID = @tutorId
                  AND IsAvailable = 1
                  AND AvailableDate >= CAST(GETDATE() AS DATE)
                ORDER BY AvailableDate, StartTime
            `);

        return result.recordset;
    },

    async findAvailableById(availabilityId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input("availabilityId", sql.Int, availabilityId)
            .query(`
                SELECT
                    AvailabilityID,
                    TutorID,
                    AvailableDate,
                    StartTime,
                    EndTime,
                    IsAvailable,
                    CreatedAt
                FROM TutorAvailability
                WHERE AvailabilityID = @availabilityId
                  AND IsAvailable = 1
            `);

        return result.recordset[0];
    },

    async createAvailability({
        tutorId,
        availableDate,
        startTime,
        endTime
    }) {
        const pool = await connectDatabase();

        await pool
            .request()
            .input("tutorId", sql.Int, tutorId)
            .input("availableDate", sql.Date, availableDate)
            .input("startTime", sql.Time, startTime)
            .input("endTime", sql.Time, endTime)
            .query(`
                INSERT INTO TutorAvailability
                (
                    TutorID,
                    AvailableDate,
                    StartTime,
                    EndTime,
                    IsAvailable,
                    CreatedAt
                )
                VALUES
                (
                    @tutorId,
                    @availableDate,
                    @startTime,
                    @endTime,
                    1,
                    GETDATE()
                )
            `);
    },

    async markAsBooked(availabilityId) {
        const pool = await connectDatabase();

        await pool
            .request()
            .input("availabilityId", sql.Int, availabilityId)
            .query(`
                UPDATE TutorAvailability
                SET IsAvailable = 0
                WHERE AvailabilityID = @availabilityId
                  AND IsAvailable = 1
            `);
    },

    async deleteAvailability(availabilityId, tutorId) {
        const pool = await connectDatabase();

        await pool
            .request()
            .input("availabilityId", sql.Int, availabilityId)
            .input("tutorId", sql.Int, tutorId)
            .query(`
                DELETE FROM TutorAvailability
                WHERE AvailabilityID = @availabilityId
                  AND TutorID = @tutorId
                  AND IsAvailable = 1
            `);
    }
};

module.exports = TutorAvailability;