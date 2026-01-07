"use client";
import { useEffect, useState, useRef } from "react";

// --- 1. ĐỊNH NGHĨA CÁC KIỂU DỮ LIỆU (TYPES) ---
interface Artist {
  id: string;
  name: string;
  pictureUrl: string | null;
}

interface Album {
  id: string;
  title: string;
  year: number;
  coverUrl: string;
}

interface Track {
  id: string;
  title: string;
  fileName: string;
  duration: number;
  streamUrl: string;
}

// Cấu hình URL Backend (Hardcode localhost:3001 cho môi trường dev)
const API_URL = "http://localhost:3001";

export default function Home() {
  // --- 2. QUẢN LÝ TRẠNG THÁI (STATE) ---
  const [view, setView] = useState<"artists" | "albums" | "tracks">("artists");

  // Dữ liệu danh sách
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);

  // Dữ liệu đang chọn
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);

  // Trình phát nhạc
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // --- 3. GỌI API ---

  // Khi tải trang: Lấy danh sách nghệ sĩ
  useEffect(() => {
    fetchArtists();
  }, []);

  const fetchArtists = () => {
    fetch(`${API_URL}/music/artists`)
      .then((res) => res.json())
      .then((data) => {
        setArtists(data);
        setView("artists");
      })
      .catch((err) => console.error("Lỗi tải Artist:", err));
  };

  const fetchAlbums = (artist: Artist) => {
    setSelectedArtist(artist);
    fetch(`${API_URL}/music/artist/${artist.id}/albums`)
      .then((res) => res.json())
      .then((data) => {
        setAlbums(data);
        setView("albums");
      })
      .catch((err) => console.error("Lỗi tải Album:", err));
  };

  const fetchTracks = (album: Album) => {
    setSelectedAlbum(album);
    fetch(`${API_URL}/music/album/${album.id}/tracks`)
      .then((res) => res.json())
      .then((data) => {
        setTracks(data);
        setView("tracks");
      })
      .catch((err) => console.error("Lỗi tải Track:", err));
  };

  // --- 4. XỬ LÝ PHÁT NHẠC ---
  const playTrack = (track: Track) => {
    setCurrentTrack(track);
    setIsPlaying(true);
  };

  // Tự động phát khi đổi bài
  useEffect(() => {
    if (audioRef.current && currentTrack) {
      audioRef.current.load(); // Load lại source mới
      audioRef.current.play().catch((e) => console.log("Chặn auto-play:", e));
    }
  }, [currentTrack]);

  // Nút Back
  const handleBack = () => {
    if (view === "tracks") setView("albums");
    else if (view === "albums") setView("artists");
  };

  // --- 5. GIAO DIỆN (UI) ---
  return (
    <main className="flex flex-col h-screen bg-gray-900 text-white overflow-hidden">
      {/* HEADER */}
      <header className="p-4 bg-gray-800 shadow-md flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          {view !== "artists" && (
            <button
              onClick={handleBack}
              className="text-sm bg-gray-700 px-3 py-1 rounded hover:bg-gray-600"
            >
              ← Quay lại
            </button>
          )}
          <h1 className="text-xl font-bold text-green-400">Music Manager</h1>
        </div>
        <button
          onClick={() =>
            fetch(`${API_URL}/music/scan`).then(() => fetchArtists())
          }
          className="text-xs bg-blue-600 px-3 py-1 rounded hover:bg-blue-500"
        >
          Rescan Library
        </button>
      </header>

      {/* BODY CONTENT */}
      <div className="flex-1 overflow-y-auto p-6 pb-32">
        {/* VIEW: ARTISTS */}
        {view === "artists" && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {artists.map((artist) => (
              <div
                key={artist.id}
                onClick={() => fetchAlbums(artist)}
                className="cursor-pointer group hover:bg-gray-800 p-4 rounded-lg transition"
              >
                <div className="aspect-square bg-gray-700 rounded-full overflow-hidden mb-3 border-2 border-transparent group-hover:border-green-500">
                  {artist.pictureUrl ? (
                    <img
                      src={artist.pictureUrl}
                      alt={artist.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">
                      🎤
                    </div>
                  )}
                </div>
                <h3 className="text-center font-medium truncate">
                  {artist.name}
                </h3>
              </div>
            ))}
          </div>
        )}

        {/* VIEW: ALBUMS */}
        {view === "albums" && (
          <div>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <span className="text-gray-400">Nghệ sĩ:</span>{" "}
              {selectedArtist?.name}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {albums.map((album) => (
                <div
                  key={album.id}
                  onClick={() => fetchTracks(album)}
                  className="cursor-pointer group hover:bg-gray-800 p-4 rounded-lg transition"
                >
                  <div className="aspect-square bg-gray-700 rounded mb-3 shadow-lg overflow-hidden group-hover:scale-105 transition-transform">
                    {album.coverUrl ? (
                      <img
                        src={album.coverUrl}
                        alt={album.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">
                        💿
                      </div>
                    )}
                  </div>
                  <h3 className="font-bold truncate">{album.title}</h3>
                  <p className="text-sm text-gray-400">{album.year}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW: TRACKS */}
        {view === "tracks" && (
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-6 mb-8 items-end">
              <div className="w-48 h-48 bg-gray-700 shadow-2xl rounded-lg overflow-hidden">
                {selectedAlbum?.coverUrl && (
                  <img
                    src={selectedAlbum.coverUrl}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div>
                <h2 className="text-4xl font-bold mb-2">
                  {selectedAlbum?.title}
                </h2>
                <p className="text-xl text-gray-300">
                  {selectedArtist?.name} • {selectedAlbum?.year}
                </p>
              </div>
            </div>

            <div className="bg-gray-800/50 rounded-lg overflow-hidden">
              {tracks.map((track, index) => (
                <div
                  key={track.id}
                  onClick={() => playTrack(track)}
                  className={`p-4 flex items-center justify-between border-b border-gray-700 cursor-pointer hover:bg-gray-700 ${
                    currentTrack?.id === track.id
                      ? "text-green-400 bg-gray-700"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className="text-gray-500 w-6 text-right">
                      {index + 1}
                    </span>
                    <span className="font-medium">{track.title}</span>
                  </div>
                  <span className="text-sm text-gray-400">
                    {Math.floor(track.duration / 60)}:
                    {(track.duration % 60).toString().padStart(2, "0")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* FOOTER PLAYER */}
      {currentTrack && (
        <div className="fixed bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black to-gray-900 border-t border-gray-800 flex items-center px-6 z-50">
          {/* Info */}
          <div className="w-1/3 flex items-center gap-4">
            {selectedAlbum?.coverUrl && (
              <img
                src={selectedAlbum.coverUrl}
                className="h-14 w-14 rounded shadow-md object-cover"
              />
            )}
            <div className="truncate">
              <div className="font-bold text-white truncate">
                {currentTrack.title}
              </div>
              <div className="text-xs text-gray-400">
                {selectedArtist?.name}
              </div>
            </div>
          </div>

          {/* Controls (Sử dụng thẻ Audio Native của HTML5) */}
          <div className="w-1/3 flex justify-center">
            <audio
              ref={audioRef}
              controls
              className="w-full max-w-md h-10 invert opacity-80 hover:opacity-100 transition-opacity"
              // Quan trọng: URL stream nhạc từ Backend
              src={currentTrack.streamUrl}
            />
          </div>

          <div className="w-1/3 text-right text-xs text-gray-500">
            FLAC Streaming
          </div>
        </div>
      )}
    </main>
  );
}
