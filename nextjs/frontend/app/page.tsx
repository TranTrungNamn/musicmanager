// frontend/app/page.tsx
"use client";
import { useEffect, useState } from "react";

export default function Home() {
  const [message, setMessage] = useState("Đang kết nối API...");

  useEffect(() => {
    fetch("http://localhost:3001/music/scanner") // URL của Backend
      .then((res) => res.json())
      .then((data) => setMessage("Kết nối Backend thành công!"))
      .catch((err) => setMessage("Lỗi kết nối: " + err.message));
  }, []);

  return (
    <main className="p-24">
      <h1 className="text-2xl font-bold">{message}</h1>
    </main>
  );
}
