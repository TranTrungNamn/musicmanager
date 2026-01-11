import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Track } from './entities/track.entity';
import { SeederService } from './seeder.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Benchmark - Educational Demo')
@Controller('benchmark')
export class BenchmarkController {
  constructor(
    @InjectRepository(Track) private trackRepo: Repository<Track>,
    private seederService: SeederService,
  ) {}

  // --- 1. & 2. CÁC API VỀ SEED DATA GIỮ NGUYÊN NHƯ CŨ ---
  @ApiOperation({ summary: '1. Kích hoạt tạo dữ liệu (Chạy ngầm)' })
  @Get('seed-data')
  async seed() {
    console.log('\n\n[CONTROLLER] Trigger Seed Data...');
    if (this.seederService.status.isRunning) {
      return { message: 'Tiến trình đang chạy. Gọi API /progress để xem.' };
    }
    this.seederService.seedDatabase();
    return {
      message: 'Đã kích hoạt! Theo dõi log tại terminal hoặc API /progress',
      startTime: new Date().toISOString(),
    };
  }

  @ApiOperation({ summary: '2. Kiểm tra tiến độ' })
  @Get('progress')
  async getProgress() {
    return this.seederService.status;
  }

  // --- 3. API MỚI: SO SÁNH HIỆU SUẤT (TRỌNG TÂM) ---
  @ApiOperation({
    summary:
      '3. So sánh hiệu suất: Không Index (Contains) vs Có Index (Starts With)',
    description:
      'Chạy song song 2 query để thấy sự chênh lệch tốc độ khi dữ liệu lớn.',
  })
  @Get('compare-performance')
  async comparePerformance(@Query('keyword') keyword: string) {
    if (!keyword)
      return { message: 'Vui lòng nhập keyword (VD: love, blue...)' };

    // --- CASE A: SLOW SEARCH (Tìm "chứa" - %keyword%) ---
    // Loại tìm kiếm này thường KHÔNG dùng được B-Tree Index hiệu quả
    const slowQueryValues = {
      type: 'SLOW (Full Scan)',
      description: 'LIKE %keyword% - Quét toàn bộ bảng',
      sql: `SELECT * FROM tracks WHERE title LIKE '%${keyword}%' LIMIT 100`,
    };
    const slowResult = await this.measureQuery(slowQueryValues.sql);

    // --- CASE B: FAST SEARCH (Tìm "bắt đầu" - keyword%) ---
    // Loại tìm kiếm này SẼ dùng Index (nếu cột title đã được Index)
    const fastQueryValues = {
      type: 'FAST (Index Seek)',
      description: 'LIKE keyword% - Tận dụng Index',
      sql: `SELECT * FROM tracks WHERE title LIKE '${keyword}%' LIMIT 100`,
    };
    const fastResult = await this.measureQuery(fastQueryValues.sql);

    // --- TỔNG HỢP BÁO CÁO ---
    return {
      metadata: {
        keyword_used: keyword,
        total_tracks_in_db: await this.trackRepo.count(),
        note: 'Để thấy sự khác biệt, DB cần có > 100.000 dòng và cột Title phải có Index.',
      },
      comparison: [
        {
          scenario: slowQueryValues.type,
          details: slowQueryValues.description,
          execution_time: `${slowResult.time} ms`,
          items_found: slowResult.count,
          raw_sql: slowQueryValues.sql,
          query_plan: slowResult.plan, // Trả về Plan để học tập
        },
        {
          scenario: fastQueryValues.type,
          details: fastQueryValues.description,
          execution_time: `${fastResult.time} ms`, // Kỳ vọng thấp hơn nhiều
          items_found: fastResult.count,
          raw_sql: fastQueryValues.sql,
          query_plan: fastResult.plan,
        },
      ],
      conclusion:
        slowResult.time > fastResult.time
          ? `Index Search nhanh hơn gấp ${(slowResult.time / fastResult.time).toFixed(1)} lần.`
          : 'Chưa thấy sự khác biệt rõ rệt (kiểm tra lại lượng dữ liệu hoặc Index).',
    };
  }

  // Hàm helper để đo đạc
  private async measureQuery(query: string) {
    const start = performance.now();

    // 1. Thực thi lấy dữ liệu thật
    const data = await this.trackRepo.query(query);

    const end = performance.now();
    const duration = end - start;

    // 2. Lấy Query Plan (Postgres dùng EXPLAIN ANALYZE)
    // Lưu ý: EXPLAIN ANALYZE sẽ thực thi query thêm 1 lần nữa để đo thực tế
    let plan: any = [];
    try {
      plan = await this.trackRepo.query(`EXPLAIN ANALYZE ${query}`);
    } catch (e) {
      plan = ['Không thể lấy Query Plan (DB không hỗ trợ hoặc lỗi cú pháp)'];
    }

    return {
      time: parseFloat(duration.toFixed(2)),
      count: data.length,
      plan: plan,
    };
  }
}
