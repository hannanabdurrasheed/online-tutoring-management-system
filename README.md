# Online Tutoring Management System (OTMS)

## Description

This project is an Online Tutoring Management System developed for the COSC3506 Software Engineering course. It connects students with tutors for scheduling and managing tutoring sessions.

## Technologies Used

- Node.js
- Express.js
- EJS
- Microsoft SQL Server
- Bootstrap
- JavaScript

## Setup Instructions

1. Clone this repository and run `npm install` to install dependencies.
2. Copy `.env.example` to `.env` and fill in your local database settings (DB_SERVER, DB_NAME, SESSION_SECRET).
3. Create the `OTMS` database in SQL Server Management Studio using the schema described in D4 (Detailed Design).
4. Start the app with `npm run dev` (auto-restart) or `npm start`.
5. Visit `http://localhost:3000` in your browser.

## Running the Automated Tests

Run `npm test` to execute the Jest/Supertest test suite. These tests use a mocked database layer, so no live SQL Server connection is required to run them.

## Login Validation Update

Added server-side validation for the login form: email format checking and a 255-character maximum length on both email and password. This fixes three defects (DEF-01, DEF-02, DEF-03) found through Equivalence Partitioning and Boundary Value Analysis testing — see D6 (Testing) for full details.
