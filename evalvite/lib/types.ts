export const NIVEAUX = [
  '1re primaire', '2e primaire', '3e primaire', '4e primaire', '5e primaire', '6e primaire',
  '1re secondaire', '2e secondaire', '3e secondaire', '4e secondaire', '5e secondaire', '6e secondaire',
] as const;

export type Niveau = typeof NIVEAUX[number];

export type ExerciceType =
  | 'qcm'
  | 'texte_a_trous'
  | 'question_ouverte'
  | 'calcul'
  | 'vrai_faux'
  | 'association'
  | 'legende'
  | 'conjugaison'
  | 'tableau'
  | 'geometrie';

export interface GeometrieFigure {
  svg: string;
  label: string;
  correcte?: boolean;
}

export interface Exercice {
  numero: number;
  type: ExerciceType;
  consigne: string;
  enonce: string;
  points?: number;
  options?: string[];
  colonnes?: string[];
  blancs?: string[];
  figures?: GeometrieFigure[];
  reponse_correcte: string | string[];
  explication_corrige?: string;
}

export interface Evaluation {
  matiere: string;
  titre: string;
  consignes_generales?: string;
  duree_estimee?: string;
  total_points?: number;
  exercices: Exercice[];
}

export interface UploadedFile {
  id: string;
  name: string;
  mimeType: string;
  data: string;         // base64 sans préfixe ; vide si blobUrl défini
  blobUrl?: string;     // URL Vercel Blob pour les gros PDF uploadés directement
  previewUrl?: string;
  isImage: boolean;
  sizeBytes?: number;   // taille originale du fichier
}
