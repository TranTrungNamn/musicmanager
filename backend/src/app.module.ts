import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MusicController } from './music.controller'; //
import { ScannerService } from './scanner.service'; //
import { Artist } from './entities/artist.entity'; //
import { Album } from './entities/album.entity'; //
import { Track } from './entities/track.entity'; //

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      // Sử dụng 'url' thay vì host, port, username, password riêng lẻ
      url:
        process.env.DATABASE_URL || 'postgres://user:pass@localhost:5432/mydb',
      entities: [Artist, Album, Track],
      synchronize: true,
      ssl: {
        rejectUnauthorized: false, // BẮT BUỘC: Cho phép kết nối SSL đến Neon
      },
    }),
    TypeOrmModule.forFeature([Artist, Album, Track]),
  ],
  controllers: [AppController, MusicController],
  providers: [AppService, ScannerService],
})
export class AppModule {}
