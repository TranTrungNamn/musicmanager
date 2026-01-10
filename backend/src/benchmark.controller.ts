import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Track } from './entities/track.entity';
import { SeederService } from './seeder.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Benchmark')
@Controller('benchmark')
export class BenchmarkController {
  constructor(
    @InjectRepository(Track) private trackRepo: Repository<Track>,
    private seederService: SeederService,
  ) {}

  @ApiOperation({ summary: '1. Kích hoạt tạo dữ liệu (Chạy ngầm)' })
  @Get('seed-data')
  async seed() {
    // 1. Log ngay khi bấm nút
    console.log('\n\n'); // Xuống dòng cho thoáng
    console.log('[CONTROLLER] Đã nhận tín hiệu kích hoạt SEED DATA!');

    if (this.seederService.status.isRunning) {
      console.log('⚠️  Tiến trình đang chạy rồi, không kích hoạt lại.');
      return {
        message: 'Tiến trình đang chạy rồi. Hãy gọi API /progress để xem.',
      };
    }

    // Gọi hàm chạy ngầm
    this.seederService.seedDatabase();

    return {
      message: 'Đã kích hoạt tiến trình! Hãy xem Terminal để thấy log.',
      startTime: new Date().toISOString(),
    };
  }

  // --- API MỚI: KIỂM TRA TIẾN ĐỘ ---
  @ApiOperation({ summary: '2. Kiểm tra tiến độ (Gọi liên tục)' })
  @Get('progress')
  async getProgress() {
    return this.seederService.status;
  }

  @ApiOperation({ summary: '3. Tìm kiếm bài hát' })
  @Get('search')
  async search(@Query('keyword') keyword: string) {
    // ... (Giữ nguyên code cũ của phần search)
    if (!keyword) return { message: 'Vui lòng nhập keyword' };
    const start = performance.now();
    const result = await this.trackRepo
      .createQueryBuilder('track')
      .where('track.title LIKE :keyword', { keyword: `${keyword}%` })
      .take(100)
      .getMany();
    const end = performance.now();
    return {
      message: `Tìm thấy ${result.length} kết quả`,
      executionTime: `${(end - start).toFixed(2)} ms`,
      keywordUsed: keyword,
    };
  }

  @ApiOperation({ summary: '4. Giải thích (Explain)' })
  @Get('explain')
  async explain(@Query('keyword') keyword: string) {
    // ... (Giữ nguyên code cũ)
    const query = `EXPLAIN ANALYZE SELECT * FROM tracks WHERE title LIKE '%${keyword}%' LIMIT 100`;
    return await this.trackRepo.query(query);
  }
}
