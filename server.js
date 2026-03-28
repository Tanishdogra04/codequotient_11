const express = require("express");
const session = require("express-session");
const fs = require("fs");
const multer = require("multer");
const path = require("path");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

app.use(session({
    secret: "secret",
    resave: false,
    saveUninitialized: true
}));

// FILE UPLOAD
const storage = multer.diskStorage({
    destination: "uploads/",
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 250000 }, // 250kb
    fileFilter: (req, file, cb) => {
        const types = ["image/jpeg", "image/jpg", "image/png"];
        if (types.includes(file.mimetype)) cb(null, true);
        else cb("Only jpg/jpeg/png allowed");
    }
});

// LOAD DATA
function getData() {
    return JSON.parse(fs.readFileSync("data.json"));
}

function saveData(data) {
    fs.writeFileSync("data.json", JSON.stringify(data, null, 2));
}

// HOME
app.get("/", (req, res) => {
    const data = getData();
    res.render("index", {
        products: data.products,
        user: req.session.user
    });
});

// LOGIN PAGE
app.get("/login", (req, res) => {
    res.render("login");
});

// LOGIN
app.post("/login", (req, res) => {
    const { username, password } = req.body;
    const data = getData();

    const user = data.users.find(u => u.username === username && u.password === password);

    if (!user) return res.send("Invalid login");

    req.session.user = user;
    res.redirect("/");
});

// ADMIN PAGE
app.get("/admin", (req, res) => {
    if (!req.session.user) return res.redirect("/login");

    if (req.session.user.role !== "admin") {
        return res.send("Not authorized");
    }

    const data = getData();
    res.render("admin", { products: data.products });
});

// ADD PRODUCT
app.post("/add-product", upload.single("image"), (req, res) => {
    const data = getData();

    const newProduct = {
        id: Date.now(),
        name: req.body.name,
        desc: req.body.desc,
        price: req.body.price,
        qty: req.body.qty,
        image: req.file.filename
    };

    data.products.push(newProduct);
    saveData(data);

    res.redirect("/admin");
});

// DELETE
app.get("/delete/:id", (req, res) => {
    const data = getData();
    data.products = data.products.filter(p => p.id != req.params.id);
    saveData(data);
    res.redirect("/admin");
});

// UPDATE
app.post("/update/:id", (req, res) => {
    const data = getData();

    const product = data.products.find(p => p.id == req.params.id);

    product.name = req.body.name;
    product.desc = req.body.desc;
    product.price = req.body.price;
    product.qty = req.body.qty;

    saveData(data);
    res.redirect("/admin");
});

app.listen(5000, () => console.log("Server running"));