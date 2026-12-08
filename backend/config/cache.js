import NodeCache from 'node-cache';

// Shared in-memory cache with 60-second TTL
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

export const HUBS_CACHE_KEY = 'hubs:all';

export default cache;
