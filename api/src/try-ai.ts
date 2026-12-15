import { suggestWord } from "./ai.js";

process.loadEnvFile();

console.log(await suggestWord("Tisch"));
console.log(await suggestWord("gehen"));