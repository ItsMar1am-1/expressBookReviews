const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const crypto = require('crypto');

const customer_routes = require('./router/auth_users.js').authenticated;
const genl_routes = require('./router/general.js').general;

const app = express();
const PORT = process.env.PORT || 8800;

app.locals.jwtSecret = process.env.JWT_SECRET ||
    crypto.randomBytes(32).toString('hex');

app.use(express.json());

app.use("/customer", session({
    secret: process.env.SESSION_SECRET ||
        crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" }
}));

app.use("/customer/auth/*", function auth(req, res, next) {
    const authorization = req.session.authorization;

    if (!authorization) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        const decoded = jwt.verify(
            authorization.accessToken,
            app.locals.jwtSecret
        );

        req.username = decoded.username;
        next();
    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
});

app.use("/customer", customer_routes);
app.use("/", genl_routes);

app.listen(PORT, () =>
    console.log(`Server is running on port ${PORT}`)
);
