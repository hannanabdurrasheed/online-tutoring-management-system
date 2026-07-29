const {
    sql,
    connectDatabase
} = require("../config/database");

const TutorProfile = {
    /*
    |--------------------------------------------------------------------------
    | Find Tutor Profile by User ID
    |--------------------------------------------------------------------------
    */

    async findByUserId(userId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "userId",
                sql.Int,
                userId
            )
            .query(`
                SELECT TOP 1
                    tp.TutorProfileID,
                    tp.UserID,
                    u.FullName,
                    u.Email,
                    u.PhoneNumber,
                    u.Role,
                    u.CreatedAt,
                    tp.Subject,
                    tp.Qualification,
                    tp.Biography,
                    tp.HourlyRate,
                    tp.AverageRating,
                    tp.UpdatedAt
                FROM TutorProfiles tp
                INNER JOIN Users u
                    ON tp.UserID = u.UserID
                WHERE tp.UserID = @userId
                  AND LOWER(
                        LTRIM(RTRIM(u.Role))
                      ) = 'tutor'
            `);

        return result.recordset[0] || null;
    },

    /*
    |--------------------------------------------------------------------------
    | Find Tutor Account
    |--------------------------------------------------------------------------
    */

    async findTutorAccountById(userId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "userId",
                sql.Int,
                userId
            )
            .query(`
                SELECT TOP 1
                    UserID,
                    FullName,
                    Email,
                    PhoneNumber,
                    Role,
                    CreatedAt
                FROM Users
                WHERE UserID = @userId
                  AND LOWER(
                        LTRIM(RTRIM(Role))
                      ) = 'tutor'
            `);

        return result.recordset[0] || null;
    },

    /*
    |--------------------------------------------------------------------------
    | Update Tutor Account
    |--------------------------------------------------------------------------
    */

    async updateTutorAccount({
        userId,
        fullName,
        phoneNumber
    }) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "userId",
                sql.Int,
                userId
            )
            .input(
                "fullName",
                sql.NVarChar(150),
                fullName
            )
            .input(
                "phoneNumber",
                sql.NVarChar(30),
                phoneNumber || null
            )
            .query(`
                UPDATE Users
                SET
                    FullName = @fullName,
                    PhoneNumber = @phoneNumber
                WHERE UserID = @userId
                  AND LOWER(
                        LTRIM(RTRIM(Role))
                      ) = 'tutor'
            `);

        return result.rowsAffected[0] > 0;
    },

    /*
    |--------------------------------------------------------------------------
    | Create Tutor Profile
    |--------------------------------------------------------------------------
    */

    async createProfile({
        userId,
        subject,
        qualification,
        biography,
        hourlyRate
    }) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "userId",
                sql.Int,
                userId
            )
            .input(
                "subject",
                sql.NVarChar(200),
                subject
            )
            .input(
                "qualification",
                sql.NVarChar(400),
                qualification || null
            )
            .input(
                "biography",
                sql.NVarChar(2000),
                biography || null
            )
            .input(
                "hourlyRate",
                sql.Decimal(10, 2),
                hourlyRate
            )
            .query(`
                INSERT INTO TutorProfiles
                (
                    UserID,
                    Subject,
                    Qualification,
                    Biography,
                    HourlyRate,
                    AverageRating,
                    UpdatedAt
                )
                OUTPUT
                    INSERTED.TutorProfileID,
                    INSERTED.UserID,
                    INSERTED.Subject,
                    INSERTED.Qualification,
                    INSERTED.Biography,
                    INSERTED.HourlyRate,
                    INSERTED.AverageRating,
                    INSERTED.UpdatedAt
                VALUES
                (
                    @userId,
                    @subject,
                    @qualification,
                    @biography,
                    @hourlyRate,
                    0,
                    GETDATE()
                )
            `);

        return result.recordset[0] || null;
    },

    /*
    |--------------------------------------------------------------------------
    | Update Tutor Profile
    |--------------------------------------------------------------------------
    */

    async updateProfile({
        userId,
        subject,
        qualification,
        biography,
        hourlyRate
    }) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "userId",
                sql.Int,
                userId
            )
            .input(
                "subject",
                sql.NVarChar(200),
                subject
            )
            .input(
                "qualification",
                sql.NVarChar(400),
                qualification || null
            )
            .input(
                "biography",
                sql.NVarChar(2000),
                biography || null
            )
            .input(
                "hourlyRate",
                sql.Decimal(10, 2),
                hourlyRate
            )
            .query(`
                UPDATE TutorProfiles
                SET
                    Subject = @subject,
                    Qualification = @qualification,
                    Biography = @biography,
                    HourlyRate = @hourlyRate,
                    UpdatedAt = GETDATE()
                WHERE UserID = @userId
            `);

        return result.rowsAffected[0] > 0;
    },

    /*
    |--------------------------------------------------------------------------
    | Find All Tutors
    |--------------------------------------------------------------------------
    */

    async findAll() {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .query(`
                SELECT
                    tp.TutorProfileID,
                    tp.UserID,
                    u.FullName,
                    u.Email,
                    u.PhoneNumber,
                    tp.Subject,
                    tp.Qualification,
                    tp.Biography,
                    tp.HourlyRate,
                    tp.AverageRating,
                    tp.UpdatedAt
                FROM TutorProfiles tp
                INNER JOIN Users u
                    ON tp.UserID = u.UserID
                WHERE LOWER(
                        LTRIM(RTRIM(u.Role))
                      ) = 'tutor'
                ORDER BY u.FullName ASC
            `);

        return result.recordset;
    },

    /*
    |--------------------------------------------------------------------------
    | Find Tutor by Tutor Profile ID
    |--------------------------------------------------------------------------
    */

    async findByProfileId(tutorProfileId) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "tutorProfileId",
                sql.Int,
                tutorProfileId
            )
            .query(`
                SELECT TOP 1
                    tp.TutorProfileID,
                    tp.UserID,
                    u.FullName,
                    u.Email,
                    u.PhoneNumber,
                    tp.Subject,
                    tp.Qualification,
                    tp.Biography,
                    tp.HourlyRate,
                    tp.AverageRating,
                    tp.UpdatedAt
                FROM TutorProfiles tp
                INNER JOIN Users u
                    ON tp.UserID = u.UserID
                WHERE tp.TutorProfileID =
                    @tutorProfileId
                  AND LOWER(
                        LTRIM(RTRIM(u.Role))
                      ) = 'tutor'
            `);

        return result.recordset[0] || null;
    }
};

module.exports = TutorProfile;