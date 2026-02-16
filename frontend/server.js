const express = require("express");
const path = require("path");

const app = express();

app.use(express.static(path.join(__dirname, "public")));
app.use("/image", express.static(path.join(__dirname, "image")));

app.listen(5173, () => {
    console.log("Frontend running http://localhost:5173");
});
