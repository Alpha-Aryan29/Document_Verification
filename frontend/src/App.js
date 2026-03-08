import React, { useState } from "react";
import axios from "axios";
import { ethers } from "ethers";
import { issueOnBlockchain } from "./blockchain";
import CONTRACT_ABI from "./CertificateStorage.json";

const CONTRACT_ADDRESS = "0x569981Ee961358a9808dA991A6DD1778A2d36A76";

function App() {
  const [file, setFile] = useState(null);
  const [studentName, setStudentName] = useState("");
  const [status, setStatus] = useState("");
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifyStatus, setVerifyStatus] = useState("");

  /* ---------------- ISSUE ---------------- */

  const handleSubmit = async () => {
    try {
      if (!file || !studentName) {
        alert("Select file and enter student name");
        return;
      }

      setStatus("Uploading & hashing file...");

      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post(
        "http://localhost:3000/upload",
        formData
      );

      const { cid, hash } = res.data;

      setStatus("Recording on blockchain...");
      await issueOnBlockchain(hash, cid, studentName);

      setStatus("Certificate stored successfully!");
    } catch (err) {
      console.error(err);
      setStatus("Error occurred");
    }
  };

  /* ---------------- VERIFY ---------------- */

  const handleVerify = async () => {
    try {
      if (!verifyFile) {
        alert("Select a file to verify");
        return;
      }

      setVerifyStatus("Generating hash...");

      const formData = new FormData();
      formData.append("file", verifyFile);

      const res = await axios.post(
        "http://localhost:3000/api/verify-hash",
        formData
      );

      const hash = res.data.hash;

      setVerifyStatus("Checking blockchain...");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        provider
      );

      const result = await contract.verifyCertificate(hash);

      if (result[0]) {
        setVerifyStatus(
          `VALID CERTIFICATE\nStudent: ${result[1]}`
        );
      } else {
        setVerifyStatus("Certificate NOT found");
      }
    } catch (err) {
      console.error(err);
      setVerifyStatus("Verification failed");
    }
  };

  return (
    <div style={{ padding: "40px" }}>
      <h2>Certificate Verification System</h2>

      <h3>Issue Certificate</h3>
      <input type="file" onChange={(e) => setFile(e.target.files[0])} />
      <br /><br />
      <input
        type="text"
        placeholder="Student Name"
        value={studentName}
        onChange={(e) => setStudentName(e.target.value)}
      />
      <br /><br />
      <button onClick={handleSubmit}>Upload & Store</button>
      <p>{status}</p>

      <hr />

      <h3>Verify Certificate</h3>
      <input type="file" onChange={(e) => setVerifyFile(e.target.files[0])} />
      <br /><br />
      <button onClick={handleVerify}>Verify File</button>
      <p>{verifyStatus}</p>
    </div>
  );
}

export default App;
