const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({
  type: { type: String },
  amount: Number,
  status: { type: String, default: "pending" },
  proof: String,
  date: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  balance: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  transactions: [transactionSchema]
}, { timestamps: true });

// ✅ Avoid OverwriteModelError
module.exports = mongoose.models.User || mongoose.model("User", userSchema);