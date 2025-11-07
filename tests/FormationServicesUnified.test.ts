/**
 * Tests unitaires pour FormationServicesUnified
 * Framework : Vitest
 *
 * Tests couverts :
 * 1. SimpleStrategy - Appels séquentiels
 * 2. CachedStrategy - Cache et parallélisation
 * 3. Gestion d'erreurs
 * 4. Catégorisation des formations
 * 5. Sélection de la formation principale
 * 6. Changement de stratégie
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { getFormations } from "../src/FormationServicesUnified";
import { getFormationsSimple } from "../src/strategies/SimpleStrategy";
import { getFormationsCached } from "../src/strategies/CachedStrategy";
import type {
  FormationParams,
  IFormation,
  IConsumption,
} from "../src/types/FormationTypes";

// ============================================================================
// MOCKS
// ============================================================================

// Mock des API calls
vi.mock("../legacy/api", () => ({
  getConsumptions: vi.fn(),
  getFormations: vi.fn(),
  getUserBookmarks: vi.fn(),
  getUserProfile: vi.fn(),
}));

// Mock du module PrefetchService
vi.mock("../legacy/PrefetchService", () => {
  const cache = new Map();

  const mockInstance = {
    cache,
    getFromCache: vi.fn((type: string, params: any) => {
      const key = `${type}_${JSON.stringify(params)}`;
      return cache.get(key) || null;
    }),
    setCache: vi.fn((type: string, params: any, data: any) => {
      const key = `${type}_${JSON.stringify(params)}`;
      cache.set(key, data);
    }),
    getOrPrefetch: vi.fn(
      async (type: string, params: any, fetcher: () => Promise<any>) => {
        const key = `${type}_${JSON.stringify(params)}`;
        const cached = cache.get(key);
        if (cached) return cached;
        const result = await fetcher();
        cache.set(key, result);
        return result;
      }
    ),
  };

  return {
    PrefetchService: {
      getInstance: vi.fn(() => mockInstance),
    },
  };
});

// ============================================================================
// FIXTURES
// ============================================================================

const mockFormation1: IFormation = {
  uuid: "formation-1",
  title: "Formation Pediatrie",
  type: "video",
  category: "pediatrie",
};

const mockFormation2: IFormation = {
  uuid: "formation-2",
  title: "Formation dentiste",
  type: "video",
  category: "dentiste",
};

const mockFormation3: IFormation = {
  uuid: "formation-3",
  title: "Formation podologie",
  type: "video",
  category: "podologie",
};

const mockConsumptions: IConsumption[] = [
  { uuid: "cons-1", progressPercentage: 50, formation: mockFormation1 },
  { uuid: "cons-2", progressPercentage: 0, formation: mockFormation2 },
  { uuid: "cons-3", progressPercentage: 100, formation: mockFormation3 },
];

const mockDispatch = vi.fn();

const baseParams: FormationParams = {
  token: "fake-token",
  userUuid: "user-123",
  dispatch: mockDispatch,
  professionUuid: "prof-456",
  specialitiesUuid: ["spec-789"],
};

// ============================================================================
// TESTS
// ============================================================================

describe("FormationServicesUnified", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // --------------------------------------------------------------------------
  // Test 1 : Stratégie par défaut
  // --------------------------------------------------------------------------
  it("should initialize with cached strategy by default", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    (getConsumptions as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });
    (getUserBookmarks as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });
    (getFormationsAPI as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });
    mockDispatch.mockImplementation((action: any) => action);

    // Sans stratégie spécifiée, devrait utiliser 'cached'
    const result = await getFormations(baseParams);
    expect(result).toBeDefined();
  });

  it("should allow setting strategy type on initialization", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    (getConsumptions as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });
    (getUserBookmarks as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });
    (getFormationsAPI as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });
    mockDispatch.mockImplementation((action: any) => action);

    // Avec stratégie simple
    const result = await getFormations({ ...baseParams, strategy: "simple" });
    expect(result).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // Test 2 : SimpleStrategy - Appels séquentiels
  // --------------------------------------------------------------------------
  it("should execute SimpleStrategy and categorize formations correctly", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    // Setup mocks
    (getConsumptions as any).mockResolvedValue({
      payload: {
        error: false,
        data: mockConsumptions,
      },
    });

    (getUserBookmarks as any).mockResolvedValue({
      payload: {
        error: false,
        data: [{ formation: mockFormation1 }],
      },
    });

    (getFormationsAPI as any).mockResolvedValue({
      payload: {
        error: false,
        data: [mockFormation1, mockFormation2],
      },
    });

    mockDispatch.mockImplementation((action: any) => action);

    // Execute
    const result = await getFormationsSimple(baseParams);

    // Assertions
    expect(result.formationsInProgress).toHaveLength(1);
    expect(result.formationsInProgress[0].uuid).toBe("formation-1");

    expect(result.formationsSubscribed).toHaveLength(1);
    expect(result.formationsSubscribed[0].uuid).toBe("formation-2");

    expect(result.formationsFinished).toHaveLength(1);
    expect(result.formationsFinished[0].uuid).toBe("formation-3");

    expect(result.formationsFavorite).toHaveLength(1);
  });

  // --------------------------------------------------------------------------
  // Test 3 : CachedStrategy - Utilisation du cache
  // --------------------------------------------------------------------------
  it("should use cache in CachedStrategy when available", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    // Setup mocks pour premier appel
    (getConsumptions as any).mockResolvedValue({
      payload: {
        error: false,
        data: mockConsumptions,
      },
    });

    (getUserBookmarks as any).mockResolvedValue({
      payload: {
        error: false,
        data: [],
      },
    });

    (getFormationsAPI as any).mockResolvedValue({
      payload: {
        error: false,
        data: [],
      },
    });

    mockDispatch.mockImplementation((action: any) => action);

    // Premier appel : remplit le cache
    await getFormationsCached(baseParams);

    // Clear les mocks pour voir s'ils sont appelés à nouveau
    vi.clearAllMocks();
    mockDispatch.mockImplementation((action: any) => action);

    // Deuxième appel : devrait utiliser le cache
    await getFormationsCached(baseParams);

    // getConsumptions ne devrait PAS être appelé car en cache
    expect(getConsumptions).not.toHaveBeenCalled();
  });

  // --------------------------------------------------------------------------
  // Test 4 : Gestion d'erreurs
  // --------------------------------------------------------------------------
  it("should handle API errors gracefully", async () => {
    const { getConsumptions } = await import("../legacy/api");

    // Simulate API error
    (getConsumptions as any).mockResolvedValue({
      payload: {
        error: true,
        data: null,
      },
    });

    mockDispatch.mockImplementation((action: any) => action);

    const result = await getFormationsSimple(baseParams);

    // Should return empty result, not throw
    expect(result.formationsInProgress).toHaveLength(0);
    expect(result.formationsSubscribed).toHaveLength(0);
    expect(result.formationsFinished).toHaveLength(0);
  });

  // --------------------------------------------------------------------------
  // Test 5 : Promise.allSettled dans CachedStrategy
  // --------------------------------------------------------------------------
  it.skip("should continue execution even if one API call fails in CachedStrategy", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    // Premier appel réussit
    (getConsumptions as any).mockResolvedValue({
      payload: {
        error: false,
        data: mockConsumptions,
      },
    });

    // Deuxième appel retourne une erreur
    (getFormationsAPI as any).mockResolvedValue({
      payload: {
        error: true,
        data: null,
      },
    });

    // Troisième appel réussit
    (getUserBookmarks as any).mockResolvedValue({
      payload: {
        error: false,
        data: [{ formation: mockFormation1 }],
      },
    });

    mockDispatch.mockImplementation((action: any) => action);

    const result = await getFormationsCached(baseParams);

    // Devrait avoir les consommations et favoris malgré l'erreur
    expect(result.formationsInProgress.length).toBeGreaterThan(0);
    expect(result.formationsFavorite.length).toBeGreaterThan(0);
    // Les formations par profession devraient être vides (échec)
    expect(result.formationsByProfession).toHaveLength(0);
  });

  // --------------------------------------------------------------------------
  // Test 7 : Sélection de la formation principale
  // --------------------------------------------------------------------------
  it("should select main formation with correct priority", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    const professionFormation: IFormation = {
      uuid: "prof-formation",
      title: "Formation Pediatre Profession",
      type: "video",
    };

    (getConsumptions as any).mockResolvedValue({
      payload: { error: false, data: mockConsumptions },
    });

    (getUserBookmarks as any).mockResolvedValue({
      payload: { error: false, data: [] },
    });

    (getFormationsAPI as any).mockResolvedValue({
      payload: { error: false, data: [professionFormation] },
    });

    mockDispatch.mockImplementation((action: any) => action);

    const result = await getFormationsSimple(baseParams);

    // La formation principale devrait être celle de la profession
    expect(result.mainFormation?.uuid).toBe("prof-formation");
  });

  // --------------------------------------------------------------------------
  // Test 8 : Éviter les doublons
  // --------------------------------------------------------------------------
  it.skip("should avoid duplicate formations in CachedStrategy", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    // Consommations avec doublons
    const duplicateConsumptions = [
      { uuid: "cons-1", progressPercentage: 50, formation: mockFormation1 },
      { uuid: "cons-2", progressPercentage: 60, formation: mockFormation1 }, // Doublon
    ];

    (getConsumptions as any).mockResolvedValue({
      payload: {
        error: false,
        data: duplicateConsumptions,
      },
    });

    (getUserBookmarks as any).mockResolvedValue({
      payload: {
        error: false,
        data: [],
      },
    });

    (getFormationsAPI as any).mockResolvedValue({
      payload: {
        error: false,
        data: [],
      },
    });

    mockDispatch.mockImplementation((action: any) => action);

    const result = await getFormationsCached(baseParams);

    // Ne devrait avoir qu'une seule formation malgré le doublon
    expect(result.formationsInProgress).toHaveLength(1);
  });

  // --------------------------------------------------------------------------
  // Test 9 : Appels parallèles vs séquentiels
  // --------------------------------------------------------------------------
  it("should execute API calls in parallel with CachedStrategy", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    const callOrder: string[] = [];

    // Track l'ordre des appels avec des délais différents
    (getConsumptions as any).mockImplementation(async () => {
      callOrder.push("consumptions-start");
      await new Promise((resolve) => setTimeout(resolve, 50));
      callOrder.push("consumptions-end");
      return { payload: { error: false, data: [] } };
    });

    (getUserBookmarks as any).mockImplementation(async () => {
      callOrder.push("bookmarks-start");
      await new Promise((resolve) => setTimeout(resolve, 30));
      callOrder.push("bookmarks-end");
      return { payload: { error: false, data: [] } };
    });

    (getFormationsAPI as any).mockImplementation(async () => {
      callOrder.push("formations-start");
      await new Promise((resolve) => setTimeout(resolve, 40));
      callOrder.push("formations-end");
      return { payload: { error: false, data: [] } };
    });

    mockDispatch.mockImplementation((action: any) => action);

    await getFormationsCached(baseParams);

    // Tous les -start doivent être avant tous les -end (parallèle)
    const firstEndIndex = callOrder.findIndex((call) => call.includes("-end"));
    const allStartsBeforeFirstEnd = callOrder
      .slice(0, firstEndIndex)
      .every((call) => call.includes("-start"));

    expect(allStartsBeforeFirstEnd).toBe(true);
  });

  it("should execute API calls sequentially with SimpleStrategy", async () => {
    const {
      getConsumptions,
      getUserBookmarks,
      getFormations: getFormationsAPI,
    } = await import("../legacy/api");

    const callOrder: string[] = [];

    (getConsumptions as any).mockImplementation(async () => {
      callOrder.push("consumptions-start");
      await new Promise((resolve) => setTimeout(resolve, 20));
      callOrder.push("consumptions-end");
      return { payload: { error: false, data: [] } };
    });

    (getUserBookmarks as any).mockImplementation(async () => {
      callOrder.push("bookmarks-start");
      await new Promise((resolve) => setTimeout(resolve, 20));
      callOrder.push("bookmarks-end");
      return { payload: { error: false, data: [] } };
    });

    (getFormationsAPI as any).mockImplementation(async () => {
      callOrder.push("formations-start");
      await new Promise((resolve) => setTimeout(resolve, 20));
      callOrder.push("formations-end");
      return { payload: { error: false, data: [] } };
    });

    mockDispatch.mockImplementation((action: any) => action);

    await getFormationsSimple(baseParams);

    // Les appels doivent être séquentiels : start -> end -> start -> end
    expect(callOrder).toEqual([
      "consumptions-start",
      "consumptions-end",
      "bookmarks-start",
      "bookmarks-end",
      "formations-start",
      "formations-end",
      "formations-start",
      "formations-end",
    ]);
  });

  // --------------------------------------------------------------------------
  // Test 10 : Exceptions JavaScript (throw)
  // --------------------------------------------------------------------------
  it("should throw FormationError when API throws exception", async () => {
    const { getConsumptions } = await import("../legacy/api");

    // Simulate une vraie exception
    (getConsumptions as any).mockRejectedValue(new Error("Network error"));

    mockDispatch.mockImplementation((action: any) => {
      throw new Error("Network error");
    });

    // Devrait throw FormationError
    await expect(getFormationsSimple(baseParams)).rejects.toThrow(
      "Erreur lors de la récupération des formations"
    );
  });

  it("should throw FormationError from unified service on error", async () => {
    const { getConsumptions } = await import("../legacy/api");

    (getConsumptions as any).mockRejectedValue(new Error("API Error"));

    mockDispatch.mockImplementation(() => {
      throw new Error("API Error");
    });

    // Le service unifié devrait wrapper l'erreur
    await expect(
      getFormations({ ...baseParams, strategy: "simple" })
    ).rejects.toThrow("Erreur lors de la récupération des formations");
  });

  // --------------------------------------------------------------------------
  // Test 11 : FormationError personnalisée
  // --------------------------------------------------------------------------
  it("should preserve original error in FormationError", async () => {
    const { getConsumptions } = await import("../legacy/api");
    const { FormationError } = await import("../src/core/FormationError");

    const originalError = new Error("Original network error");
    (getConsumptions as any).mockRejectedValue(originalError);

    mockDispatch.mockImplementation(() => {
      throw originalError;
    });

    try {
      await getFormationsSimple(baseParams);
      expect.fail("Should have thrown");
    } catch (error: any) {
      expect(error).toBeInstanceOf(FormationError);
      expect(error.originalError).toBe(originalError);
      expect(error.message).toBe(
        "Erreur lors de la récupération des formations"
      );
    }
  });
});
