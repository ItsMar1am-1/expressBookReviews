const express = require('express');
const axios = require('axios');
const books = require('./booksdb.js');
const { isValid, users, hashPassword } = require('./auth_users.js');

const public_users = express.Router();

// Task 6: Register a new user
public_users.post('/register', async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== 'string' ||
        typeof password !== 'string' ||
        !username.trim() || !password) {
        return res.status(400).json({
            message: "Username and password are required"
        });
    }

    if (isValid(username)) {
        return res.status(409).json({
            message: "Username already exists"
        });
    }

    try {
        const passwordHash = await hashPassword(password);

        if (isValid(username)) {
            return res.status(409).json({
                message: "Username already exists"
            });
        }

        users.push({ username, passwordHash });

        return res.status(201).json({
            message: "User successfully registered. Now you can login"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Registration failed"
        });
    }
});

// Task 1: Get all books
public_users.get('/', (req, res) => {
    return res.status(200).json(books);
});

// Task 2: Get book by ISBN
public_users.get('/isbn/:isbn', (req, res) => {
    const isbn = req.params.isbn;

    if (!Object.hasOwn(books, isbn)) {
        return res.status(404).json({
            message: "Book not found"
        });
    }

    return res.status(200).json(books[isbn]);
});

// Task 3: Get books by author
public_users.get('/author/:author', (req, res) => {
    const author = req.params.author.toLowerCase();

    const result = Object.fromEntries(
        Object.entries(books).filter(
            ([isbn, book]) =>
                book.author.toLowerCase() === author
        )
    );

    return res.status(200).json(result);
});

// Task 4: Get books by title
public_users.get('/title/:title', (req, res) => {
    const title = req.params.title.toLowerCase();

    const result = Object.fromEntries(
        Object.entries(books).filter(
            ([isbn, book]) =>
                book.title.toLowerCase() === title
        )
    );

    return res.status(200).json(result);
});

// Task 5: Get book reviews
public_users.get('/review/:isbn', (req, res) => {
    const isbn = req.params.isbn;

    if (!Object.hasOwn(books, isbn)) {
        return res.status(404).json({
            message: "Book not found"
        });
    }

    const reviews = books[isbn].reviews;

    if (Object.keys(reviews).length === 0) {
        return res.status(200).json({
            message: "No reviews found for this book."
        });
    }

    return res.status(200).json(reviews);
});

// Asynchronous Axios methods for Tasks 10-13
const BASE_URL =
    `http://localhost:${process.env.PORT || 8800}`;

// Task 10: Get all books using async/await
async function getAllBooks() {
    const response = await axios.get(`${BASE_URL}/`);
    return response.data;
}

// Task 11: Get books by ISBN using promises
function getBookByISBN(isbn) {
    return axios.get(
        `${BASE_URL}/isbn/${encodeURIComponent(isbn)}`
    ).then(response => response.data);
}

// Task 12: Get books by author using promises
function getBooksByAuthor(author) {
    return axios.get(
        `${BASE_URL}/author/${encodeURIComponent(author)}`
    ).then(response => response.data);
}

// Task 13: Get books by title using promises
function getBooksByTitle(title) {
    return axios.get(
        `${BASE_URL}/title/${encodeURIComponent(title)}`
    ).then(response => response.data);
}

module.exports.general = public_users;
module.exports.getAllBooks = getAllBooks;
module.exports.getBookByISBN = getBookByISBN;
module.exports.getBooksByAuthor = getBooksByAuthor;
module.exports.getBooksByTitle = getBooksByTitle;
