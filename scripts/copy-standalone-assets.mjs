import { cpSync } from "node:fs";

// Le serveur standalone ne copie pas ces dossiers automatiquement.
// https://nextjs.org/docs/app/api-reference/config/next-config-js/output
cpSync("public", ".next/standalone/public", { recursive: true });
cpSync(".next/static", ".next/standalone/.next/static", { recursive: true });

console.log("Assets publics copiés dans le build standalone.");
