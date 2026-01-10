import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Cấu hình Swagger
  const config = new DocumentBuilder()
    .setTitle('CSDL Performance Demo')
    .setDescription(
      'Demo so sánh tốc độ tìm kiếm 1 triệu dòng: Có Index vs Không Index',
    )
    .setVersion('1.0')
    .addTag('Benchmark')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  // Đường dẫn truy cập sẽ là /api
  SwaggerModule.setup('api', app, document);

  // 2. Bật CORS để tránh lỗi nếu gọi từ trình duyệt lạ
  app.enableCors();

  // 3. Lắng nghe port 3000 (được map ra 3001 ở docker-compose)
  await app.listen(3000);
}
bootstrap();
