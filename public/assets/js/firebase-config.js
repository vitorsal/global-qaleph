import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getStorage, connectStorageEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";
import { getFunctions, connectFunctionsEmulator } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyDcBm_p6g9zCcRg2swUsmvxQHO86viSoKI",
  authDomain: "financeprpg.firebaseapp.com",
  projectId: "financeprpg",
  storageBucket: "financeprpg.firebasestorage.app",
  messagingSenderId: "623305144262",
  appId: "1:623305144262:web:6116045b1030d44cfbe4c7",
  measurementId: "G-R5VPSN52BX",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
const functions = getFunctions(app, "us-central1");

// Em localhost, por padrao conecta direto em PRODUCAO (financeprpg).
// Para usar emuladores locais: ?emu=1 na URL ou localStorage.setItem('DAF_EMU','1').
const USE_EMU =
  new URLSearchParams(window.location.search).get("emu") === "1" ||
  localStorage.getItem("DAF_EMU") === "1";
if (USE_EMU && ["localhost", "127.0.0.1"].includes(window.location.hostname)) {
  connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "localhost", 8080);
  connectStorageEmulator(storage, "localhost", 9199);
  connectFunctionsEmulator(functions, "localhost", 5001);
  console.info("[DAF] Conectado aos emuladores locais (Firestore/Auth/Storage/Functions).");
} else if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
  console.warn("[DAF] Rodando localhost contra PRODUCAO (financeprpg). Escritas atingem dados reais. Use ?emu=1 para emuladores.");
}

export { db, auth, storage, functions, app };