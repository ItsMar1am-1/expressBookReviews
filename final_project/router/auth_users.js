const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { promisify } = require('util');
const books = require('./booksdb.js');

const regd_users = express.Router();
const users = [];
const scrypt = promisify(crypto.scrypt);

const isValid = username =>
    users.some(user => user.username === username);

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scrypt(password, salt, 64);
    return `${salt}:${hash.toString('hex')}`;
}

async function authenticatedUser(username, password) {
    const user = users.find(u => u.username === username);

    if (!user) return false;

    const [salt, hash] = user.passwordHash.split(':');
    const calculated = await scrypt(password, salt, 64);

    return crypto.timingSafeEqual(
        Buffer.from(hash, 'hex'),
        calculated
    );
}

// Task 7: Login
regd_users.post('/login', async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== 'string' ||
        typeof password !== 'string' ||
        !username || !password) {
        return res.status(400).json({
            message: "Username and password are required"
        });
    }

    try {
        if (!await authenticatedUser(username, password)) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const accessToken = jwt.sign(
            { username },
            req.app.locals.jwtSecret,
            { expiresIn: '1h' }
        );

        req.session.regenerate(error => {
            if (error) {
                return res.status(500).json({
                    message: "Session creation failed"
                });
            }

            req.session.authorization = {
                accessToken,
                username
            };

            return res.status(200).json({
                message: "User successfully logged in"
            });
        });
    } catch (error) {
        return res.status(500).json({
            message: "Login failed"
        });
    }
});

// Task 8: Add or modify a review
regd_users.put('/auth/review/:isbn', (req, res) => {
    const isbn = req.params.isbn;
    const review = req.query.review;
    const username = req.username;

    if (!Object.hasOwn(books, isbn)) {
        return res.status(404).json({
            message: "Book not found"
        });
    }

    if (typeof review !== 'string' || !review.trim()) {
        return res.status(400).json({
            message: "Review is required"
        });
    }

    Object.defineProperty(books[isbn].reviews, username, {
        value: review,
        writable: true,
        enumerable: true,
        configurable: true
    });

    return res.status(200).json({
        message: "Review added or modified successfully",
        reviews: books[isbn].reviews
    });
});

// Task 9: Delete own review
regd_users.delete('/auth/review/:isbn', (req, res) => {
    const isbn = req.params.isbn;
    const username = req.username;

    if (!Object.hasOwn(books, isbn)) {
        return res.status(404).json({
            message: "Book not found"
        });
    }

    if (!Object.hasOwn(books[isbn].reviews, username)) {
        return res.status(404).json({
            message: "No review found for this user"
        });
    }

    delete books[isbn].reviews[username];

    return res.status(200).json({
        message: "Review deleted successfully",
        reviews: books[isbn].reviews
    });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
module.exports.hashPassword = hashPassword;
