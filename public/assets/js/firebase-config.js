import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getStorage, connectStorageEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";
import { getFunctions, connectFunctionsEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyABa3jC8G2t42Eg5BOmG9KHL0rnpwfIgK0",
  authDomain: "global-qaleph.firebaseapp.com",
  projectId: "global-qaleph",
  storageBucket: "global-qaleph.firebasestorage.app",
  messagingSenderId: "960490715165",
  appId: "1:960490715165:web:25ecd4cfcda30c26472ef4",
  measurementId: "G-2Q1G6G3EXP",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
const functions = getFunctions(app, "us-central1");

// Em localhost, por padrao conecta direto em PRODUCAO (global-qaleph).
// Para usar emuladores locais: ?emu=1 na URL ou localStorage.setItem('CGT_EMU','1').
const USE_EMU =
  new URLSearchParams(window.location.search).get("emu") === "1" ||
  localStorage.getItem("CGT_EMU") === "1";
if (USE_EMU && ["localhost", "127.0.0.1"].includes(window.location.hostname)) {
  connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "localhost", 8080);
  connectStorageEmulator(storage, "localhost", 9199);
  connectFunctionsEmulator(functions, "localhost", 5001);
  console.info("[CGT] Conectado aos emuladores locais (Firestore/Auth/Storage/Functions).");
} else if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
  console.warn("[CGT] Rodando localhost contra PRODUCAO (global-qaleph). Escritas atingem dados reais. Use ?emu=1 para emuladores.");
}

export { db, auth, storage, functions, app };