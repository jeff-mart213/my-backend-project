const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = "your_super_secret_key"; // same as in server.js

router.post("/", async (req, res) => {
  const token = req.headers["authorization"];
  const { amount } = req.body;

  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (amount > user.balance)
      return res.status(400).json({ error: "Insufficient balance" });

    user.transactions.push({
      type: "withdraw",
      amount,
      status: "pending"
    });

    await user.save();
    res.json({ message: "Withdrawal submitted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;