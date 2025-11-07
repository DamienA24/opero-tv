/**
 * Utilitaires partagés pour les stratégies de formation
 * Logique métier commune extraite des 3 versions legacy
 */

import type {
  IFormation,
  IConsumption,
  FormationResult,
} from "../types/FormationTypes";

import type { ProgressCategory } from "../types/FormationTypes";
/**
 * Catégorise les formations selon leur pourcentage de progression
 * Logique commune à toutes les stratégies
 */
export function categorizeFormationsByProgress(
  consumptions: IConsumption[],
  result: FormationResult
): void {
  const seen = new Set<string>(); // Éviter les doublons

  consumptions.forEach((consumption) => {
    const { progressPercentage, formation } = consumption;

    // Skip si pas d'UUID ou déjà traité
    if (!formation.uuid || seen.has(formation.uuid)) {
      return;
    }

    seen.add(formation.uuid);

    const category = getCategoryByProgress(progressPercentage);
    if (category) {
      result[category].push(formation);
    }
  });
}

/**
 * Détermine la catégorie selon le pourcentage de progression
 */
function getCategoryByProgress(
  progressPercentage: number
): ProgressCategory | null {
  if (progressPercentage === 0) return "formationsSubscribed";
  if (progressPercentage === 100) return "formationsFinished";
  if (progressPercentage > 0 && progressPercentage < 100)
    return "formationsInProgress";
  return null;
}

/**
 * Sélectionne la formation principale à afficher
 * Priorité : profession > spécialités > en cours
 */
export function selectMainFormation(
  result: FormationResult
): IFormation | null {
  return (
    result.formationsByProfession[0] ||
    result.formationsBySpecialities[0] ||
    result.formationsInProgress[0] ||
    null
  );
}

/**
 * Initialise un résultat vide
 */
export function createEmptyResult(): FormationResult {
  return {
    formationsInProgress: [],
    formationsSubscribed: [],
    formationsFinished: [],
    formationsByProfession: [],
    formationsBySpecialities: [],
    formationsFavorite: [],
    mainFormation: null,
  };
}
