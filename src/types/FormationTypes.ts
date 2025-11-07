/**
 * Types communs pour le service de gestion des formations
 * Basés sur legacy/interfaces.ts
 */

// ============================================================================
// INTERFACES DE DONNÉES (depuis legacy)
// ============================================================================

export interface IUser {
  uuid?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

export interface IFormation {
  uuid?: string;
  title: string;
  type?: string;
  category?: string;
  authorsList?: string;
  thumbnail?: string;
  state?: string;
  price?: number;
  userRelations?: IUserRelation[];
}

export interface IUserRelation {
  uuid?: string;
  role?: string;
  user?: IUser;
}

// Extensions pour les besoins spécifiques du service unifié

export interface IConsumption {
  uuid?: string;
  progressPercentage: number;
  formation: IFormation;
}

export interface IBookmark {
  uuid?: string;
  formation: IFormation;
}

// ============================================================================
// INTERFACES API (Redux Toolkit)
// ============================================================================

export interface ResponseInterface {
  payload: {
    error: boolean;
    data: unknown; // unknown au lieu de any (plus strict)
    member?: unknown[];
    totalItems?: number;
  };
}

// ============================================================================
// TYPES DE FILTRES (pour les appels API)
// ============================================================================

export interface FormationFilters {
  professionUuid?: string;
  specialitiesUuids?: string[];
  tagsUuids?: string[];
  state?: string;
  states?: string[];
  logic?: "and" | "or";
  "order[createdAt]"?: "ASC" | "DESC";
}

// ============================================================================
// PARAMÈTRES D'ENTRÉE DU SERVICE UNIFIÉ
// ============================================================================

export interface FormationParams {
  token: string;
  userUuid: string;
  dispatch: AppDispatch;
  professionUuid?: string;
  specialitiesUuid?: string[];
  filters?: FormationFilters;
}

// ============================================================================
// RÉSULTAT UNIFIÉ (retour du service)
// ============================================================================

export interface FormationResult {
  formationsInProgress: IFormation[]; // < 100%
  formationsSubscribed: IFormation[]; // 0%
  formationsFinished: IFormation[]; // 100%
  formationsByProfession: IFormation[];
  formationsBySpecialities: IFormation[];
  formationsFavorite: IFormation[];
  mainFormation: IFormation | null;
}

// ============================================================================
// TYPES REDUX
// ============================================================================

export type AppDispatch = (action: unknown) => Promise<ResponseInterface>;

// ============================================================================
// TYPES DE STRATÉGIES
// ============================================================================

export type StrategyType = "simple" | "cached" | "batch";

export type ProgressCategory =
  | "formationsInProgress"
  | "formationsSubscribed"
  | "formationsFinished";
