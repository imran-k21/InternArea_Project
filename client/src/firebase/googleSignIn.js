import { Capacitor } from "@capacitor/core";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { auth, provider } from "./firebase";

/**
 * Uses native Google Sign-In inside Capacitor and Firebase popup/redirect on the web.
 * Native credentials are exchanged with the Firebase JS SDK so the existing
 * onAuthStateChanged listener, Redux state, and API token handling keep working.
 */
export async function signInWithGoogle() {
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle();
    const idToken = result.credential?.idToken;
    const accessToken = result.credential?.accessToken;

    if (!idToken) {
      throw new Error("Google Sign-In did not return an ID token. Check the Android Firebase configuration.");
    }

    const credential = GoogleAuthProvider.credential(idToken, accessToken ?? undefined);
    return signInWithCredential(auth, credential);
  }

  try {
    return await signInWithPopup(auth, provider);
  } catch (error) {
    if (error.code === "auth/popup-blocked") {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw error;
  }
}
