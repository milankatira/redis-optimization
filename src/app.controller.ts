import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { AppService } from './app.service';
import { RedisService } from './redis/redis.service';

@ApiTags('redis')
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly redisService: RedisService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiResponse({ status: 200, description: 'Returns hello message' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('pipeline')
  @ApiOperation({
    summary: 'Test Redis Pipelining',
    description:
      'Demonstrates the performance benefit of batching multiple Redis commands into a single network round-trip. Pipelining reduces RTT (Round Trip Time) overhead significantly.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        count: {
          type: 'number',
          example: 1000,
          description: 'Number of SET commands to execute in pipeline',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Returns execution time and confirmation message',
    schema: {
      type: 'object',
      properties: {
        time: { type: 'number', example: 45 },
        message: { type: 'string', example: 'Executed 1000 commands' },
      },
    },
  })
  async testPipeline(@Body() body: { count: number }) {
    const commands = [];
    for (let i = 0; i < body.count; i++) {
      commands.push({ method: 'set', args: [`key:${i}`, `value:${i}`] });
    }
    const start = Date.now();
    await this.redisService.executePipeline(commands);
    return {
      time: Date.now() - start,
      message: `Executed ${body.count} commands`,
    };
  }

  @Get('cache')
  @ApiOperation({
    summary: 'Test Smart Caching',
    description:
      'Demonstrates the getOrSet pattern for cache-aside strategy. On cache miss, fetches from "database" (simulated 1s delay) and stores in Redis with TTL. Prevents cache stampedes.',
  })
  @ApiQuery({
    name: 'key',
    required: true,
    type: String,
    example: 'mydata',
    description: 'Cache key to fetch or set',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns cached or freshly fetched data',
    schema: {
      type: 'object',
      properties: {
        data: { type: 'string', example: 'Fetched from DB' },
        timestamp: { type: 'number', example: 1700000000000 },
      },
    },
  })
  async testCache(@Query('key') key: string) {
    return this.redisService.getOrSet(
      key,
      async () => {
        // Simulate slow DB call
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return { data: 'Fetched from DB', timestamp: Date.now() };
      },
      10, // 10 seconds TTL
    );
  }

  @Post('hash')
  @ApiOperation({
    summary: 'Test Redis Hash Storage',
    description:
      'Demonstrates storing objects as Redis Hashes instead of JSON strings. Hashes are more memory-efficient and allow partial field updates without deserializing the entire object.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        key: {
          type: 'string',
          example: 'user:100',
          description: 'Redis hash key',
        },
        data: {
          type: 'object',
          example: { name: 'Alice', role: 'admin', age: 30 },
          description: 'Object to store as hash fields',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Confirmation that hash was saved',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Saved hash' },
      },
    },
  })
  async testHash(@Body() body: { key: string; data: any }) {
    await this.redisService.saveHash(body.key, body.data);
    return { message: 'Saved hash' };
  }
}
