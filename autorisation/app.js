{
const $ = id => document.getElementById(id);
const champs = ['nom', 'prenom', 'naissance', 'adresse', 'mail', 'eNom', 'ePrenom', 'eNaissance', 'qualite'];
const lire = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };

/* ---------- Texte ---------- */
function afficherTexte() {
  const m = $('mineur').checked;
  $('enfant').hidden = !m;
  $('hSignataire').textContent = m ? 'Vos informations (parent ou représentant légal)' : 'Vos informations';
  $('texte').replaceChildren(...articles(m).flatMap(([t, s]) => {
    const h = document.createElement('h3'), p = document.createElement('p');
    h.textContent = t; p.textContent = s; return [h, p];
  }));
}
// Le texte change : l'accord et la signature doivent être redonnés.
$('mineur').addEventListener('change', () => { afficherTexte(); $('accord').checked = false; viderSignature(); });

/* ---------- Signature ---------- */
const cv = $('sign'), cx = cv.getContext('2d');
let traits = [], trait = null, base = 0; // points en px, relatifs à la largeur « base »
function dessiner() {
  const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
  if (!r.width) return;
  cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d;
  if (!base) base = cv.clientWidth;
  tracer(cx, d * Math.min(1, cv.clientWidth / base));
}
function tracer(c, k) {
  c.setTransform(k, 0, 0, k, 0, 0);
  c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#10204a';
  for (const t of traits) {
    c.beginPath(); c.moveTo(...t[0]);
    if (t.length === 1) c.lineTo(t[0][0] + .1, t[0][1]);
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i];
      c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    if (t.length > 1) c.lineTo(...t.at(-1));
    c.stroke();
  }
}
function viderSignature() { traits = []; trait = null; base = 0; dessiner(); }
const point = e => { const r = cv.getBoundingClientRect(), k = Math.min(1, cv.clientWidth / base); return [(e.clientX - r.left - cv.clientLeft) / k, (e.clientY - r.top - cv.clientTop) / k]; };
cv.addEventListener('pointerdown', e => {
  if (trait || occupe) return;
  e.preventDefault(); document.activeElement?.blur(); cv.setPointerCapture(e.pointerId);
  trait = [point(e)]; trait.id = e.pointerId; traits.push(trait); dessiner(); erreur(cv, '');
});
cv.addEventListener('pointermove', e => { if (trait?.id === e.pointerId) { trait.push(point(e)); dessiner(); } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (trait?.id === e.pointerId) trait = null; });
cv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('effacer').addEventListener('click', viderSignature);
addEventListener('resize', dessiner);
const longueur = () => traits.reduce((s, t) => s + t.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - t[i][0], p[1] - t[i][1]), 0), 0);
function imageSignature() {
  const pts = traits.flat(), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = 8;
  const x = Math.min(...xs) - m, y = Math.min(...ys) - m, w = Math.max(...xs) + m - x, h = Math.max(...ys) + m - y;
  const c = document.createElement('canvas'), k = 3; c.width = w * k; c.height = h * k;
  const vrais = traits; traits = traits.map(t => t.map(p => [p[0] - x, p[1] - y]));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); tracer(g, k); traits = vrais;
  return { url: c.toDataURL('image/png'), w, h };
}

/* ---------- Contrôles ---------- */
function erreur(el, msg) {
  const b = el.closest('.f'); b.classList.toggle('err', !!msg); b.querySelector('.msg')?.remove();
  if (msg) { const p = document.createElement('p'); p.className = 'msg'; p.textContent = msg; b.append(p); }
}
const jour = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
const fr = d => d.toLocaleDateString('fr-FR');
function age(s) {
  const n = jour(s), t = new Date();
  return t.getFullYear() - n.getFullYear() - (t.getMonth() < n.getMonth() || (t.getMonth() === n.getMonth() && t.getDate() < n.getDate()) ? 1 : 0);
}
function verifier() {
  const m = $('mineur').checked, faux = [];
  const test = (id, msg) => { erreur($(id), msg); if (msg) faux.push($(id)); };
  const v = Object.fromEntries(champs.map(i => [i, $(i).value.trim()]));
  if (m) {
    test('eNom', v.eNom ? '' : "Indiquez le nom de l'enfant."); test('ePrenom', v.ePrenom ? '' : "Indiquez le prénom de l'enfant.");
    test('eNaissance', !v.eNaissance ? 'Indiquez sa date de naissance.' : jour(v.eNaissance) > new Date() ? 'Cette date est dans le futur.' : age(v.eNaissance) >= 18 ? 'Cette personne est majeure : elle doit signer elle-même.' : '');
    test('qualite', v.qualite ? '' : 'Choisissez votre lien avec l\'enfant.');
  }
  test('nom', v.nom ? '' : 'Indiquez votre nom.'); test('prenom', v.prenom ? '' : 'Indiquez votre prénom.');
  const a = v.naissance ? age(v.naissance) : null;
  test('naissance', a === null ? 'Indiquez votre date de naissance.' : jour(v.naissance) > new Date() || a > 120 ? 'Vérifiez cette date.' : a < 18 ? (m ? 'Le signataire doit être majeur.' : 'Vous êtes mineur : un parent doit signer et cocher la case en haut.') : '');
  test('adresse', v.adresse ? '' : 'Indiquez votre adresse.');
  test('mail', /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(v.mail) ? '' : 'Vérifiez votre adresse mail.');
  test('accord', $('accord').checked ? '' : 'Cochez cette case pour donner votre accord.');
  test('sign', longueur() > 40 ? '' : 'Signez dans le cadre.');
  if (faux.length) { faux[0].closest('.f').scrollIntoView({ block: 'center', behavior: 'smooth' }); return null; }
  return { mineur: m, ...v };
}

/* ---------- PDF ---------- */
let polices;
const base64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = ko; r.readAsDataURL(b); });
const chargerPolices = () => polices ??= Promise.all(['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf'].map(async f => {
  const r = await fetch('vendor/' + f); if (!r.ok) throw new Error('police'); return [f, await base64(await r.blob())];
})).catch(e => { polices = null; throw e; });
async function creerPdf(d, date, ref) {
  const pdf = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [f, b] of await chargerPolices()) { pdf.addFileToVFS(f, b); pdf.addFont(f, 'D', f.includes('Bold') ? 'bold' : 'normal'); }
  pdf.setProperties({ title: "Autorisation de droit à l'image", author: 'ESF La Rosière', subject: ref });
  const G = 18, L = 174, BAS = 278; let y = 20;
  const place = h => { if (y + h > BAS) { pdf.addPage(); y = 20; } };
  const ecrit = (s, taille = 9, gras = false, apres = 2) => {
    pdf.setFont('D', gras ? 'bold' : 'normal').setFontSize(taille);
    const i = taille * .47;
    for (const l of pdf.splitTextToSize(s, L)) { place(i); pdf.text(l, G, y); y += i; }
    y += apres;
  };
  pdf.setTextColor(200, 16, 46); ecrit("Autorisation de droit à l'image", 17, true, 1);
  pdf.setTextColor(27, 27, 31); ecrit('École du Ski Français (ESF) de La Rosière', 10, false, 5);
  const adr = d.adresse.replace(/\s*\n\s*/g, ', ');
  ecrit(`Je soussigné(e) ${d.prenom} ${d.nom}, né(e) le ${fr(jour(d.naissance))}, demeurant : ${adr}. Mail : ${d.mail}.`, 9.5, false, 2);
  if (d.mineur) ecrit(`J'agis au nom de l'enfant mineur ${d.ePrenom} ${d.eNom}, né(e) le ${fr(jour(d.eNaissance))}, en qualité de : ${{ 'Sa mère': 'mère', 'Son père': 'père' }[d.qualite] || 'représentant légal'}.`, 9.5, false, 2);
  y += 2;
  for (const [t, s] of articles(d.mineur)) { place(12); ecrit(t, 9, true, 0); ecrit(s, 8.8, false, 2.2); }
  const heure = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  place(62); y += 3; ecrit(`Lu et accepté, signé le ${fr(date)} à ${heure}`, 9.5, true, 1);
  ecrit(`${d.prenom} ${d.nom}${d.mineur ? `, pour ${d.ePrenom} ${d.eNom}` : ''}`, 9.5, false, 1);
  const s = imageSignature(), k = Math.min(75 / s.w, 32 / s.h);
  pdf.addImage(s.url, 'PNG', G, y, s.w * k, s.h * k);
  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) { pdf.setPage(i).setFont('D', 'normal').setFontSize(7.5).setTextColor(92, 92, 102); pdf.text(`Référence ${ref}`, G, 288); pdf.text(`Page ${i} sur ${n}`, G + L, 288, { align: 'right' }); }
  return pdf.output('blob');
}

/* ---------- Envoi ---------- */
const ERREURS = { cle: "La clé secrète n'est pas la bonne. Vérifiez les réglages.", quota: "La limite d'envois du jour est atteinte. Partagez le PDF autrement ou réessayez demain.", mail: "L'adresse mail a été refusée. Vérifiez-la.", config: 'La clé doit encore être choisie dans le script Google (12 caractères minimum).' };
async function appeler(corps) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 45000);
  try {
    let r;
    try { r = await fetch(lire('aut-url'), { method: 'POST', body: JSON.stringify({ cle: lire('aut-cle'), ...corps }), signal: c.signal }); }
    catch { throw new Error("Pas de réponse du service d'envoi. Vérifiez internet, puis réessayez."); }
    let j; try { j = await r.json(); } catch { throw new Error("Le script Google n'a pas répondu comme prévu. Vérifiez son adresse et son déploiement."); }
    if (!j.ok) throw new Error(ERREURS[j.erreur] || "L'envoi a échoué. Réessayez.");
  } finally { clearTimeout(t); }
}
let dossier = null, occupe = false; // dernier PDF : une nouvelle tentative ne crée pas de doublon
function alerter(s) { $('alerte').hidden = !s; $('alerte').textContent = s; }
$('form').addEventListener('submit', async e => {
  e.preventDefault(); if (occupe) return;
  alerter(''); const d = verifier(); if (!d) return;
  occupe = true; $('envoyer').disabled = true; $('envoyer').textContent = 'Envoi en cours…';
  try {
    const sceau = JSON.stringify([d, traits]);
    if (dossier?.sceau !== sceau) {
      const date = new Date(), ref = [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
      let blob; try { blob = await creerPdf(d, date, ref); } catch { throw new Error("Le PDF n'a pas pu être créé. Vérifiez internet, puis réessayez."); }
      const qui = (d.mineur ? `${d.eNom} ${d.ePrenom}` : `${d.nom} ${d.prenom}`).replace(/[\\/:*?"<>|\s]+/g, '-');
      dossier = { sceau, ref, blob, nom: `Droit-image-${qui}.pdf` };
    }
    $('partager').hidden = false;
    if (lire('aut-url')) {
      await appeler({ id: dossier.ref, mail: d.mail, nom: `${d.prenom} ${d.nom}`, enfant: d.mineur ? `${d.ePrenom} ${d.eNom}` : '', fichier: dossier.nom, pdf: await base64(dossier.blob) });
      fin('Merci, c\'est envoyé', `Le PDF signé a été envoyé à ${d.mail} et à ${CONTACT}.`);
    } else fin("PDF créé, mais pas envoyé", "L'envoi par mail n'est pas encore réglé. Vous pouvez ouvrir ou partager le PDF ci-dessous.");
  } catch (x) { alerter(x.message); $('alerte').scrollIntoView({ block: 'center' }); }
  occupe = false; $('envoyer').disabled = false; $('envoyer').textContent = 'Signer et envoyer';
});
function fin(t, s) { $('form').hidden = true; $('fini').hidden = false; $('finiTitre').textContent = t; $('finiTexte').textContent = s; scrollTo(0, 0); $('finiTitre').focus(); }
async function partager() {
  const f = new File([dossier.blob], dossier.nom, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* partage annulé */ } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('partager').addEventListener('click', partager); $('partager2').addEventListener('click', partager);
$('nouveau').addEventListener('click', () => {
  $('form').reset(); dossier = null; $('partager').hidden = true; alerter('');
  document.querySelectorAll('.err').forEach(b => { b.classList.remove('err'); b.querySelector('.msg')?.remove(); });
  $('fini').hidden = true; $('form').hidden = false; afficherTexte(); viderSignature(); scrollTo(0, 0);
});

/* ---------- Réglages ---------- */
const etat = () => $('etat').textContent = lire('aut-url') ? 'Envoi réglé sur ce téléphone.' : "Envoi pas encore réglé : les PDF sont créés mais ne partent pas par mail.";
$('url').value = lire('aut-url'); $('cle').value = lire('aut-cle'); etat();
$('tester').addEventListener('click', async () => {
  const u = $('url').value.trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) { $('etat').textContent = "L'adresse doit commencer par https://script.google.com/ et finir par /exec."; return; }
  if (!ecrire('aut-url', u) || !ecrire('aut-cle', $('cle').value.trim())) { $('etat').textContent = "Ce navigateur refuse d'enregistrer les réglages."; return; }
  $('etat').textContent = 'Test en cours…';
  try { await appeler({ test: true }); $('etat').textContent = 'Connexion réussie. Les PDF partiront par mail.'; } catch (x) { $('etat').textContent = x.message; }
});

// Script prêt à coller : chargé à l'avance, car l'iPhone n'autorise la copie que pendant l'appui.
let script = '';
const chargerScript = () => fetch('../script-google/Code.gs').then(r => r.ok ? r.text() : '').then(t => { script = t; }).catch(() => {});
$('reglages').addEventListener('toggle', () => { if ($('reglages').open && !script) chargerScript(); });
async function copierScript(neuve) {
  if (!script) { $('etat').textContent = 'Le script se charge. Réessayez dans un instant.'; chargerScript(); return; }
  let cle = lire('aut-cle');
  if (neuve || !/^[\w-]{12,}$/.test(cle)) cle = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  if (!ecrire('aut-cle', cle)) { $('etat').textContent = "Ce navigateur refuse d'enregistrer la clé."; return; }
  $('cle').value = cle;
  try { await navigator.clipboard.writeText(script.replace("const CLE = 'A-CHANGER'", `const CLE = '${cle}'`)); $('etat').textContent = neuve ? 'Nouvelle clé créée et script copié. Remplacez l\'ancien script dans Google et déployez une nouvelle version : l\'envoi est coupé jusque-là.' : 'Script copié. Passez à l\'étape 2.'; }
  catch { $('etat').textContent = "La copie n'a pas marché. Appuyez sur Copier le script."; }
}
$('copier').addEventListener('click', () => copierScript(false));
$('neuve').addEventListener('click', () => copierScript(true));

afficherTexte(); dessiner();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
