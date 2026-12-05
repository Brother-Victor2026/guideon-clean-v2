// 05/12/2026 : remplace l'entree "Auto-update" du changelog (ecrite par auto-version.js, qui n'a pas
// acces au message de commit car il tourne dans le hook pre-commit, avant que git ne connaisse ce
// message) par le vrai message du commit qui vient d'etre cree.
//
// Historique du diagnostic (important pour ne pas refaire la meme erreur) : une 1ere tentative avec
// un hook "prepare-commit-msg" (qui connait le message AVANT la creation du commit) a ete essayee,
// avec un "git add version-history.json" soit depuis node (execSync), soit directement dans le script
// shell du hook - dans les DEUX cas, verifie concretement sur 2 commits reels que ce "git add" ne
// faisait PAS partie de l'arbre du commit final (git show HEAD:version-history.json montrait encore
// "Auto-update" juste apres le commit, avec le fichier corrige reste cote "modifie non commite"). La
// cause reelle : git fige l'arbre du commit a partir de l'etat de l'index juste apres le hook
// "pre-commit", et les hooks suivants (prepare-commit-msg, commit-msg) ne peuvent plus influencer cet
// arbre quoi qu'ils fassent a l'index - seul le MESSAGE peut encore changer a ce stade.
//
// Solution retenue : ce script tourne desormais depuis le hook "post-commit" (le commit existe deja,
// le vrai message est donc lisible avec "git log"), corrige le fichier, puis le hook shell fait un
// "git commit --amend --no-edit --no-verify" pour remplacer le commit par une version identique avec
// le fichier corrige. --no-verify evite de redeclencher pre-commit (qui rebondirait la version une
// 2e fois) et commit-msg ; prepare-commit-msg se redeclenche mais se desactive lui-meme pour un amend
// (SHA1 non vide) - de toute facon ce hook n'existe plus, cette etape est entierement geree ici.
import fs from 'fs';
import { execSync } from 'child_process';

try {
  const rawMsg = execSync('git log -1 --pretty=%B HEAD', { encoding: 'utf8' });
  const firstLine = rawMsg
    .split('\n')
    .find(l => l.trim() !== '' && !l.trim().startsWith('#'));

  if (!firstLine) { process.exit(0); }

  const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  const history = JSON.parse(fs.readFileSync('./version-history.json', 'utf8'));

  const latest = history.history && history.history[0];
  if (!latest) { process.exit(0); }
  if (latest.version !== pkg.version) { process.exit(0); } // securite : mauvaise entree, on ne touche a rien
  if (latest.changes !== 'Auto-update') { process.exit(0); } // deja rempli (ou deja un vrai texte), rien a faire

  latest.changes = firstLine.trim();
  fs.writeFileSync('./version-history.json', JSON.stringify(history, null, 2) + '\n');

  console.log('CHANGELOG_UPDATED');
  console.log(`✅ Changelog v${pkg.version} rempli avec le vrai message de commit : "${firstLine.trim()}"`);
} catch (e) {
  console.log('fill-changelog: ignore (' + e.message + ')');
}
