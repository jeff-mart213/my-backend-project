const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Get all users (admin dashboard)
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json({ users });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Approve or reject withdrawal (admin action)
router.post("/withdraw/:userId/:transactionId", async (req, res) => {
  const { action } = req.body; // "approve" or "reject"
  const { userId, transactionId } = req.params;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const txn = user.transactions.id(transactionId);
    if (!txn) return res.status(404).json({ error: "Transaction not found" });

    if (action === "approve") {
      txn.status = "approved";
      if (txn.type === "withdraw") user.balance -= txn.amount;
    } else if (action === "reject") {
      txn.status = "rejected";
    } else {
      return res.status(400).json({ error: "Invalid action" });
    }

    await user.save();
    res.json({ message: `Transaction ${action}d` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;