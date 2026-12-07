// ============================================================
//  LISTE DES PARTICIPANTS — c'est le seul fichier à modifier
// ============================================================
//
//  Une ligne par personne, format : Nom;Foyer
//  - Deux personnes du même foyer ne peuvent pas se tirer au sort.
//  - Le foyer est facultatif (laisser vide = aucune restriction).
//  - Chaque nom doit être unique (ajoute une initiale si besoin).

export const PARTICIPANTS = `
Christian;Foyer1
Annette;Foyer1
Dany;Foyer1
Mémé;Foyer1
JM;Foyer1
Martine;Foyer1
Thibault;Foyer1
Caroline;Foyer2
Simon;Foyer2
Merlin;Foyer2
Cleo;Foyer2
Lilya;Foyer2
Guillaume;Foyer3
Celine;Foyer3
Lola;Foyer3
Lucas et Zoéline;Foyer3
Antony;Foyer4
Magali;Foyer4
Jade et Jules;Foyer4
Hadrien + copine;Foyer4
Clarisse;Foyer5
Robin;Foyer5
Mathias;Foyer5
Margot;Foyer5
Julien;Foyer6
Claudia;Foyer6
Camille;Foyer6
Antoine (petit);Foyer6
Lucille;Foyer7
Mathieu;Foyer7
Louenn;Foyer7
Antoine;Foyer8
Léah;Foyer8
Zoé;Foyer8
Emilie;Foyer8
`;

//  Le tirage dépend de ce mot. Tant qu'il ne change pas,
//  le tirage reste le même pour tout le monde.
//  Pour refaire un tirage complètement différent : change ce mot.
export const GRAINE = "Noel-2026";
