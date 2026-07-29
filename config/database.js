require("dotenv").config();

const sql = require("mssql/msnodesqlv8");

const requiredVariables = [
    "DB_SERVER",
    "DB_NAME"
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        throw new Error(
            `${variable} is missing from the .env file.`
        );
    }
}

const databaseConfig = {
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,

    driver:
        "ODBC Driver 18 for SQL Server",

    options: {
        trustedConnection: true,
        trustServerCertificate: true
    },

    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },

    connectionTimeout: 30000,
    requestTimeout: 30000
};

let connectionPool = null;

async function connectDatabase() {
    try {
        if (
            connectionPool &&
            connectionPool.connected
        ) {
            return connectionPool;
        }

        connectionPool =
            await new sql.ConnectionPool(
                databaseConfig
            ).connect();

        console.log(
            "Connected to SQL Server successfully."
        );

        return connectionPool;
    } catch (error) {
        connectionPool = null;

        console.error(
            "SQL Server connection failed:"
        );

        console.error(error);

        throw error;
    }
}

async function closeDatabase() {
    if (connectionPool) {
        await connectionPool.close();
        connectionPool = null;
    }
}

module.exports = {
    sql,
    connectDatabase,
    closeDatabase
};