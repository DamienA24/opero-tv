interface PrefetchCache {
  [key: string]: {
    data: any;
    timestamp: number;
    expiry: number;
  };
}
export class PrefetchService {
  private static instance: PrefetchService;
  private cache: PrefetchCache = {};
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  static getInstance(): PrefetchService {
    if (!PrefetchService.instance) {
      PrefetchService.instance = new PrefetchService();
    }
    return PrefetchService.instance;
  }
  private getCacheKey(type: string, params: Record<string, any>): string {
    return `${type}_${JSON.stringify(params)}`;
  }
  setCache(type: string, params: Record<string, any>, data: any): void {
    const key = this.getCacheKey(type, params);
    this.cache[key] = {
      data,
      timestamp: Date.now(),
      expiry: this.CACHE_DURATION,
    };
  }
  getFromCache(type: string, params: Record<string, any>): any | null {
    const key = this.getCacheKey(type, params);

    const cached = this.cache[key];
    if (!cached) return null;
    if (Date.now() > cached.timestamp + cached.expiry) return null;
    return cached.data;
  }
  async getOrPrefetch(
    type: string,
    params: Record<string, any>,
    fetcher: () => Promise<any>
  ): Promise<any> {
    const cached = this.getFromCache(type, params);
    if (cached) return cached;
    const result = await fetcher();
    this.setCache(type, params, result);
    return result;
  }
}
