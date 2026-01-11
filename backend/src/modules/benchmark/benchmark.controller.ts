import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Track } from '../../entities/track.entity';
import { SeederService } from './seeder.service';

@Controller('benchmark')
export class BenchmarkController {
  constructor(
    @InjectRepository(Track) private trackRepo: Repository<Track>,
    private seederService: SeederService,
  ) {}

  // 1. API Kích hoạt tạo dữ liệu
  @Get('seed')
  seed() {
    this.seederService.seedDatabase();
    return {
      message: 'Đã bắt đầu tiến trình tạo 1 triệu bản ghi...',
      check_progress_url: '/benchmark/progress',
    };
  }

  // 2. API Xem tiến độ
  @Get('progress')
  getProgress() {
    return this.seederService.status;
  }

  // 3. API SO SÁNH HIỆU SUẤT (DEMO CHÍNH)
  @Get('compare')
  async comparePerformance(@Query('keyword') keyword: string) {
    if (!keyword) return { message: 'Hãy nhập ?keyword=... (VD: love)' };

    // Case 1: Không dùng Index (Full Table Scan)
    // LIKE '%xxx%' bắt buộc DB phải quét từng dòng
    const slowQuery = `SELECT * FROM tracks WHERE title LIKE '%${keyword}%' LIMIT 100`;
    const slowResult = await this.measureQuery(slowQuery);

    // Case 2: Có thể dùng Index (Index Seek/Scan)
    // LIKE 'xxx%' tận dụng được B-Tree Index (nếu cột title đã đánh index)
    const fastQuery = `SELECT * FROM tracks WHERE title LIKE '${keyword}%' LIMIT 100`;
    const fastResult = await this.measureQuery(fastQuery);

    return {
      test_info: {
        keyword: keyword,
        total_records: await this.trackRepo.count(),
        note: 'So sánh tốc độ tìm kiếm giữa LIKE %...% (Slow) và LIKE ...% (Fast)',
      },
      results: [
        {
          type: 'NO INDEX (Slow)',
          sql: slowQuery,
          time_ms: slowResult.time,
          rows: slowResult.count,
        },
        {
          type: 'WITH INDEX (Fast)',
          sql: fastQuery,
          time_ms: fastResult.time,
          rows: fastResult.count,
        },
      ],
      // Tính toán độ chênh lệch
      performance_gain:
        slowResult.time > fastResult.time
          ? `Nhanh hơn ${(slowResult.time / fastResult.time).toFixed(1)} lần`
          : 'Chưa rõ rệt (Cần nhiều dữ liệu hơn hoặc kiểm tra Index)',
    };
  }

  // Hàm đo thời gian thực thi
  private async measureQuery(query: string) {
    const start = performance.now();
    const data = await this.trackRepo.query(query); // Thực thi query thô
    const end = performance.now();
    return {
      time: parseFloat((end - start).toFixed(2)),
      count: data.length,
    };
  }
}
