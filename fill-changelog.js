// 05/12/2026 : remplace l'entree "Auto-update" du changelog (ecrite par auto-version.js, qui n'a pas
// acces au message de commit car il tourne dans le hook pre-commit) par le vrai message de commit,
// une fois que ce message est connu (hook prepare-commit-msg). Voir le commentaire detaille dans
// .githooks/prepare-commit-msg pour le contexte complet du bug corrige.
import fs from 'fs';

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

  // 05/12/2026 : le "git add" se faisait auparavant ICI, depuis node (execSync), mais ce changement
  // n'etait PAS repris dans le commit final (verifie concretement : le commit v1.0.411 contenait quand
  // meme "Auto-update") - le hook shell .githooks/prepare-commit-msg fait desormais ce "git add" lui-
  // meme juste apres cet appel node, exactement comme le fait deja le hook pre-commit (qui, lui,
  // fonctionne de maniere confirmee) - un "git add" lance depuis le process shell du hook est repris
  // dans le commit, contrairement a un "git add" lance depuis un sous-processus demarre par node.
  console.log(`✅ Changelog v${pkg.version} rempli avec le vrai message de commit`);
} catch (e) {
  console.log('fill-changelog: ignore (' + e.message + ')');
}
