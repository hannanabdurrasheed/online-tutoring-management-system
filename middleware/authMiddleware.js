exports.requireTutor = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    if (req.session.user.role !== "Tutor") {
        return res.status(403).send(
            "Access denied."
        );
    }

    next();
};

exports.requireStudent = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    if (req.session.user.role !== "Student") {
        return res.status(403).send(
            "Access denied."
        );
    }

    next();
};
exports.requireAdmin = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    const role =
        req.session.user.role ||
        req.session.user.Role;

    if (
        String(role).toLowerCase() !== "admin"
    ) {
        return res.status(403).send(
            "Access denied. Admin account required."
        );
    }

    next();
};