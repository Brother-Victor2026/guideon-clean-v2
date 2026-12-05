// 05/12/2026 : remplace l'entree "Auto-update" du changelog (ecrite par auto-version.js, qui n'a pas
// acces au message de commit car il tourne dans le hook pre-commit) par le vrai message de commit,
// une fois que ce message est connu (hook prepare-commit-msg). Voir le commentaire detaille dans
// .githooks/prepare-commit-msg pour le contexte complet du bug corrige.
import fs from 'fs';
import { execSync } from 'child_process';

try {
  const msgFile = process.argv[2];
  if (!msgFile) { process.exit(0); }

  let rawMsg = fs.readFileSync(msgFile, 'utf8');
  // Retire les lignes de commentaire (#...) que git peut inclure dans le fichier de message.
  const firstLine = rawMsg
    .split('\n')
    .find(l => l.trim() !== '' && !l.trim().startsWith('#'));

  if (!firstLine) { process.exit(0); }

  const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  const history = JSON.parse(fs.readFileSync('./version-history.json', 'utf8'));

  const latest = history.history && history.history[0];
  if (!latest) { process.exit(0); }
  if (latest.version !== pkg.version) { process.exit(0); } // securite : mauvaise entree, on ne touche a rien
  if (latest.changes !== 'Auto-update') { process.exit(0); } // deja rempli, on ne touche a rien

  latest.changes = firstLine.trim();
  fs.writeFileSync('./version-history.json', JSON.stringify(history, null, 2) + '\n');

  execSync('git add version-history.json');
  console.log(`✅ Changelog v${pkg.version} rempli avec le vrai message de commit`);
} catch (e) {
  console.log('fill-changelog: ignore (' + e.message + ')');
}
