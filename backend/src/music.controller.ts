import {
  Controller,
  Get,
  Param,
  Res,
  NotFoundException,
  Req,
} from '@nestjs/common'; // [Thêm Req]
import { ScannerService } from './scanner.service';
import * as express from 'express';
import { join } from 'path';
import * as fs from 'fs';

// const BASE_URL = process.env.PUBLIC_URL || 'http://localhost:3001';

const LIBRARY_PATH = '/usr/src/app/library';

@Controller('music')
export class MusicController {
  constructor(private readonly scannerService: ScannerService) {}

  // Hàm hỗ trợ lấy Base URL động
  private getBaseUrl(req: express.Request): string {
    // Cloudflare Tunnel sẽ gửi header 'x-forwarded-host' chứa tên miền thật
    const host = req.headers['x-forwarded-host'] || req.get('host');
    // Cloudflare luôn là https, nhưng kết nối vào docker là http, cần lấy protocol gốc
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    return `${protocol}://${host}`;
  }

  // 1. Quét thư viện
  @Get('scan')
  async scan() {
    return await this.scannerService.scanLibrary();
  }

  // 2. Lấy danh sách nghệ sĩ [Cần sửa]
  @Get('artists')
  async getArtists(@Req() req: express.Request) {
    // Thêm @Req()
    const baseUrl = this.getBaseUrl(req); // Lấy URL động
    const artists = await this.scannerService.getAllArtists();
    return artists.map((artist) => ({
      id: artist.id,
      name: artist.name,
      pictureUrl: artist.picturePath
        ? `${baseUrl}/music/artist-pic/${encodeURIComponent(artist.name)}`
        : null,
    }));
  }

  // 3. Trả về file ảnh nghệ sĩ (Giữ nguyên)
  @Get('artist-pic/:artistName')
  getArtistPicture(
    @Param('artistName') name: string,
    @Res() res: express.Response,
  ) {
    const path = join(LIBRARY_PATH, name, 'artist.jpg');
    if (fs.existsSync(path)) {
      return res.sendFile(path);
    }
    throw new NotFoundException('Không tìm thấy ảnh nghệ sĩ');
  }

  // 4. Lấy danh sách Album của một nghệ sĩ [Cần sửa]
  @Get('artist/:id/albums')
  async getArtistAlbums(@Param('id') id: string, @Req() req: express.Request) {
    // Thêm @Req()
    const baseUrl = this.getBaseUrl(req); // Lấy URL động
    const albums = await this.scannerService.getAlbumsByArtist(id);
    return albums.map((album) => ({
      id: album.id,
      title: album.title,
      year: album.releaseYear,
      coverUrl: `${baseUrl}/music/album-cover/${album.id}`,
    }));
  }

  // 5. Trả về file ảnh bìa Album (Giữ nguyên)
  @Get('album-cover/:albumId')
  async getAlbumCover(
    @Param('albumId') id: string,
    @Res() res: express.Response,
  ) {
    const album = await this.scannerService.getAlbumById(id);
    if (!album || !album.coverPath) {
      throw new NotFoundException('Không tìm thấy thông tin album');
    }
    const path = join(LIBRARY_PATH, album.coverPath);
    if (fs.existsSync(path)) {
      return res.sendFile(path);
    }
    throw new NotFoundException('File ảnh bìa không tồn tại');
  }

  // 6. Lấy danh sách bài hát trong một Album [QUAN TRỌNG NHẤT - Cần sửa]
  @Get('album/:id/tracks')
  async getAlbumTracks(@Param('id') id: string, @Req() req: express.Request) {
    // Thêm @Req()
    const baseUrl = this.getBaseUrl(req); // Lấy URL động
    const tracks = await this.scannerService.getTracksByAlbum(id);
    return tracks.map((track) => ({
      id: track.id,
      title: track.title,
      fileName: track.fileName,
      duration: track.duration,
      // URL stream giờ sẽ theo đúng domain người dùng đang truy cập
      streamUrl: `${baseUrl}/music/stream/${track.id}`,
    }));
  }

  // 7. Stream nhạc FLAC (Giữ nguyên)
  @Get('stream/:trackId')
  async streamTrack(
    @Param('trackId') id: string,
    @Res() res: express.Response,
  ) {
    const track = await this.scannerService.getTrackById(id);
    if (!track) {
      throw new NotFoundException('Không tìm thấy bài hát trong DB');
    }

    const path = join(LIBRARY_PATH, track.relativePath);
    if (!fs.existsSync(path)) {
      throw new NotFoundException('File nhạc không tồn tại trên ổ đĩa');
    }

    const stat = fs.statSync(path);
    res.writeHead(200, {
      'Content-Type': 'audio/flac',
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
    });

    const readStream = fs.createReadStream(path);
    readStream.pipe(res);
  }
}
