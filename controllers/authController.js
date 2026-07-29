const bcrypt = require("bcrypt");
const User = require("../models/User");

const allowedRegistrationRoles = [
    "Student",
    "Tutor"
];

function normalizeRole(role) {
    const normalized =
        String(role || "")
            .trim()
            .toLowerCase();

    if (normalized === "student") {
        return "Student";
    }

    if (normalized === "tutor") {
        return "Tutor";
    }

    if (normalized === "admin") {
        return "Admin";
    }

    return null;
}

function redirectByRole(res, role) {
    const normalizedRole =
        normalizeRole(role);

    if (normalizedRole === "Admin") {
        return res.redirect(
            "/admin/dashboard"
        );
    }

    if (normalizedRole === "Tutor") {
        return res.redirect(
            "/tutor/dashboard"
        );
    }

    if (normalizedRole === "Student") {
        return res.redirect(
            "/student/dashboard"
        );
    }

    return res.redirect("/");
}

exports.showRegister = (req, res) => {
    if (req.session.user) {
        return redirectByRole(
            res,
            req.session.user.role
        );
    }

    return res.render("register", {
        error: null,
        formData: {}
    });
};

exports.showLogin = (req, res) => {
    if (req.session.user) {
        return redirectByRole(
            res,
            req.session.user.role
        );
    }

    return res.render("login", {
        error: null,
        email: "",
        registered:
            req.query.registered === "1"
    });
};

exports.register = async (req, res) => {
    try {
        let {
            fullName,
            email,
            password,
            confirmPassword,
            phoneNumber,
            role
        } = req.body;

        fullName =
            String(fullName || "").trim();

        email =
            String(email || "")
                .trim()
                .toLowerCase();

        phoneNumber =
            String(phoneNumber || "").trim();

        const normalizedRole =
            normalizeRole(role);

        const formData = {
            fullName,
            email,
            phoneNumber,
            role: normalizedRole || "Student"
        };

        if (
            !fullName ||
            !email ||
            !password ||
            !confirmPassword ||
            !normalizedRole
        ) {
            return res.status(400).render(
                "register",
                {
                    error:
                        "Please complete all required fields.",
                    formData
                }
            );
        }

        if (
            !allowedRegistrationRoles.includes(
                normalizedRole
            )
        ) {
            return res.status(400).render(
                "register",
                {
                    error:
                        "You can only register as a Student or Tutor.",
                    formData
                }
            );
        }

        if (password.length < 8) {
            return res.status(400).render(
                "register",
                {
                    error:
                        "Password must contain at least 8 characters.",
                    formData
                }
            );
        }

        if (password !== confirmPassword) {
            return res.status(400).render(
                "register",
                {
                    error:
                        "Passwords do not match.",
                    formData
                }
            );
        }

        const existingUser =
            await User.findByEmail(email);

        if (existingUser) {
            return res.status(409).render(
                "register",
                {
                    error:
                        "An account already exists with this email address.",
                    formData
                }
            );
        }

        const passwordHash =
            await bcrypt.hash(password, 12);

        await User.createUser({
            fullName,
            email,
            passwordHash,
            phoneNumber:
                phoneNumber || null,
            role: normalizedRole
        });

        return res.redirect(
            "/login?registered=1"
        );
    } catch (error) {
        console.error(
            "Registration error:",
            error
        );

        const isDuplicateEmail =
            error?.number === 2627 ||
            error?.number === 2601;

        return res.status(
            isDuplicateEmail ? 409 : 500
        ).render("register", {
            error: isDuplicateEmail
                ? "An account already exists with this email address."
                : "Registration failed. Please try again.",
            formData: {
                fullName:
                    req.body.fullName || "",
                email:
                    req.body.email || "",
                phoneNumber:
                    req.body.phoneNumber || "",
                role:
                    req.body.role || "Student"
            }
        });
    }
};

exports.login = async (req, res) => {
    try {
        const email =
            String(req.body.email || "")
                .trim()
                .toLowerCase();

        const password =
            String(req.body.password || "");

        if (!email || !password) {
            return res.status(400).render(
                "login",
                {
                    error:
                        "Please enter your email and password.",
                    email
                }
            );
        }

        /*
            DEF-01 fix: the login controller previously only
            checked that email/password were non-empty, with no
            format validation. A malformed email (e.g. missing
            "@" or domain) would still reach User.findByEmail().
            See D6 Section 6.6, TC-L04/TC-L05/TC-L12.
        */
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).render(
                "login",
                {
                    error:
                        "Please enter a valid email address.",
                    email
                }
            );
        }

        /*
            DEF-02 fix: Users.Email is NVARCHAR(255); nothing
            previously stopped an oversized value from reaching
            the database query. See D6 TC-L13/TC-L14/TC-L15.
        */
        if (email.length > 255) {
            return res.status(400).render(
                "login",
                {
                    error:
                        "Email must not exceed 255 characters.",
                    email: ""
                }
            );
        }

        /*
            DEF-03 fix: no upper bound previously existed on the
            login password length before it was passed into
            bcrypt.compare(). See D6 TC-L17/TC-L18.
        */
        if (password.length > 255) {
            return res.status(400).render(
                "login",
                {
                    error:
                        "Password must not exceed 255 characters.",
                    email
                }
            );
        }

        const user =
            await User.findByEmail(email);

        if (!user) {
            return res.status(401).render(
                "login",
                {
                    error:
                        "Invalid email or password.",
                    email
                }
            );
        }

        const passwordMatch =
            await bcrypt.compare(
                password,
                user.PasswordHash
            );

        if (!passwordMatch) {
            return res.status(401).render(
                "login",
                {
                    error:
                        "Invalid email or password.",
                    email
                }
            );
        }

        const normalizedRole =
            normalizeRole(user.Role);

        if (!normalizedRole) {
            return res.status(403).render(
                "login",
                {
                    error:
                        "This account has an invalid role. Contact the administrator.",
                    email
                }
            );
        }

        /*
            Regenerate the session after login
            to reduce session-fixation risks.
        */
        req.session.regenerate(
            (sessionError) => {
                if (sessionError) {
                    console.error(
                        "Session regeneration error:",
                        sessionError
                    );

                    return res.status(500).render(
                        "login",
                        {
                            error:
                                "Login failed. Please try again.",
                            email
                        }
                    );
                }

                req.session.user = {
                    id: user.UserID,
                    name: user.FullName,
                    email: user.Email,
                    role: normalizedRole
                };

                req.session.save(
                    (saveError) => {
                        if (saveError) {
                            console.error(
                                "Session save error:",
                                saveError
                            );

                            return res
                                .status(500)
                                .render(
                                    "login",
                                    {
                                        error:
                                            "Login failed. Please try again.",
                                        email
                                    }
                                );
                        }

                        return redirectByRole(
                            res,
                            normalizedRole
                        );
                    }
                );
            }
        );
    } catch (error) {
        console.error(
            "Login error:",
            error
        );

        return res.status(500).render(
            "login",
            {
                error:
                    "Login failed. Please try again.",
                email:
                    req.body.email || ""
            }
        );
    }
};

exports.logout = (req, res) => {
    if (!req.session) {
        return res.redirect("/login");
    }

    req.session.destroy((error) => {
        if (error) {
            console.error(
                "Logout error:",
                error
            );

            return res.status(500).send(
                "Logout failed."
            );
        }

        res.clearCookie("otms.sid", {
            httpOnly: true,
            sameSite: "lax",
            secure: false
        });

        return res.redirect("/login");
    });
};
