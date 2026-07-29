const {
    sql,
    connectDatabase
} = require("../config/database");

async function createUser(user) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "FullName",
            sql.NVarChar(150),
            user.fullName
        )
        .input(
            "Email",
            sql.NVarChar(255),
            user.email
        )
        .input(
            "PasswordHash",
            sql.NVarChar(255),
            user.passwordHash
        )
        .input(
            "Role",
            sql.NVarChar(20),
            user.role
        )
        .input(
            "PhoneNumber",
            sql.NVarChar(30),
            user.phoneNumber || null
        )
        .query(`
            INSERT INTO dbo.Users
            (
                FullName,
                Email,
                PasswordHash,
                Role,
                PhoneNumber
            )
            OUTPUT
                INSERTED.UserID,
                INSERTED.FullName,
                INSERTED.Email,
                INSERTED.Role,
                INSERTED.PhoneNumber,
                INSERTED.CreatedAt
            VALUES
            (
                @FullName,
                @Email,
                @PasswordHash,
                @Role,
                @PhoneNumber
            )
        `);

    return result.recordset[0];
}

async function findByEmail(email) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "Email",
            sql.NVarChar(255),
            email
        )
        .query(`
            SELECT TOP 1
                UserID,
                FullName,
                Email,
                PasswordHash,
                Role,
                PhoneNumber,
                CreatedAt
            FROM dbo.Users
            WHERE LOWER(LTRIM(RTRIM(Email))) =
                  LOWER(LTRIM(RTRIM(@Email)))
        `);

    return result.recordset[0] || null;
}

async function findById(userId) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "UserID",
            sql.Int,
            userId
        )
        .query(`
            SELECT TOP 1
                UserID,
                FullName,
                Email,
                PasswordHash,
                Role,
                PhoneNumber,
                CreatedAt
            FROM dbo.Users
            WHERE UserID = @UserID
        `);

    return result.recordset[0] || null;
}

async function updatePassword(
    userId,
    passwordHash
) {
    const pool = await connectDatabase();

    const result = await pool
        .request()
        .input(
            "UserID",
            sql.Int,
            userId
        )
        .input(
            "PasswordHash",
            sql.NVarChar(255),
            passwordHash
        )
        .query(`
            UPDATE dbo.Users
            SET PasswordHash = @PasswordHash
            WHERE UserID = @UserID
        `);

    return result.rowsAffected[0] > 0;
}

module.exports = {
    createUser,
    findByEmail,
    findById,
    updatePassword
};