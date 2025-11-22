import { Injectable, Inject } from '@nestjs/common';
import Redis, { Pipeline } from 'ioredis';

@Injectable()
export class RedisService {
  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  // Optimization 1: Pipelining
  // Reduces RTT (Round Trip Time) by sending multiple commands in a single batch.
  async executePipeline(commands: { method: string; args: any[] }[]) {
    const pipeline = this.redis.pipeline();
    commands.forEach((cmd) => {
      // @ts-ignore
      pipeline[cmd.method](...cmd.args);
    });
    return pipeline.exec();
  }

  // Optimization 2: Lua Scripting
  // Atomic execution of complex logic on the server side.
  // Reduces network overhead and ensures atomicity.
  async executeLuaScript(
    script: string,
    keys: string[],
    args: (string | number)[],
  ) {
    return this.redis.eval(script, keys.length, ...keys, ...args);
  }

  // Optimization 3: Smart Caching (Stale-While-Revalidate pattern simplified)
  // Prevents cache stampedes by using a probabilistic early expiration or locking.
  // Here we implement a simple get-or-set with TTL.
  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number,
  ): Promise<T> {
    const cached = await this.redis.get(key);
    if (cached) {
      return JSON.parse(cached);
    }

    const value = await fetcher();
    await this.redis.set(key, JSON.stringify(value), 'EX', ttl);
    return value;
  }

  // Optimization 4: Hash Structures
  // Storing objects as Hashes is often more memory efficient than JSON strings for partial updates.
  async saveHash(key: string, data: Record<string, any>) {
    // Flatten object if needed, for simplicity assuming flat object
    return this.redis.hset(key, data);
  }

  async getHash(key: string) {
    return this.redis.hgetall(key);
  }

  // Optimization 5: Scan Iterator
  // Safely iterate over keys without blocking the server like `KEYS *` does.
  async *scanIterator(match: string, count: number = 100) {
    let cursor = '0';
    do {
      const [newCursor, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        match,
        'COUNT',
        count,
      );
      cursor = newCursor;
      for (const key of keys) {
        yield key;
      }
    } while (cursor !== '0');
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }
}
