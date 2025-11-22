import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RedisService } from './redis/redis.service';

describe('AppController', () => {
  let appController: AppController;

  // Mock RedisService
  const mockRedisService = {
    executePipeline: jest.fn().mockResolvedValue([]),
    executeLuaScript: jest.fn().mockResolvedValue(null),
    getOrSet: jest.fn().mockResolvedValue({ data: 'test' }),
    saveHash: jest.fn().mockResolvedValue(1),
    getHash: jest.fn().mockResolvedValue({}),
    scanIterator: jest.fn(),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('testPipeline', () => {
    it('should execute pipeline and return execution time', async () => {
      const result = await appController.testPipeline({ count: 10 });

      expect(result).toHaveProperty('time');
      expect(result).toHaveProperty('message');
      expect(result.message).toContain('Executed 10 commands');
      expect(mockRedisService.executePipeline).toHaveBeenCalled();
    });
  });

  describe('testCache', () => {
    it('should return cached or fetched data', async () => {
      const result = await appController.testCache('testKey');

      expect(result).toBeDefined();
      expect(mockRedisService.getOrSet).toHaveBeenCalledWith(
        'testKey',
        expect.any(Function),
        10,
      );
    });
  });

  describe('testHash', () => {
    it('should save hash and return confirmation', async () => {
      const result = await appController.testHash({
        key: 'user:1',
        data: { name: 'Alice' },
      });

      expect(result).toEqual({ message: 'Saved hash' });
      expect(mockRedisService.saveHash).toHaveBeenCalledWith('user:1', {
        name: 'Alice',
      });
    });
  });
});
