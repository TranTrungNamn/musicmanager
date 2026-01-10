import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BenchmarkController } from './benchmark.controller';
import { SeederService } from './seeder.service';
import { Artist } from './entities/artist.entity';
import { Album } from './entities/album.entity';
import { Track } from './entities/track.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      // Đảm bảo DATABASE_URL trong .env hoặc docker-compose đúng
      url:
        process.env.DATABASE_URL || 'postgres://user:pass@localhost:5432/mydb',
      entities: [Artist, Album, Track],
      synchronize: true, // Tự động tạo bảng (chỉ dùng cho dev/demo)
      ssl: {
        rejectUnauthorized: false,
      },
    }),
    TypeOrmModule.forFeature([Artist, Album, Track]),
  ],
  controllers: [BenchmarkController], // Chỉ nạp controller demo
  providers: [SeederService], // Chỉ nạp service tạo dữ liệu giả
})
export class AppModule {}
