// Point d'entrée pour `node --test tests/` (Node 24 traite un dossier comme un module).
// Il charge tous les fichiers *.test.js : les tests s'exécutent dans ce seul processus.
import { readdirSync } from 'node:fs'

const dir = new URL('./', import.meta.url)
for (const f of readdirSync(dir).filter((n) => n.endsWith('.test.js')).sort()) {
  await import(new URL(f, dir).href)
}
