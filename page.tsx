import MusicPlayer from "../components/music-player";
import SiteChrome from "../components/site-chrome";

export default function Page() {
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center justify-between overflow-hidden">
      <div aria-hidden="true" className="hero-bg fixed inset-0 -z-20 bg-cover bg-center" />
      <div aria-hidden="true" className="fixed inset-0 -z-20 bg-gradient-to-b from-black/35 via-transparent to-black/80" />
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 mix-blend-overlay opacity-30"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.75'/%3E%3C/svg%3E")`,
        }}
      />

      <SiteChrome />
      <MusicPlayer />
    </main>
  );
}
