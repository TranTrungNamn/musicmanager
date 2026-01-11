import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { faker } from '@faker-js/faker';
import { Track } from '../../entities/track.entity';
import { Album } from '../../entities/album.entity';
import { Artist } from '../../entities/artist.entity';

export interface SeedStatus {
  isRunning: boolean;
  currentCount: number;
  totalTarget: number;
  percent: string;
  message: string;
}

@Injectable()
export class SeederService {
  public status: SeedStatus = {
    isRunning: false,
    currentCount: 0,
    totalTarget: 1000000,
    percent: '0%',
    message: 'Sẵn sàng',
  };

  constructor(
    @InjectRepository(Artist) private artistRepo: Repository<Artist>,
    @InjectRepository(Album) private albumRepo: Repository<Album>,
    @InjectRepository(Track) private trackRepo: Repository<Track>,
  ) {}

  async seedDatabase() {
    if (this.status.isRunning) return;

    this.resetStatus();
    console.time('SeedingTime');

    try {
      // B1: Tạo Artist & Album giả (Dữ liệu nền)
      const albums = await this.seedArtistsAndAlbums();

      this.status.message = 'Đang tạo hàng triệu Tracks...';

      // B2: Tạo Track giả (Dữ liệu chính để test hiệu suất)
      await this.seedTracks(albums);

      this.completeStatus();
    } catch (error) {
      this.status.isRunning = false;
      this.status.message = `Lỗi: ${error.message}`;
      console.error(error);
    } finally {
      console.timeEnd('SeedingTime');
    }
  }

  // --- Các hàm Logic tách nhỏ (Private) ---

  private resetStatus() {
    this.status = {
      isRunning: true,
      currentCount: 0,
      totalTarget: 1000000,
      percent: '0%',
      message: 'Đang khởi tạo cấu trúc Artist/Album...',
    };
  }

  private completeStatus() {
    this.status.isRunning = false;
    this.status.message = 'Hoàn tất Seeding!';
    this.status.percent = '100%';
    console.log('\n✅ SEEDING HOÀN TẤT!');
  }

  private async seedArtistsAndAlbums() {
    // Tạo 100 Artists
    const artists = Array.from({ length: 100 }).map(() => ({
      name: faker.person.fullName(),
    }));
    const savedArtists = await this.artistRepo.save(artists);

    // Tạo Album cho mỗi Artist
    const albums: Partial<Album>[] = [];
    for (const artist of savedArtists) {
      for (let j = 0; j < 10; j++) {
        albums.push({
          title: faker.music.album(),
          releaseYear: faker.number.int({ min: 1990, max: 2023 }),
          artist: artist,
          // Các trường phụ có thể để default hoặc random
          bitDepth: 16,
          sampleRate: 44.1,
        });
      }
    }
    // Lưu chunk để tránh quá tải
    return await this.saveInChunks(this.albumRepo, albums, 500);
  }

  private async seedTracks(albums: any[]) {
    let trackBatch: Partial<Track>[] = [];
    let count = 0;

    // Lặp để tạo đủ số lượng track mong muốn
    // Mẹo: Lặp lại albums nhiều lần nếu cần để đủ 1 triệu dòng
    while (count < this.status.totalTarget) {
      const randomAlbum = albums[Math.floor(Math.random() * albums.length)];

      trackBatch.push({
        title: faker.music.songName(),
        fileName: `song_${count}.flac`,
        relativePath: 'fake/path',
        duration: faker.number.int({ min: 180, max: 300 }),
        album: randomAlbum,
      });

      count++;

      // Batch Insert mỗi 2000 dòng
      if (trackBatch.length >= 2000) {
        await this.trackRepo.insert(trackBatch);
        trackBatch = [];
        this.updateProgress(count);
      }
    }

    // Insert nốt số lẻ còn lại
    if (trackBatch.length > 0) {
      await this.trackRepo.insert(trackBatch);
      this.updateProgress(count);
    }
  }

  private updateProgress(count: number) {
    const percent = ((count / this.status.totalTarget) * 100).toFixed(1);
    this.status.currentCount = count;
    this.status.percent = `${percent}%`;
    if (count % 50000 === 0) {
      console.log(`[SEEDING] ${percent}% (${count} tracks)`);
    }
  }

  private async saveInChunks(
    repo: Repository<any>,
    entities: any[],
    chunkSize: number,
  ) {
    const results = [];
    for (let i = 0; i < entities.length; i += chunkSize) {
      const chunk = entities.slice(i, i + chunkSize);
      results.push(...(await repo.save(chunk)));
    }
    return results;
  }
}
