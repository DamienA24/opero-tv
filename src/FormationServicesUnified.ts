/**
 * FormationServicesUnified - Point d'entrée unifié
 *
 * Service principal qui coordonne les différentes stratégies de récupération
 * des formations. Permet de basculer facilement entre :
 * - Simple : Appels séquentiels, pas de cache
 * - Cached : Cache + appels parallèles (par défaut)
 * - Batch : Appel batch unique (si disponible)
 */

import { getFormationsSimple } from "./strategies/SimpleStrategy";
import { getFormationsCached } from "./strategies/CachedStrategy";
import type {
  FormationParams,
  FormationResult,
  StrategyType,
} from "./types/FormationTypes";
import { FormationError } from "./core/FormationError";

/**
 * Récupère les formations selon la stratégie configurée (Factory Pattern)
 *
 * @param params - Paramètres de récupération des formations
 * @returns Résultat structuré avec toutes les formations catégorisées
 */
export async function getFormations(
  params: FormationParams & { strategy?: StrategyType }
): Promise<FormationResult> {
  const strategyType = params.strategy || "cached";

  try {
    console.log(`[FormationServicesUnified] Using strategy: ${strategyType}`);

    const startTime = Date.now();
    let result: FormationResult;

    // Factory Pattern : sélection de la stratégie
    switch (strategyType) {
      case "simple":
        result = await getFormationsSimple(params);
        break;

      case "cached":
        result = await getFormationsCached(params);
        break;

      case "batch":
        // Fallback vers cached si batch n'est pas implémenté
        console.warn(
          "[FormationServicesUnified] Batch strategy not implemented, falling back to cached"
        );
        result = await getFormationsCached(params);
        break;

      default:
        result = await getFormationsCached(params);
    }

    const duration = Date.now() - startTime;
    console.log(`[FormationServicesUnified] Completed in ${duration}ms`);

    return result;
  } catch (error) {
    console.error("[FormationServicesUnified] Error:", error);
    throw new FormationError(
      "Erreur lors de la récupération des formations",
      error
    );
  }
}
