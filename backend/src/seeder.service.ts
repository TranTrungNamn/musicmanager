import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Track } from './entities/track.entity';
import { Album } from './entities/album.entity';
import { Artist } from './entities/artist.entity';
import { faker } from '@faker-js/faker';

// Interface để định nghĩa trạng thái
export interface SeedStatus {
  isRunning: boolean;
  currentCount: number;
  totalTarget: number;
  percent: string;
  message: string;
}

@Injectable()
export class SeederService {
  // 1. Biến lưu trạng thái (Public để Controller đọc được)
  public status: SeedStatus = {
    isRunning: false,
    currentCount: 0,
    totalTarget: 1000000,
    percent: '0%',
    message: 'Chưa bắt đầu',
  };

  constructor(
    @InjectRepository(Artist) private artistRepo: Repository<Artist>,
    @InjectRepository(Album) private albumRepo: Repository<Album>,
    @InjectRepository(Track) private trackRepo: Repository<Track>,
  ) {}

  async seedDatabase() {
    if (this.status.isRunning) return; // Chặn nếu đang chạy

    // Reset trạng thái
    this.status = {
      isRunning: true,
      currentCount: 0,
      totalTarget: 1000000,
      percent: '0%',
      message: 'Đang khởi tạo Artist & Album...',
    };

    console.time('Total Seeding Time');

    try {
      // --- Giai đoạn 1: Artist & Album (Giữ nguyên) ---
      const artists: Partial<Artist>[] = [];
      for (let i = 0; i < 100; i++) {
        artists.push({ name: faker.person.fullName(), picturePath: null });
      }
      const savedArtists = await this.artistRepo.save(artists);

      const albums: Partial<Album>[] = [];
      for (const artist of savedArtists) {
        for (let j = 0; j < 10; j++) {
          albums.push({
            title: faker.music.album(),
            releaseYear: faker.number.int({ min: 1990, max: 2023 }),
            bitDepth: 16,
            sampleRate: 44.1,
            artist: artist,
          });
        }
      }
      const savedAlbums = await this.saveInChunks(this.albumRepo, albums, 500);

      this.status.message = 'Đang tạo Tracks...';

      // --- Giai đoạn 2: Tracks ---
      let trackBatch: Partial<Track>[] = [];
      let count = 0;

      for (const album of savedAlbums) {
        for (let k = 0; k < 1000; k++) {
          trackBatch.push({
            title: faker.music.songName(),
            fileName: `song_${count}.flac`,
            relativePath: 'fake/path',
            duration: faker.number.int({ min: 180, max: 300 }),
            album: album,
            bitrate: faker.helpers.arrayElement([320, 900, 1411]),
          });
          count++;
        }

        // Batch Insert mỗi 2000 dòng
        if (trackBatch.length >= 2000) {
          await this.trackRepo.insert(trackBatch);
          trackBatch = [];

          // 2. CẬP NHẬT TIẾN ĐỘ TẠI ĐÂY
          this.updateProgress(count);

          // Log ra terminal để bạn nhìn thấy ở backend
          if (count % 50000 === 0) {
            console.log(
              `[STATUS] Đã tạo ${count} / 1.000.000 tracks (${this.status.percent})`,
            );
          }
        }
      }

      if (trackBatch.length > 0) {
        await this.trackRepo.insert(trackBatch);
        this.updateProgress(count);
      }

      console.log('\n✅ HOÀN TẤT!');
      this.status.message = 'Hoàn tất thành công!';
      this.status.isRunning = false;
    } catch (error) {
      console.error(error);
      this.status.message = `Lỗi: ${error.message}`;
      this.status.isRunning = false;
    } finally {
      console.timeEnd('Total Seeding Time');
    }
  }

  // Hàm phụ cập nhật biến status
  private updateProgress(count: number) {
    const percent = ((count / this.status.totalTarget) * 100).toFixed(1);
    this.status.currentCount = count;
    this.status.percent = `${percent}%`;
    // process.stdout.write giúp ghi đè dòng cũ trên terminal, tạo hiệu ứng loading
    process.stdout.write(`\rLoading: ${percent}% (${count} tracks)`);
  }

  private async saveInChunks(
    repo: Repository<any>,
    entities: any[],
    chunkSize: number,
  ) {
    const results: any[] = [];
    for (let i = 0; i < entities.length; i += chunkSize) {
      const chunk = entities.slice(i, i + chunkSize);
      const saved = await repo.save(chunk);
      results.push(...saved);
    }
    return results;
  }
}
