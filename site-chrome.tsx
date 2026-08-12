"use client";

import { useEffect, useState } from "react";

function Clock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    const update = () => setTime(formatter.format(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const match = time.match(/^(.*?)(:)(.*)$/);

  return (
    <div aria-label="India time" className="font-mono text-[11px] tracking-[0.12em] text-white/80 tabular-nums">
      {match ? <><span>{match[1]}</span><span className="clock-colon">{match[2]}</span><span>{match[3]}</span></> : "--:--"}
    </div>
  );
}

export default function SiteChrome() {
  return (
    <header className="fixed left-[max(1rem,env(safe-area-inset-left))] right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-20 grid grid-cols-3 items-center text-white">
      <Clock />
      <div className="justify-self-center rounded-full border border-white/10 bg-black/15 px-3 py-1 text-[10px] font-medium tracking-[0.16em] text-white/70 backdrop-blur-md">
        1,284 LISTENING
      </div>
      <nav aria-label="Social links" className="justify-self-end flex items-center gap-4 text-[10px] tracking-[0.12em] text-white/70">
        <a href="#about" className="transition hover:text-white">ABOUT</a>
        <a href="#archive" className="transition hover:text-white">ARCHIVE</a>
      </nav>
    </header>
  );
}
