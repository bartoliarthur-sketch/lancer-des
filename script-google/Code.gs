// Envoi des autorisations signées. À coller dans script.google.com,
// avec un compte Google (les réponses arrivent à communication@esflarosiere.com).

// Remplacez ce texte par une clé à vous : 12 caractères minimum, sans guillemets.
const CLE = 'A-CHANGER';

const COPIE = 'communication@esflarosiere.com';

// À lancer une fois avec le bouton « Exécuter » pour donner l'autorisation d'envoi.
function autoriser() {
  console.log('Mails encore possibles aujourd\'hui : ' + MailApp.getRemainingDailyQuota());
}

function doPost(e) {
  try {
    return repondre(traiter(JSON.parse(e.postData.contents)));
  } catch (x) {
    console.error(x);
    return repondre({ ok: false, erreur: 'interne' });
  }
}

function traiter(d) {
  if (CLE === 'A-CHANGER' || CLE.length < 12) return { ok: false, erreur: 'config' };
  if (d.cle !== CLE) return { ok: false, erreur: 'cle' };
  if (d.test) return { ok: true };

  const mail = String(d.mail || '');
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(mail)) return { ok: false, erreur: 'mail' };
  const id = String(d.id || '');
  if (!/^[0-9A-F]{12}$/.test(id)) return { ok: false, erreur: 'interne' };
  const octets = Utilities.base64Decode(String(d.pdf || ''));
  if (octets.length < 100 || octets.length > 8e6) return { ok: false, erreur: 'interne' };

  const propre = s => String(s || '').replace(/[\r\n]+/g, ' ').slice(0, 170);
  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    // Même autorisation renvoyée après une coupure : pas de second mail.
    const cache = CacheService.getScriptCache();
    if (cache.get(id)) return { ok: true };
    if (MailApp.getRemainingDailyQuota() < 2) return { ok: false, erreur: 'quota' };
    MailApp.sendEmail({
      to: mail,
      cc: COPIE,
      name: 'ESF La Rosière',
      replyTo: COPIE,
      subject: "Autorisation de droit à l'image - " + propre(d.enfant || d.nom),
      body: 'Bonjour ' + propre(d.nom) + ',\n\n'
        + "Vous trouverez ci-joint l'autorisation de droit à l'image que vous avez signée"
        + (d.enfant ? ' pour ' + propre(d.enfant) : '') + '.\n\n'
        + 'Vous pouvez la retirer à tout moment en répondant à ce mail.\n\n'
        + 'ESF La Rosière',
      attachments: [Utilities.newBlob(octets, 'application/pdf', propre(d.fichier) || 'Droit-image.pdf')],
    });
    cache.put(id, '1', 21600);
    return { ok: true };
  } finally {
    verrou.releaseLock();
  }
}

function repondre(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
