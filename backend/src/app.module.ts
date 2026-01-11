import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BenchmarkModule } from './modules/benchmark/benchmark.module';
import { Artist } from './entities/artist.entity';
import { Album } from './entities/album.entity';
import { Track } from './entities/track.entity';
import { ConfigModule } from '@nestjs/config'; // Thêm dòng này

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL || '. . .',
      entities: [Artist, Album, Track],
      synchronize: true, // Auto tạo bảng cho tiện demo
      logging: false, // Tắt log SQL cho đỡ rối mắt khi seeding
    }),
    BenchmarkModule, // Chỉ nạp module này
  ],
})
export class AppModule {}
