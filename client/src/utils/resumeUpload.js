import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase/firebase";

export async function uploadResumePdf(file, uid) {
  if (!file) throw new Error("Choose a PDF resume first.");
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Only PDF resumes are allowed.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Resume must be 5 MB or smaller.");
  }
  if (!uid) throw new Error("Please sign in again before uploading your resume.");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileRef = ref(storage, `resumes/${uid}/${Date.now()}_${safeName}`);
  const snapshot = await uploadBytes(fileRef, file, { contentType: "application/pdf" });
  const url = await getDownloadURL(snapshot.ref);
  return { url, name: file.name, path: snapshot.ref.fullPath };
}
