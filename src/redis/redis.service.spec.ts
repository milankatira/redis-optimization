import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from './redis.service';

describe('RedisService', () => {
  let service: RedisService;

  // Mock Redis client
  const mockRedisClient = {
    pipeline: jest.fn().mockReturnValue({
      set: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([]),
    }),
    eval: jest.fn().mockResolvedValue(null),
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    hset: jest.fn().mockResolvedValue(1),
    hgetall: jest.fn().mockResolvedValue({}),
    scan: jest.fn().mockResolvedValue(['0', []]),
    disconnect: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RedisService,
        {
          provide: 'REDIS_CLIENT',
          useValue: mockRedisClient,
        },
      ],
    }).compile();

    service = module.get<RedisService>(RedisService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('executePipeline', () => {
    it('should execute multiple commands in a pipeline', async () => {
      const commands = [
        { method: 'set', args: ['key1', 'value1'] },
        { method: 'set', args: ['key2', 'value2'] },
      ];

      await service.executePipeline(commands);

      expect(mockRedisClient.pipeline).toHaveBeenCalled();
    });
  });

  describe('getOrSet', () => {
    it('should return cached value if exists', async () => {
      const cachedValue = { data: 'cached' };
      mockRedisClient.get.mockResolvedValueOnce(JSON.stringify(cachedValue));

      const result = await service.getOrSet(
        'testKey',
        async () => ({ data: 'fresh' }),
        10,
      );

      expect(result).toEqual(cachedValue);
      expect(mockRedisClient.get).toHaveBeenCalledWith('testKey');
    });

    it('should fetch and cache value if not exists', async () => {
      mockRedisClient.get.mockResolvedValueOnce(null);
      const freshValue = { data: 'fresh' };

      const result = await service.getOrSet(
        'testKey',
        async () => freshValue,
        10,
      );

      expect(result).toEqual(freshValue);
      expect(mockRedisClient.set).toHaveBeenCalledWith(
        'testKey',
        JSON.stringify(freshValue),
        'EX',
        10,
      );
    });
  });

  describe('saveHash and getHash', () => {
    it('should save hash data', async () => {
      const data = { name: 'Alice', role: 'admin' };
      await service.saveHash('user:1', data);

      expect(mockRedisClient.hset).toHaveBeenCalledWith('user:1', data);
    });

    it('should get hash data', async () => {
      const data = { name: 'Alice', role: 'admin' };
      mockRedisClient.hgetall.mockResolvedValueOnce(data);

      const result = await service.getHash('user:1');

      expect(result).toEqual(data);
      expect(mockRedisClient.hgetall).toHaveBeenCalledWith('user:1');
    });
  });
});
