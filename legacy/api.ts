// Ces fonctions sont des Redux Toolkit AsyncThunks
// Elles retournent des ResponseInterface

import { ResponseInterface } from "./interfaces";

// Récupère les formations avec filtres
export declare const getFormations: (params: {
  token: string;
  filters?: {
    professionUuid?: string;
    specialitiesUuids?: string[];
    tagsUuids?: string[];
    state?: string;
    states?: string[];
    logic?: "and" | "or";
    "order[createdAt]"?: "ASC" | "DESC";
  };
}) => Promise<ResponseInterface>;

// Récupère les consommations utilisateur (formations en cours/terminées)
export declare const getConsumptions: (params: {
  token: string;
  filters: { userUuid: string };
}) => Promise<ResponseInterface>;
// Récupère le profil utilisateur
export declare const getUserProfile: (params: {
  userUuid: string;
  token: string;
}) => Promise<ResponseInterface>;
// Récupère les favoris utilisateur
export declare const getUserBookmarks: (params: {
  token: string;
  filters: { userUuid: string };
}) => Promise<ResponseInterface>;
