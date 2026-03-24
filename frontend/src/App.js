import React, { useState } from "react";
import axios from "axios";
import { ethers } from "ethers";
import { issueOnBlockchain } from "./blockchain";
import CONTRACT_ABI from "./CertificateStorage.json";
import "./App.css";

const CONTRACT_ADDRESS = "0x569981Ee961358a9808dA991A6DD1778A2d36A76";

function App() {
  const [file, setFile] = useState(null);
  const [studentName, setStudentName] = useState("");
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("empty");
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifyStatus, setVerifyStatus] = useState("");
  const [verifyStatusType, setVerifyStatusType] = useState("empty");

  /* ---------- ISSUE CERTIFICATE ---------- */

  const handleSubmit = async () => {
    try {
      if (!file || !studentName) {
        setStatus("⚠️ Please select a file and enter student name");
        setStatusType("error");
        return;
      }

      setStatus("📤 Uploading & hashing file...");
      setStatusType("loading");

      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post(
        "http://localhost:5000/upload",
        formData
      );

      const { cid, hash } = res.data;

      setStatus("⛓️ Recording on blockchain...");

      if (!window.ethereum) {
        setStatus("⚠️ MetaMask not detected. Hash: " + hash + " | CID: " + cid);
        setStatusType("error");
        return;
      }

      await issueOnBlockchain(hash, cid, studentName);

      setStatus("✅ Certificate issued successfully!");
      setStatusType("success");
      setFile(null);
      setStudentName("");
    } catch (err) {
      console.error(err);
      setStatus("❌ Error occurred: " + (err.message || "Unknown error"));
      setStatusType("error");
    }
  };

  /* ---------- VERIFY CERTIFICATE ---------- */

  const handleVerify = async () => {
    try {
      if (!verifyFile) {
        setVerifyStatus("⚠️ Please select a file to verify");
        setVerifyStatusType("error");
        return;
      }

      setVerifyStatus("🔍 Generating hash...");
      setVerifyStatusType("loading");

      const formData = new FormData();
      formData.append("file", verifyFile);

      const res = await axios.post(
        "http://localhost:5000/api/verify-hash",
        formData
      );

      const hash = res.data.hash;

      setVerifyStatus("🔗 Checking blockchain...");

      if (!window.ethereum) {
        setVerifyStatus("⚠️ MetaMask not detected. Please install MetaMask to verify on blockchain.\n🔑 File Hash: " + hash);
        setVerifyStatusType("error");
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        provider
      );

      const result = await contract.verifyCertificate(hash);

      if (result[0]) {
        setVerifyStatus(
          `✅ VALID CERTIFICATE\n👤 Student: ${result[1]}`
        );
        setVerifyStatusType("success");
      } else {
        setVerifyStatus("❌ Certificate NOT found on blockchain");
        setVerifyStatusType("error");
      }
      setVerifyFile(null);
    } catch (err) {
      console.error(err);
      setVerifyStatus("❌ Verification failed: " + (err.message || "Unknown error"));
      setVerifyStatusType("error");
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>🎓 Certificate Verification System</h1>
        <p>Secure blockchain-based certificate management</p>
      </div>

      <div className="sections-grid">
        {/* ISSUE CERTIFICATE CARD */}
        <div className="card">
          <h2>📝 Issue Certificate</h2>

          <div className="form-group">
            <label htmlFor="issue-file">Select Certificate File</label>
            <div className="file-input-wrapper">
              <input
                id="issue-file"
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
              />
              <label htmlFor="issue-file" className="file-input-label">
                {file ? `✓ ${file.name}` : "📎 Click to select file"}
              </label>
            </div>
            {file && <div className="file-name">Selected: {file.name}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="student-name">Student Name</label>
            <input
              id="student-name"
              type="text"
              placeholder="Enter student name..."
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>

          <button onClick={handleSubmit}>Upload & Store</button>

          {status && (
            <div className={`status status-${statusType}`}>
              {status}
            </div>
          )}
        </div>

        {/* VERIFY CERTIFICATE CARD */}
        <div className="card">
          <h2>🔐 Verify Certificate</h2>

          <div className="form-group">
            <label htmlFor="verify-file">Select File to Verify</label>
            <div className="file-input-wrapper">
              <input
                id="verify-file"
                type="file"
                onChange={(e) => setVerifyFile(e.target.files[0])}
              />
              <label htmlFor="verify-file" className="file-input-label">
                {verifyFile ? `✓ ${verifyFile.name}` : "📎 Click to select file"}
              </label>
            </div>
            {verifyFile && <div className="file-name">Selected: {verifyFile.name}</div>}
          </div>

          <button onClick={handleVerify}>Verify File</button>

          {verifyStatus && (
            <div className={`status status-${verifyStatusType}`}>
              {verifyStatus.split('\n').map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
