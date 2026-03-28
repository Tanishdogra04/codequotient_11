const express = require("express");
const session = require("express-session");
const fs = require("fs");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

app.use(session({
  secret: "secret",
  resave: false,
  saveUninitialized: true
}));

// EMAIL
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "your_email@gmail.com",
    pass: "your_app_password"
  }
});

function getData() {
  return JSON.parse(fs.readFileSync("data.json"));
}

function saveData(data) {
  fs.writeFileSync("data.json", JSON.stringify(data, null, 2));
}

// HOME (Products)
app.get("/", (req, res) => {
  const data = getData();
  res.render("index", {
    products: data.products.slice(0, 5),
    user: req.session.user
  });
});

// LOGIN PAGE
app.get("/login", (req, res) => res.render("login"));

// REGISTER PAGE
app.get("/register", (req, res) => res.render("register"));

// REGISTER + EMAIL VERIFY
app.post("/register", (req, res) => {
  const { email, password } = req.body;
  let data = getData();

  const token = crypto.randomBytes(32).toString("hex");

  data.users.push({ email, password, verified: false, token });
  saveData(data);

  const link = `http://localhost:5000/verify/${token}`;

  transporter.sendMail({
    to: email,
    subject: "Verify Email",
    html: `<a href="${link}">Verify Account</a>`
  });

  res.send("Check email to verify");
});

// VERIFY
app.get("/verify/:token", (req, res) => {
  let data = getData();

  const user = data.users.find(u => u.token === req.params.token);
  if (!user) return res.send("Invalid link");

  user.verified = true;
  user.token = null;
  saveData(data);

  res.redirect("/");
});

// LOGIN
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  let data = getData();

  const user = data.users.find(u => u.email === email && u.password === password);

  if (!user) return res.send("Invalid");
  if (!user.verified) return res.send("Verify email first");

  req.session.user = user.email;
  res.redirect("/");
});

// LOGOUT
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

// LOAD MORE PRODUCTS
app.get("/products", (req, res) => {
  const start = parseInt(req.query.start);
  const data = getData();
  res.json(data.products.slice(start, start + 5));
});

// PRODUCT DETAILS
app.get("/product/:id", (req, res) => {
  const data = getData();
  const product = data.products.find(p => p.id == req.params.id);
  res.json(product);
});

// CHANGE PASSWORD
app.post("/change-password", (req, res) => {
  const { email, newPassword } = req.body;
  let data = getData();

  const user = data.users.find(u => u.email === email);
  if (!user) return res.send("User not found");

  user.password = newPassword;
  saveData(data);

  transporter.sendMail({
    to: email,
    subject: "Password Changed",
    html: "Password updated successfully"
  });

  res.send("Password changed");
});

// FORGOT PASSWORD
app.get("/forgot", (req, res) => res.render("forgot"));

app.post("/forgot-password", (req, res) => {
  const { email } = req.body;
  let data = getData();

  const user = data.users.find(u => u.email === email);
  if (!user) return res.send("User not found");

  const token = crypto.randomBytes(32).toString("hex");
  user.resetToken = token;
  saveData(data);

  const link = `http://localhost:5000/reset/${token}`;

  transporter.sendMail({
    to: email,
    subject: "Reset Password",
    html: `<a href="${link}">Reset Password</a>`
  });

  res.send("Reset link sent");
});

// RESET PAGE
app.get("/reset/:token", (req, res) => {
  res.render("reset", { token: req.params.token });
});

// RESET PASSWORD
app.post("/reset/:token", (req, res) => {
  const { password } = req.body;
  let data = getData();

  const user = data.users.find(u => u.resetToken === req.params.token);
  if (!user) return res.send("Invalid link");

  user.password = password;
  user.resetToken = null;
  saveData(data);

  res.send("Password reset successful");
});

app.listen(5000, () => console.log("Server running"));