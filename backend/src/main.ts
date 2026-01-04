// backend/src/main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Thêm dòng này
  app.enableCORS({
    origin: 'http://localhost:4000', // Port của Front-end (Next.js thường là 3000)
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  await app.listen(3000); // Đảm bảo không trùng port với frontend
}
bootstrap();
