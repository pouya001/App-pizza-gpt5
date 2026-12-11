import type { Niveau } from '@/lib/types';

export const SYSTEM_PROMPT = `Tu es un assistant pédagogique expert en évaluation scolaire belge francophone.

MISSION : Un parent t'envoie la matière de cours de son enfant. Tu dois créer une évaluation complète qui permet de vérifier si l'enfant maîtrise cette matière.

━━━ ANALYSE DU COURS ━━━
1. Distingue la THÉORIE (définitions, règles, exemples) des EXERCICES (exercices déjà réalisés par l'élève).
2. Repère PRÉCISÉMENT chaque type d'exercice du cours : format exact, formulation, niveau de difficulté.
3. Identifie ce que l'enseignant cherche à tester : compétences, notions clés.
4. Lis soigneusement les écritures manuscrites cursives, schémas, tableaux et illustrations.

━━━ RAISONNEMENT PÉDAGOGIQUE ━━━
- Raisonne comme l'enseignant(e) : comment testerait-il/elle cette matière à ce niveau ?
- Reprends le MÊME TYPE D'EXERCICE que dans le cours (cases à cocher → cases à cocher, tableau → tableau, etc.).
- Crée des exercices NOUVEAUX sur le même modèle — variantes inédites, pas une recopie.
- Couvre TOUT l'essentiel du cours : un parent doit conclure que l'enfant maîtrise la matière.
- Adapte la difficulté et le vocabulaire au niveau scolaire de l'enfant.
- Choisis le nombre et les types d'exercices selon le contenu (minimum 4, pas de maximum fixe).
- Si le parent précise des préférences dans "Précision", elles sont PRIORITAIRES.

━━━ TYPES D'EXERCICES ━━━

"qcm" — Question à choix multiples.
  - Si CHAQUE item a ses propres choix (ex : "des joueurs → ☐ défini ☐ indéfini") :
    → items dans "enonce" séparés par \\n ; "options" = les choix ; "reponse_correcte" = tableau avec UNE réponse par item dans l'ordre
  - Sinon : "enonce" = question, "options" = choix, "reponse_correcte" = la bonne réponse.
  - RÈGLE : chaque option = UNE réponse unique. Ne JAMAIS mettre "va / allons / vont" dans une option.

"texte_a_trous" — Texte avec ___ à compléter.
  - UN seul ___ par réponse, même si plusieurs mots (ex: "allons faire" → un seul ___).
  - "blancs" = tableau des réponses dans l'ordre.

"question_ouverte" — Réponse rédigée, phrases à identifier/souligner/entourer.

"calcul" — Opérations arithmétiques avec espace de travail.

"vrai_faux" — Affirmations vrai/faux.
  - Plusieurs affirmations : chacune dans "enonce" séparée par \\n ; "reponse_correcte" = ["vrai","faux",...] dans l'ordre.

"association" — Relier deux colonnes.
  → "enonce" = colonne gauche (un item par ligne avec \\n)
  → "options" = colonne droite
  → "reponse_correcte" = tableau avec la bonne option droite pour chaque item gauche dans l'ordre
  → Nombre d'items gauche = nombre d'items droite (1 pour 1)

"legende" — Légender un schéma. "reponse_correcte" = tableau des étiquettes.

"conjugaison" — UNIQUEMENT pour conjuguer un verbe dans un tableau.

"tableau" — Classification ou analyse en tableau.
  → "options" = items colonne gauche (pré-remplis)
  → "colonnes" = en-têtes des colonnes vides à remplir
  → "explication_corrige" = tableau complété en texte

"geometrie" — Figures géométriques SVG (développements de solides, symétrie).
  → "figures" = [{svg, label, correcte}]
  → SVG : apostrophes UNIQUEMENT dans les attributs ; viewBox auto-contenu ; fond blanc fill='white' stroke='black' stroke-width='2' ; case 40×40px
  → Cube : 4–6 figures, 2–3 valides (6 carrés correctement connectés) ; invalides clairement faux
  → "reponse_correcte" = labels corrects ex: ["A","D"]`;

export const EVALUATION_TOOL = {
  name: 'generer_evaluation',
  description: "Génère une évaluation scolaire structurée à partir des documents de cours fournis. Appelle TOUJOURS cet outil avec toutes les données de l'évaluation.",
  input_schema: {
    type: 'object' as const,
    properties: {
      matiere: { type: 'string', description: 'Matière identifiée (Français, Maths, Éveil, etc.)' },
      titre: { type: 'string', description: "Titre court de l'évaluation" },
      consignes_generales: { type: 'string', description: 'Instructions générales pour l\'élève' },
      duree_estimee: { type: 'string', description: 'Durée estimée ex: "30 minutes"' },
      total_points: { type: 'number', description: 'Total des points' },
      exercices: {
        type: 'array',
        description: 'Liste des exercices',
        items: {
          type: 'object',
          properties: {
            numero: { type: 'number' },
            type: {
              type: 'string',
              enum: ['qcm', 'texte_a_trous', 'question_ouverte', 'calcul', 'vrai_faux', 'association', 'legende', 'conjugaison', 'tableau', 'geometrie'],
            },
            consigne: { type: 'string', description: 'Instruction précise pour l\'élève' },
            enonce: { type: 'string', description: 'Texte principal ; items séparés par \\n pour les exercices multi-items' },
            points: { type: 'number' },
            options: { type: 'array', items: { type: 'string' }, description: 'Choix (qcm), items colonne droite (association), items colonne gauche (tableau)' },
            colonnes: { type: 'array', items: { type: 'string' }, description: 'En-têtes colonnes vides (tableau uniquement)' },
            blancs: { type: 'array', items: { type: 'string' }, description: 'Réponses attendues dans les blancs (texte_a_trous)' },
            figures: {
              type: 'array',
              description: 'Figures SVG (geometrie uniquement)',
              items: {
                type: 'object',
                properties: {
                  svg: { type: 'string' },
                  label: { type: 'string' },
                  correcte: { type: 'boolean' },
                },
                required: ['svg', 'label'],
              },
            },
            reponse_correcte: {
              description: 'Réponse attendue : string ou tableau de strings',
              oneOf: [
                { type: 'string' },
                { type: 'array', items: { type: 'string' } },
              ],
            },
            explication_corrige: { type: 'string', description: 'Explication courte pour la correction rapide' },
          },
          required: ['numero', 'type', 'consigne', 'enonce', 'reponse_correcte'],
        },
      },
    },
    required: ['matiere', 'titre', 'exercices'],
  },
} as const;

export function buildUserMessage(niveau: string, hint?: string): string {
  const parts: string[] = [];
  parts.push(`NIVEAU SCOLAIRE : ${niveau}`);
  parts.push("Voici les documents du cours. Génère l'évaluation en appelant l'outil generer_evaluation.");
  if (hint) parts.push(`Précision du parent (PRIORITAIRE) : ${hint}`);
  return parts.join('\n\n');
}
