const User = require("./models/User"); // ✅ import the User model
// server.js
const express = require("express");
const nodemailer = require("nodemailer");
const bodyParser = require("body-parser");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(bodyParser.json());
app.use(cors());

const PORT = 5000;
const JWT_SECRET = "your_super_secret_key"; // change to a strong secret

// ------------------------
// Connect MongoDB
// ------------------------
const MONGO_URI = "mongodb+srv://jeffmart111111_db_user:ANdWSBC7rIyphqwB@cluster0.vjfm3pr.mongodb.net/cryptoDB";

mongoose.connect(MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("MongoDB connection error:", err));

// ------------------------


// ------------------------
// Email transporter
// ------------------------
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "jeffmart111111@gmail.com", // your Gmail
    pass: "qrmbuhpfjurccatz"          // your 16-char App Password (no spaces)
  }
});

// ------------------------
// In-memory store for verification codes
// ------------------------
let verificationCodes = {}; // { email: code }

// ------------------------
// REGISTER ROUTE
// ------------------------
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ error: "All fields are required" });

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ error: "Email already registered" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const code = Math.floor(100000 + Math.random() * 900000);

    verificationCodes[email] = {
      code,
      name,
      email,
      password: hashedPassword
    };

    await transporter.sendMail({
      from: '"BitExchange" <jeffmart111111@gmail.com>',
      to: email,
      subject: "Your Verification Code",
      text: `Your verification code is: ${code}`
    });

    res.json({ message: "Verification code sent!" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// ------------------------
// VERIFY CODE ROUTE
// ------------------------
app.post("/verify-code", async (req, res) => {
  const { email, code } = req.body;

  const record = verificationCodes[email];

  if (!record || Number(code) !== record.code) {
    return res.status(400).json({ success: false, error: "Invalid code" });
  }

  try {
    // create user NOW after verification
    await User.create({
      name: record.name,
      email: record.email,
      password: record.password,
      verified: true
    });

    delete verificationCodes[email];

    res.json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// ------------------------
// LOGIN ROUTE
// ------------------------
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email and password required" });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });
    if (!user.verified) return res.status(400).json({ error: "Email not verified" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid password" });

    // Create JWT token
    const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "2h" });

    res.json({ success: true, token, user: { name: user.name, email: user.email, balance: user.balance } });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// ------------------------
// DEPOSIT WITH PROOF
// ------------------------
app.post("/deposit", async (req, res) => {
  const token = req.headers["authorization"];
  const { amount, proof } = req.body;

  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);

    user.transactions.push({
      type: "deposit",
      amount,
      proof, // 👈 store file name
      status: "pending"
    });

    await user.save();

    res.json({ message: "Deposit submitted" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// ------------------------
// WITHDRAW
// ------------------------
app.post("/withdraw", async (req, res) => {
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
    res.status(500).json({ error: "Server error" });
  }
});

// ------------------------
// GET USER DATA (protected route)
// ------------------------
app.get("/me", async (req, res) => {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ error: "No token provided" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    res.json({
      user: {
        name: user.name,
        email: user.email,
        balance: user.balance,
        verified: user.verified,
        transactions: user.transactions
      }
    });

  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
});

const withdrawRoutes = require("./routes/withdraw");
const adminRoutes = require("./routes/admin");

app.use("/withdraw", withdrawRoutes);
app.use("/admin", adminRoutes);


// ✅ ADD CHAT ROUTE HERE
app.post("/chat/send", (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  let reply = "I'm here to help! Please explain more.";

  const msg = message.toLowerCase();

  if (msg.includes("hello") || msg.includes("hi")) {
    reply = "Hello 👋 How can I assist you today?";
  } 
  else if (msg.includes("deposit")) {
    reply = "To deposit, go to your dashboard and click deposit.";
  } 
  else if (msg.includes("withdraw")) {
    reply = "To withdraw, click withdraw in your dashboard.";
  } 
  else if (msg.includes("account")) {
    reply = "You can manage your account from your dashboard.";
  }

  res.json({ reply });
});


const depositRoutes = require("./routes/deposit");
app.use("/deposit", depositRoutes);

// Make uploads folder publicly accessible
app.use("/uploads", express.static("uploads"));



// ------------------------
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));