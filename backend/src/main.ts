// backend/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Cấu hình Swagger
  const config = new DocumentBuilder()
    .setTitle('CSDL Performance Demo')
    .setDescription('Demo so sánh tốc độ tìm kiếm: Có Index vs Không Index')
    .setVersion('1.0')
    .addTag('Benchmark')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  // 2. [QUAN TRỌNG] Cấu hình CORS chặt chẽ hơn để Next.js gọi được
  app.enableCors({
    origin: '*', // Trong môi trường dev, cho phép tất cả (hoặc để 'http://localhost:3000')
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // 3. [QUAN TRỌNG] Lắng nghe 0.0.0.0 để Docker map được port ra ngoài
  // Nếu chỉ để app.listen(3000) một số OS/Node version sẽ bind vào 127.0.0.1 gây lỗi ERR_EMPTY_RESPONSE
  await app.listen(3000, '0.0.0.0');

  console.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
