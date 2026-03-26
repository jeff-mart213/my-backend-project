const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const User = require("../models/User");

const JWT_SECRET = "your_super_secret_key"; // same as server.js

// Set up multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // files will be saved in backend/uploads/
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Create uploads folder if it doesn't exist
const fs = require("fs");
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");

// ------------------------
// Deposit with proof
// ------------------------
router.post("/", upload.single("proof"), async (req, res) => {
  const token = req.headers["authorization"];
  const { amount } = req.body;
  const proofFile = req.file;

  if (!token) return res.status(401).json({ error: "No token provided" });
  if (!amount) return res.status(400).json({ error: "Amount is required" });
  if (!proofFile) return res.status(400).json({ error: "Proof file is required" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.transactions.push({
      type: "deposit",
      amount,
      proof: proofFile.filename,
      status: "pending"
    });

    await user.save();

    res.json({ message: "Deposit submitted", transaction: user.transactions.slice(-1)[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;