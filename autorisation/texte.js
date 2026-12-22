// Texte de l'autorisation : la même source sert à l'écran et au PDF.
const STRUCTURE = "l'École du Ski Français (ESF) de La Rosière, à Montvalezan (73700)";
const CONTACT = 'communication@esflarosiere.com';
const DUREE = '5 ans';

function articles(mineur) {
  const image = mineur ? "l'image et la voix de l'enfant" : 'mon image et ma voix';
  const A = [
    ['Objet', `J'autorise ${STRUCTURE}, ci-après « l'ESF », à photographier, filmer et enregistrer ${image}, puis à reproduire et diffuser ces photos et vidéos pour informer sur ses activités et les promouvoir.`],
    ['Supports', "Cette autorisation couvre le site internet, les réseaux sociaux et les lettres d'information de l'ESF, ses affiches, brochures et autres imprimés, ses écrans et présentations, ainsi que la presse et les médias qui parlent de ses activités."],
    ['Durée et territoire', `Elle est donnée pour ${DUREE} à compter de la signature. Elle vaut pour la France et, internet étant accessible partout, pour le monde entier.`],
    ['Gratuité', "Elle est donnée à titre gratuit. Aucune rémunération ne pourra être demandée pour les utilisations prévues ici."],
    ['Limites', "L'ESF peut recadrer ou adapter les images sans en dénaturer le sens. Elle s'interdit de les vendre à des tiers et de les utiliser d'une façon qui porte atteinte " + (mineur
      ? "à la dignité, à la réputation ou à la vie privée de l'enfant. Son nom de famille ne sera pas publié avec les images."
      : "à ma dignité, à ma réputation ou à ma vie privée. Mon nom ne sera pas publié avec les images sans mon accord.")],
    ['Retrait', `Je peux retirer cette autorisation à tout moment, sans me justifier, en écrivant à ${CONTACT}. L'ESF cessera alors toute nouvelle utilisation et retirera les images des supports en ligne qu'elle gère. Les imprimés déjà diffusés ne pourront pas être rappelés.`],
  ];
  if (mineur) A.push(['Autorité parentale', "Je déclare être majeur(e), exercer l'autorité parentale sur l'enfant ou en être le représentant légal, et avoir l'accord de l'autre titulaire de l'autorité parentale s'il y en a un. L'enfant a été informé et, selon son âge, a pu donner son avis."]);
  A.push(['Données personnelles', `Les informations de ce formulaire sont utilisées par l'ESF, responsable du traitement, uniquement pour établir, envoyer et conserver cette autorisation, sur la base du consentement. Elles sont conservées pendant la durée de l'autorisation, puis archivées le temps des délais légaux de prescription. L'envoi des mails passe par un service de Google. Je peux accéder à mes données, les faire rectifier ou effacer, ou en limiter l'usage en écrivant à ${CONTACT}, et adresser une réclamation à la CNIL (cnil.fr).`]);
  return A;
}
