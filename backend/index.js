require("dotenv").config();

const crypto = require("crypto");
const cors = require("cors");
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const pinataSDK = require("@pinata/sdk");

const app = express();
app.use(cors());

// Initialize Pinata using JWT
const pinata = new pinataSDK({
  pinataJWTKey: process.env.PINATA_JWT,
});

// Configure Multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage: storage });

// POST /upload route
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const filePath = req.file.path;

    // 1) Generate hash FIRST
    const fileBuffer = fs.readFileSync(filePath);

    const hash = crypto
      .createHash("sha256")
      .update(fileBuffer)
      .digest("hex");

    // 2) Upload to IPFS
    const stream = fs.createReadStream(filePath);

    const result = await pinata.pinFileToIPFS(stream, {
      pinataMetadata: {
        name: req.file.filename,
      },
    });

    // 3) Delete temp file
    fs.unlinkSync(filePath);

    console.log("CID:", result.IpfsHash);
    console.log("HASH:", hash);

    // 4) RETURN BOTH
    res.json({
      success: true,
      cid: result.IpfsHash,
      hash: hash
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Upload failed" });
  }
});


app.post("/api/verify-hash", upload.single("file"), async (req, res) => {
  try {
    const filePath = req.file.path;

    const fileBuffer = fs.readFileSync(filePath);

    const hash = crypto
      .createHash("sha256")
      .update(fileBuffer)
      .digest("hex");

    fs.unlinkSync(filePath);

    res.json({ hash: hash });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Hash generation failed" });
  }
});


app.get('/', (req, res) => {
    res.send("Backend Server is Running Successfully!");
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
