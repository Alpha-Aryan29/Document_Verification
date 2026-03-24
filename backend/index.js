require("dotenv").config();

const crypto = require("crypto");
const cors = require("cors");
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const pinataSDK = require("@pinata/sdk");

const app = express();
app.use(cors());

// Initialize Pinata using JWT (only if a real token is provided)
const PINATA_JWT = process.env.PINATA_JWT;
const isPinataConfigured =
  PINATA_JWT && PINATA_JWT !== "your_pinata_jwt_token_here";

let pinata = null;
if (isPinataConfigured) {
  pinata = new pinataSDK({ pinataJWTKey: PINATA_JWT });
  console.log("✅ Pinata configured");
} else {
  console.warn("⚠️  Pinata JWT not configured — IPFS uploads will be skipped");
}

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

    let cid = "not_configured";

    // 2) Upload to IPFS (only if Pinata is configured)
    if (pinata) {
      const stream = fs.createReadStream(filePath);
      const result = await pinata.pinFileToIPFS(stream, {
        pinataMetadata: {
          name: req.file.filename,
        },
      });
      cid = result.IpfsHash;
      console.log("CID:", cid);
    } else {
      console.log("Skipping IPFS upload (Pinata not configured)");
    }

    // 3) Delete temp file
    fs.unlinkSync(filePath);

    console.log("HASH:", hash);

    // 4) RETURN BOTH
    res.json({
      success: true,
      cid: cid,
      hash: hash,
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

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
