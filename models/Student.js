const {
    sql,
    connectDatabase
} = require("../config/database");

const Student = {
    async findById(studentId) {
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
                    Role,
                    CreatedAt
                FROM dbo.Users
                WHERE
                    UserID = @StudentID
                    AND LOWER(
                        LTRIM(RTRIM(Role))
                    ) = 'student'
            `);

        return result.recordset[0] || null;
    },

    async updateProfile(
        studentId,
        fullName,
        phoneNumber
    ) {
        const pool = await connectDatabase();

        const result = await pool
            .request()
            .input(
                "StudentID",
                sql.Int,
                studentId
            )
            .input(
                "FullName",
                sql.NVarChar(150),
                fullName
            )
            .input(
                "PhoneNumber",
                sql.NVarChar(50),
                phoneNumber || null
            )
            .query(`
                UPDATE dbo.Users
                SET
                    FullName = @FullName,
                    PhoneNumber = @PhoneNumber
                WHERE
                    UserID = @StudentID
                    AND LOWER(
                        LTRIM(RTRIM(Role))
                    ) = 'student'
            `);

        return result.rowsAffected[0] > 0;
    }
};

module.exports = Student;