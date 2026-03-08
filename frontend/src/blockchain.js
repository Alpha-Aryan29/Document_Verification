import { ethers } from "ethers";
import contractABI from "./CertificateStorage.json";

const CONTRACT_ADDRESS = "0x569981Ee961358a9808dA991A6DD1778A2d36A76";

export async function issueOnBlockchain(hash, cid, studentName) {
  if (!window.ethereum) {
    alert("Please install MetaMask");
    return;
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();

    const contract = new ethers.Contract(
      CONTRACT_ADDRESS,
      contractABI,
      signer
    );

    const tx = await contract.addCertificate(
      hash,
      cid,
      studentName,
      Math.floor(Date.now() / 1000)
    );

    console.log("Transaction sent...");
    await tx.wait();

    alert("Certificate successfully recorded on Blockchain!");
  } catch (error) {
    console.error("Blockchain error:", error);
  }
}
