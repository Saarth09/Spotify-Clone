// src/App.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  beginLogin,
  handleCallbackIfNeeded,
  ensureFreshToken,
  getTokens,
  clearTokens,
} from "./spotify/auth.js";
import useSpotifyPlayer from "./spotify/useSpotifyPlayer.js";
import "./index.css";

/* ---------- Demo data (add spotifyUri to any track you want played via Spotify) ---------- */
const demoPlaylists = [
  {
    id: "pl_daily_mix",
    name: "Daily Mix 1",
    description: "Chill indie + alt pop",
    cover: "https://picsum.photos/seed/dailymix1/640/640",
    tracks: [
      {
        id: "t1",
        title: "Ocean Eyes (Demo)",
        artist: "Skyline Echoes",
        album: "Blue Hour",
        duration: 224,
        art: "https://picsum.photos/seed/bluehour/640/640",
        // local fallback
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        // real Spotify track (replace with any valid playable URI)
        spotifyUri: "spotify:track:4cOdK2wGLETKBW3PvgPWqT",
      },
      {
        id: "t2",
        title: "Neon Rivers",
        artist: "Lumen",
        album: "City Lights",
        duration: 198,
        art: "https://picsum.photos/seed/lumen/640/640",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
        spotifyUri: "spotify:track:1301WleyT98MSxVHPZCA6M",
      },
      {
        id: "t3",
        title: "Midnight Drive",
        artist: "Glass District",
        album: "After Hours",
        duration: 255,
        art: "https://picsum.photos/seed/midnight/640/640",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      },
    ],
  },
  {
    id: "pl_focus",
    name: "Deep Focus",
    description: "Ambient post-rock for flow",
    cover: "https://picsum.photos/seed/deepfocus/640/640",
    tracks: [
      {
        id: "t4",
        title: "Silhouette",
        artist: "Azure Fields",
        album: "Contours",
        duration: 230,
        art: "https://picsum.photos/seed/azure/640/640",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
      },
      {
        id: "t5",
        title: "Paper Planes",
        artist: "Northwave",
        album: "Paper Planes",
        duration: 176,
        art: "https://picsum.photos/seed/paper/640/640",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
      },
    ],
  },
  {
    id: "pl_hits",
    name: "Today's Hits",
    description: "Fresh picks for you",
    cover: "https://picsum.photos/seed/todayshits/640/640",
    tracks: [
      {
        id: "t6",
        title: "Solar Flare",
        artist: "Nova",
        album: "Orbits",
        duration: 205,
        art: "https://picsum.photos/seed/nova/640/640",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
      },
    ],
  },
];

const chips = ["All", "Music", "Podcasts", "Audiobooks"];
const secondsToMSS = (s) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const LIKED_SONGS_ID = "liked_songs";

const mapSpotifyTrack = (track, fallbackId) => ({
  id: track?.id || fallbackId,
  title: track?.name || "Unknown track",
  artist: (track?.artists || []).map((a) => a.name).join(", ") || "Unknown artist",
  album: track?.album?.name || "Unknown album",
  duration: Math.floor((track?.duration_ms || 0) / 1000),
  art: track?.album?.images?.[0]?.url || "https://picsum.photos/seed/trackfallback/640/640",
  spotifyUri: track?.uri,
  src: track?.preview_url || "",
});

const Icon = ({ children, label }) => (
  <span className="navIcon" title={label}>
    {children}
  </span>
);

/* ---------- Topbar ---------- */
function Topbar({ query, setQuery, isSpotifyReady, loginSpotify, logoutSpotify }) {
  return (
    <header className="topbar">
      <div style={{ display: "flex", gap: ".5rem" }}>
        <Icon label="Back">←</Icon>
        <Icon label="Forward">→</Icon>
      </div>

      <div className="searchWrap">
        <input
          className="searchInput"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What do you want to play?"
        />
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        {!isSpotifyReady ? (
          <button
            onClick={loginSpotify}
            style={{
              borderRadius: 999,
              background: "#1db954",
              color: "#000",
              fontWeight: 700,
              padding: ".4rem .75rem",
            }}
          >
            Login Spotify
          </button>
        ) : (
          <button
            onClick={logoutSpotify}
            style={{
              borderRadius: 999,
              background: "#fff",
              color: "#000",
              fontWeight: 700,
              padding: ".4rem .75rem",
            }}
          >
            Logout
          </button>
        )}
        <button
          style={{
            borderRadius: "999px",
            background: "#fff",
            color: "#000",
            fontWeight: 600,
            padding: ".375rem .75rem",
          }}
        >
          Install App
        </button>
      </div>
    </header>
  );
}

/* ---------- Sidebar (with right-edge resize handle) ---------- */
function Sidebar({ playlists, currentId, onSelect, onStartResize }) {
  return (
    <aside className="sidebar">
      <div className="libraryCard">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div
            style={{
              width: "2rem",
              height: "2rem",
              borderRadius: "0.5rem",
              background: "#10b981",
            }}
          />
          <div>
            <p className="libraryTitle">Your Library</p>
            <p className="librarySub">Playlists • Artists • Albums</p>
          </div>
        </div>
        <div>
          <Icon label="Create">＋</Icon>
          <Icon label="Options">⋯</Icon>
        </div>
      </div>

      <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap", paddingInline: ".25rem" }}>
        {chips.map((c) => (
          <button key={c} className="chip">
            {c}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: "auto", paddingRight: ".25rem", marginTop: ".25rem" }}>
        <ul style={{ display: "grid", gap: ".25rem" }}>
          <li>
            <button className="playlistBtn">
              <div
                style={{
                  width: "2.25rem",
                  height: "2.25rem",
                  borderRadius: ".5rem",
                  background: "linear-gradient(135deg,#8b5cf6,#6366f1)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                ❤
              </div>
              <div className="text-left">
                <p style={{ fontSize: ".875rem", fontWeight: 600, lineHeight: 1.1 }}>
                  Liked Songs
                </p>
                <p className="librarySub" style={{ lineHeight: 1.1 }}>
                  Playlist • 257 songs
                </p>
              </div>
            </button>
          </li>

          {playlists.map((pl) => (
            <li key={pl.id}>
              <button
                onClick={() => onSelect(pl.id)}
                className="playlistBtn"
                style={currentId === pl.id ? { background: "rgba(255,255,255,.10)" } : {}}
              >
                <img
                  src={pl.cover}
                  alt=""
                  style={{ width: "2.25rem", height: "2.25rem", borderRadius: ".5rem" }}
                />
                <div className="text-left">
                  <p style={{ fontSize: ".875rem", fontWeight: 600, lineHeight: 1.1 }}>{pl.name}</p>
                  <p className="librarySub" style={{ lineHeight: 1.1 }}>
                    Playlist • {pl.description}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* drag handle */}
      <div className="sidebarHandle" onPointerDown={onStartResize} />
    </aside>
  );
}

/* ---------- Rails / Track rows / Playlist view ---------- */
function Rail({ title, items, onOpen }) {
  return (
    <section className="rail">
      <div className="railHead">
        <h2 className="sectionTitle">{title}</h2>
        <button style={{ fontSize: ".875rem", color: "var(--text-60)" }}>Show all</button>
      </div>
      <div className="railGrid">
        {items.map((pl) => (
          <button key={pl.id} onClick={() => onOpen(pl.id)} className="card">
            <img className="cardImg" src={pl.cover} alt="" />
            <div className="cardPad">
              <p className="cardTitle">{pl.name}</p>
              <p className="cardDesc">{pl.description}</p>
            </div>
            <div className="cardPlay">
              <div className="playBubble">▶</div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function TrackRow({ track, index, isActive, onPlay }) {
  return (
    <button onClick={() => onPlay(track)} className={`trackRow ${isActive ? "trackActive" : ""}`}>
      <span className="trackIndex">{index + 1}</span>
      <div style={{ display: "flex", alignItems: "center", gap: ".75rem", minWidth: 0 }}>
        <img
          src={track.art}
          alt=""
          style={{ width: "2.5rem", height: "2.5rem", borderRadius: ".5rem" }}
        />
        <div style={{ minWidth: 0 }}>
          <p
            style={{
              fontSize: ".875rem",
              fontWeight: 600,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {track.title}
          </p>
          <p className="trackMeta">{track.artist}</p>
        </div>
      </div>
      <p className="trackMeta">{track.album}</p>
      <p className="trackMeta" style={{ textAlign: "right", paddingRight: ".5rem" }}>
        {secondsToMSS(track.duration)}
      </p>
    </button>
  );
}

function PlaylistView({ playlist, playingId, onPlay }) {
  const [sortKey, setSortKey] = useState("index");
  const [asc, setAsc] = useState(true);

  const tracks = useMemo(() => {
    if (!playlist) return [];
    const t = [...playlist.tracks];
    if (sortKey === "title") t.sort((a, b) => a.title.localeCompare(b.title));
    if (sortKey === "artist") t.sort((a, b) => a.artist.localeCompare(b.artist));
    if (sortKey === "duration") t.sort((a, b) => a.duration - b.duration);
    return asc ? t : t.reverse();
  }, [playlist, sortKey, asc]);

  if (!playlist) return null;

  return (
    <section className="pagePad">
      <div className="pageHeader">
        <img className="playlistHeaderImg" src={playlist.cover} alt="" />
        <div>
          <p style={{ fontSize: ".75rem", textTransform: "uppercase", color: "var(--text-60)" }}>
            Playlist
          </p>
          <h1 style={{ fontSize: "2.25rem", fontWeight: 800 }}>{playlist.name}</h1>
          <p style={{ fontSize: ".875rem", color: "var(--text-60)", marginTop: ".25rem" }}>
            {playlist.description}
          </p>
        </div>
      </div>

      <div className="sortBar">
        <span>Sort by:</span>
        {[
          { key: "index", label: "Default" },
          { key: "title", label: "Title" },
          { key: "artist", label: "Artist" },
          { key: "duration", label: "Duration" },
        ].map((opt) => (
          <button
            key={opt.key}
            onClick={() => {
              if (sortKey === opt.key) setAsc((v) => !v);
              else {
                setSortKey(opt.key);
                setAsc(true);
              }
            }}
            className={`sortPill ${sortKey === opt.key ? "sortPillActive" : "sortPillIdle"}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div style={{ marginTop: ".5rem", display: "grid", gap: ".25rem" }}>
        {tracks.map((t, i) => (
          <TrackRow key={t.id} track={t} index={i} isActive={playingId === t.id} onPlay={onPlay} />
        ))}
      </div>
    </section>
  );
}

function SearchResultsView({
  query,
  tracks,
  artists,
  loading,
  error,
  onPlay,
  onArtistOpen,
  playingId,
  activeTrackIndex,
}) {
  return (
    <section className="pagePad">
      <div style={{ marginBottom: "1rem" }}>
        <p style={{ fontSize: ".75rem", textTransform: "uppercase", color: "var(--text-60)" }}>
          Search
        </p>
        <h1 style={{ fontSize: "2rem", fontWeight: 800 }}>
          Results for "{query}"
        </h1>
      </div>

      {loading ? <p className="trackMeta">Searching Spotify...</p> : null}
      {error ? <p style={{ color: "#fca5a5", fontSize: ".875rem" }}>{error}</p> : null}

      {!!artists.length && (
        <div style={{ marginTop: ".5rem" }}>
          <h2 className="sectionTitle" style={{ marginBottom: ".5rem" }}>
            Artists
          </h2>
          <div style={{ display: "grid", gap: ".75rem", gridTemplateColumns: "repeat(4, minmax(0,1fr))" }}>
            {artists.map((artist) => (
              <button
                key={artist.id}
                className="card"
                onClick={() => onArtistOpen(artist)}
                style={{ textAlign: "left" }}
              >
                <img
                  className="cardImg"
                  src={artist.image || "https://picsum.photos/seed/artistfallback/640/640"}
                  alt={artist.name}
                  style={{ borderRadius: "999px" }}
                />
                <div className="cardPad">
                  <p className="cardTitle">{artist.name}</p>
                  <p className="cardDesc">Artist</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: "1rem", display: "grid", gap: ".25rem" }}>
        <h2 className="sectionTitle" style={{ marginBottom: ".25rem" }}>
          Songs
        </h2>
        {tracks.map((t, i) => (
          <div
            key={t.id}
            style={
              activeTrackIndex === i
                ? { outline: "2px solid rgba(29,185,84,.6)", borderRadius: ".5rem" }
                : undefined
            }
          >
            <TrackRow track={t} index={i} isActive={playingId === t.id} onPlay={onPlay} />
          </div>
        ))}
        {!loading && !tracks.length && !artists.length ? (
          <p className="trackMeta">No results found.</p>
        ) : null}
      </div>
    </section>
  );
}

/* ---------- Now Playing bar ---------- */
function NowPlayingBar({
  current,
  isPlaying,
  onToggle,
  onPrev,
  onNext,
  onSeek,
  progress,
  duration,
  volume,
  setVolume,
}) {
  return (
    <div className="nowPlaying">
      <div className="nowGrid">
        <div style={{ display: "flex", alignItems: "center", gap: ".75rem", minWidth: 0 }}>
          {current ? (
            <>
              <img
                src={current.art}
                alt=""
                style={{ width: "3rem", height: "3rem", borderRadius: ".5rem" }}
              />
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    fontSize: ".875rem",
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {current.title}
                </p>
                <p className="trackMeta">{current.artist}</p>
              </div>
              <button style={{ color: "var(--text-60)" }}>♡</button>
            </>
          ) : (
            <p style={{ color: "var(--text-60)", fontSize: ".875rem" }}>Nothing playing</p>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: ".5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: ".75rem" }}>
            <button className="iconSoft" title="Shuffle">
              🔀
            </button>
            <button className="transportBtn" onClick={onPrev}>
              ⏮
            </button>
            <button
              aria-label={isPlaying ? "Pause" : "Play"}
              onClick={onToggle}
              style={{
                width: "2rem",
                height: "2rem",
                borderRadius: "999px",
                display: "grid",
                placeItems: "center",
                background: "#fff",
                color: "#000",
                fontWeight: 700,
              }}
            >
              {isPlaying ? "❚❚" : "▶"}
            </button>
            <button className="transportBtn" onClick={onNext}>
              ⏭
            </button>
            <button className="iconSoft" title="Repeat">
              🔁
            </button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".5rem",
              fontSize: ".6875rem",
              color: "var(--text-60)",
              width: "100%",
            }}
          >
            <span style={{ width: "2.5rem", textAlign: "right" }}>{secondsToMSS(progress)}</span>
            <input
              className="rangeBar"
              type="range"
              min={0}
              max={Math.max(1, duration)}
              value={progress}
              onChange={(e) => onSeek(Number(e.target.value))}
            />
            <span style={{ width: "2.5rem" }}>{secondsToMSS(duration)}</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: ".5rem" }}>
          <span className="iconSoft">🔊</span>
          <input
            className="volumeBar"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}

/* =================== APP =================== */

export default function App() {
  /** --------- SAFER SIDEBAR WIDTH STATE --------- */
  const MIN_W = 220;
  const MAX_W = 520;
  const DEFAULT_W = 288;

  const [sidebarW, setSidebarW] = useState(() => {
    const raw = localStorage.getItem("sidebarW");
    const saved = raw == null ? NaN : parseFloat(raw);
    return Number.isFinite(saved) && saved >= MIN_W && saved <= MAX_W ? saved : DEFAULT_W;
  });

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const clamped = Math.max(MIN_W, Math.min(sidebarW, MAX_W));
    document.documentElement.style.setProperty("--sidebar-w", `${clamped}px`);
    localStorage.setItem("sidebarW", String(clamped));
  }, [sidebarW]);

  useEffect(() => {
    document.body.classList.toggle("is-dragging", isDragging);
    return () => document.body.classList.remove("is-dragging");
  }, [isDragging]);

  // pointer-based resize with guaranteed cleanup
  const startResize = (e) => {
    e.preventDefault();
    setIsDragging(true);
    const startX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    const startW = sidebarW;

    const onMove = (ev) => {
      const x = ev.clientX ?? ev.touches?.[0]?.clientX ?? 0;
      const dx = x - startX;
      setSidebarW(Math.max(MIN_W, Math.min(startW + dx, MAX_W)));
    };
    const stop = () => {
      setIsDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
  };

  /** --------- Player state --------- */
  const [playlists, setPlaylists] = useState(demoPlaylists);
  const [currentId, setCurrentId] = useState(playlists[0]?.id);
  const currentPlaylist = useMemo(
    () => playlists.find((p) => p.id === currentId),
    [playlists, currentId]
  );

  const [query, setQuery] = useState("");
  const [queue, setQueue] = useState(currentPlaylist?.tracks || []);
  const [current, setCurrent] = useState(queue[0] || null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);

  /** --------- Spotify auth + Web Playback SDK --------- */
  const [tokens, setTokens] = useState(() => getTokens());
  const [libraryError, setLibraryError] = useState("");
  const [playbackError, setPlaybackError] = useState("");
  const [searchTracks, setSearchTracks] = useState([]);
  const [searchArtists, setSearchArtists] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchTitle, setSearchTitle] = useState("");
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  useEffect(() => {
    (async () => {
      const t = await handleCallbackIfNeeded();
      if (t) setTokens(t);
    })();
  }, []);

  const getAccessToken = useCallback(async () => {
    const fresh = await ensureFreshToken();
    return fresh?.access_token || "";
  }, []);

  const { player, deviceId, ready } = useSpotifyPlayer(getAccessToken);
  const isSpotifyReady = !!(tokens && ready && deviceId);

  useEffect(() => {
    const currentExists = playlists.some((p) => p.id === currentId);
    if (!currentExists) {
      setCurrentId(playlists[0]?.id || null);
    }
  }, [playlists, currentId]);

  // Load user's liked songs + playlists from Spotify when authenticated
  useEffect(() => {
    let cancelled = false;
    const loadLibrary = async () => {
      if (!tokens) {
        setPlaylists(demoPlaylists);
        setLibraryError("");
        return;
      }
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Missing access token");

        const authHeaders = { Authorization: `Bearer ${token}` };

        const likedRes = await fetch("https://api.spotify.com/v1/me/tracks?limit=50", {
          headers: authHeaders,
        });
        if (!likedRes.ok) throw new Error("Failed to load liked songs");
        const likedJson = await likedRes.json();
        const likedTracks = (likedJson.items || [])
          .map((item, i) => mapSpotifyTrack(item.track, `liked_${i}`))
          .filter((t) => !!t.spotifyUri);

        const likedPlaylist = {
          id: LIKED_SONGS_ID,
          name: "Liked Songs",
          description: `${likedTracks.length} saved songs`,
          cover:
            likedTracks[0]?.art || "https://picsum.photos/seed/likedfallback/640/640",
          tracks: likedTracks,
        };

        const playlistsRes = await fetch("https://api.spotify.com/v1/me/playlists?limit=20", {
          headers: authHeaders,
        });
        if (!playlistsRes.ok) throw new Error("Failed to load playlists");
        const playlistsJson = await playlistsRes.json();

        const loadedPlaylists = await Promise.all(
          (playlistsJson.items || []).map(async (pl) => {
            try {
              const tracksRes = await fetch(
                `https://api.spotify.com/v1/playlists/${pl.id}/tracks?limit=50`,
                { headers: authHeaders }
              );
              if (!tracksRes.ok) return null;
              const tracksJson = await tracksRes.json();
              const tracks = (tracksJson.items || [])
                .map((item, i) => mapSpotifyTrack(item.track, `${pl.id}_${i}`))
                .filter((t) => !!t.spotifyUri);
              return {
                id: pl.id,
                name: pl.name || "Untitled playlist",
                description: pl.description || `${tracks.length} tracks`,
                cover: pl.images?.[0]?.url || "https://picsum.photos/seed/plfallback/640/640",
                tracks,
              };
            } catch {
              return null;
            }
          })
        );

        const spotifyPlaylists = [likedPlaylist, ...loadedPlaylists.filter(Boolean)].filter(
          (pl) => pl.tracks.length > 0
        );

        if (!cancelled) {
          setPlaylists(spotifyPlaylists.length ? spotifyPlaylists : demoPlaylists);
          setLibraryError("");
        }
      } catch (err) {
        if (!cancelled) {
          setPlaylists(demoPlaylists);
          setLibraryError(err?.message || "Could not load your Spotify library.");
        }
      }
    };

    loadLibrary();
    return () => {
      cancelled = true;
    };
  }, [tokens, getAccessToken]);

  // Spotify search for songs + artists (debounced)
  useEffect(() => {
    let cancelled = false;
    const q = query.trim();

    if (!tokens || q.length < 2) {
      setSearchTracks([]);
      setSearchArtists([]);
      setSearchLoading(false);
      setSearchError("");
      setSearchTitle("");
      return;
    }

    const run = async () => {
      setSearchLoading(true);
      setSearchError("");
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Missing access token");
        const params = new URLSearchParams({
          q,
          type: "track,artist",
          limit: "8",
          market: "from_token",
        });
        const res = await fetch(`https://api.spotify.com/v1/search?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (cancelled) return;

        const tracks = (data.tracks?.items || [])
          .map((t, i) => mapSpotifyTrack(t, `search_track_${i}`))
          .filter((t) => !!t.spotifyUri);
        const artists = (data.artists?.items || []).map((a) => ({
          id: a.id,
          name: a.name,
          image: a.images?.[0]?.url || "",
        }));

        setSearchTracks(tracks);
        setSearchArtists(artists);
        setSearchTitle(`Results for "${q}"`);
        setActiveTrackIndex(0);
      } catch (err) {
        if (!cancelled) {
          setSearchTracks([]);
          setSearchArtists([]);
          setSearchError(err?.message || "Could not search Spotify.");
          setSearchTitle(`Results for "${q}"`);
        }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    };

    const id = setTimeout(run, 350);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [query, tokens, getAccessToken]);

  const loadArtistTopTracks = useCallback(
    async (artist) => {
      if (!tokens || !artist?.id) return;
      setSearchLoading(true);
      setSearchError("");
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Missing access token");
        const res = await fetch(
          `https://api.spotify.com/v1/artists/${artist.id}/top-tracks?market=from_token`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error("Could not load artist top tracks");
        const data = await res.json();
        const tracks = (data.tracks || [])
          .map((t, i) => mapSpotifyTrack(t, `artist_top_${artist.id}_${i}`))
          .filter((t) => !!t.spotifyUri);
        setSearchTracks(tracks);
        setSearchArtists([artist, ...searchArtists.filter((a) => a.id !== artist.id)]);
        setSearchTitle(`${artist.name} - Top Tracks`);
        setActiveTrackIndex(0);
      } catch (err) {
        setSearchError(err?.message || "Could not load artist top tracks.");
      } finally {
        setSearchLoading(false);
      }
    },
    [tokens, getAccessToken, searchArtists]
  );

  // Transfer playback to this tab when device is ready
  useEffect(() => {
    (async () => {
      if (!isSpotifyReady) return;
      const token = await getAccessToken();
      await fetch("https://api.spotify.com/v1/me/player", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ device_ids: [deviceId], play: false }),
      }).catch(() => {});
    })();
  }, [isSpotifyReady, deviceId, getAccessToken]);

  /** --------- Queue / local audio fallback --------- */
  useEffect(() => {
    const q = currentPlaylist?.tracks || [];
    setQueue(q);
    setCurrent(q[0] || null);
    setIsPlaying(false);
    setProgress(0);
  }, [currentId, currentPlaylist]);

  useEffect(() => {
    const a = audioRef.current;
    if (a) a.volume = volume;
    if (isSpotifyReady) player?.setVolume?.(volume);
  }, [volume, isSpotifyReady, player]);

  // When not using Spotify, drive the <audio> element
  useEffect(() => {
    if (isSpotifyReady) return;
    const a = audioRef.current;
    if (!a || !current) return;
    a.src = current.src || "";
    if (isPlaying) a.play().catch(() => {});
  }, [current, isSpotifyReady]); // eslint-disable-line

  useEffect(() => {
    if (isSpotifyReady) return;
    const a = audioRef.current;
    if (!a) return;
    if (isPlaying) a.play().catch(() => setIsPlaying(false));
    else a.pause();
  }, [isPlaying, isSpotifyReady]);

  const onTimeUpdate = () => {
    if (isSpotifyReady) return;
    const a = audioRef.current;
    if (!a) return;
    setProgress(a.currentTime || 0);
    setDuration(a.duration || 0);
  };

  /** --------- Unified transport (Spotify or local) --------- */
  const playViaSpotify = async (uri) => {
    const token = await getAccessToken();
    const playUrl = deviceId
      ? `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`
      : "https://api.spotify.com/v1/me/player/play";
    const res = await fetch(playUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ uris: [uri] }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(text || `Spotify playback failed (${res.status})`);
    }
  };
  const pauseSpotify = async () => player?.pause();
  const resumeSpotify = async () => player?.resume();
  const seekSpotify = async (sec) => player?.seek?.(Math.floor(sec * 1000));

  const handlePlay = async (track) => {
    setPlaybackError("");
    setCurrent(track);
    // Prefer Spotify when available, but gracefully fall back to local audio
    if (isSpotifyReady && track.spotifyUri) {
      try {
        await playViaSpotify(track.spotifyUri);
        setIsPlaying(true);
        const st = await player?.getCurrentState?.();
        if (st?.duration) setDuration(st.duration / 1000);
        return;
      } catch (_) {
        // fall through to local
        setPlaybackError(
          "Spotify could not start playback. Make sure you're Premium and re-login to grant playback permissions."
        );
      }
    }
    const a = audioRef.current;
    if (a && track.src) {
      a.src = track.src || "";
      await a.play().catch(() => {});
      setIsPlaying(true);
      return;
    }
    setIsPlaying(false);
    if (!track.src) {
      setPlaybackError(
        "This track has no browser preview URL. It can only play through Spotify Web Playback."
      );
    }
  };
  const showSpotifySearch = !!tokens && query.trim().length >= 2;

  useEffect(() => {
    if (!showSpotifySearch) return;
    const onKeyDown = (e) => {
      if (!searchTracks.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveTrackIndex((i) => (i + 1) % searchTracks.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveTrackIndex((i) => (i - 1 + searchTracks.length) % searchTracks.length);
      } else if (e.key === "Enter") {
        const target = e.target;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)
        ) {
          e.preventDefault();
        }
        const chosen = searchTracks[activeTrackIndex];
        if (chosen) void handlePlay(chosen);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSpotifySearch, searchTracks, activeTrackIndex, handlePlay]);

  const handleSeek = async (sec) => {
    if (isSpotifyReady && current?.spotifyUri) {
      try {
        await seekSpotify(sec);
        setProgress(sec);
        return;
      } catch (_) {}
    }
    const a = audioRef.current;
    if (a) {
      a.currentTime = sec;
      setProgress(sec);
    }
  };

  const handlePrev = async () => {
    const i = queue.findIndex((t) => t.id === current?.id);
    const prev = queue[i - 1];
    if (!prev) {
      if (isSpotifyReady) await seekSpotify(0);
      else {
        const a = audioRef.current;
        if (a) a.currentTime = 0;
      }
      return;
    }
    await handlePlay(prev);
  };

  const handleNext = async () => {
    const i = queue.findIndex((t) => t.id === current?.id);
    const nxt = queue[i + 1];
    if (nxt) await handlePlay(nxt);
    else setIsPlaying(false);
  };

  const togglePlay = async () => {
    if (isSpotifyReady && current?.spotifyUri) {
      try {
        if (isPlaying) await pauseSpotify();
        else await resumeSpotify();
        setIsPlaying((v) => !v);
        return;
      } catch (_) {
        // fall back to local
      }
    }
    setIsPlaying((v) => !v);
  };

  /** --------- Keep UI in sync with actual Spotify player state --------- */
  useEffect(() => {
    if (!player) return;
    const onState = (state) => {
      if (!state) return;
      const t = state.track_window?.current_track;
      if (t) {
        setCurrent((prev) => ({
          id: t.id || prev?.id || "sp_current",
          title: t.name || prev?.title || "Unknown",
          artist: (t.artists || []).map((a) => a.name).join(", "),
          album: t.album?.name || "",
          duration: (state.duration ?? t.duration_ms ?? 0) / 1000,
          art: t.album?.images?.[0]?.url || prev?.art,
          spotifyUri: t.uri,
        }));
      }
      setProgress((state.position || 0) / 1000);
      setIsPlaying(!state.paused);
    };
    player.addListener?.("player_state_changed", onState);
    return () => player.removeListener?.("player_state_changed", onState);
  }, [player]);

  // light polling for progress/duration while using Spotify
  useEffect(() => {
    if (!isSpotifyReady) return;
    const id = setInterval(async () => {
      const st = await player?.getCurrentState?.();
      if (st) {
        setProgress((st.position || 0) / 1000);
        if (st.duration) setDuration(st.duration / 1000);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isSpotifyReady, player]);

  /** --------- Filtering --------- */
  const filteredPlaylist = useMemo(() => {
    if (!currentPlaylist) return null;
    if (!query.trim()) return currentPlaylist;
    const q = query.toLowerCase();
    const f = currentPlaylist.tracks.filter((t) =>
      [t.title, t.artist, t.album].some((x) => x.toLowerCase().includes(q))
    );
    return { ...currentPlaylist, tracks: f };
  }, [currentPlaylist, query]);

  /** --------- Auth helpers --------- */
  const loginSpotify = () => beginLogin();
  const logoutSpotify = () => {
    clearTokens();
    setTokens(null);
    setPlaylists(demoPlaylists);
    setLibraryError("");
    setSearchTracks([]);
    setSearchArtists([]);
    setSearchError("");
    setSearchTitle("");
  };

  return (
    <div className="app-shell">
      {/* Only shown while resizing; doesn't block clicks otherwise */}
      {isDragging && <div className="drag-shield" />}

      {/* Grid: [sidebar | main] */}
      <div className="app-layout">
        <Sidebar
          playlists={playlists}
          currentId={currentId}
          onSelect={setCurrentId}
          onStartResize={startResize}
        />

        <main className="app-main">
          <Topbar
            query={query}
            setQuery={setQuery}
            isSpotifyReady={isSpotifyReady}
            loginSpotify={loginSpotify}
            logoutSpotify={logoutSpotify}
          />

          {libraryError ? (
            <div
              style={{
                margin: "0 1.5rem",
                marginTop: ".5rem",
                padding: ".625rem .75rem",
                borderRadius: ".5rem",
                background: "rgba(239,68,68,.15)",
                color: "#fecaca",
                fontSize: ".8125rem",
              }}
            >
              {libraryError}
            </div>
          ) : null}

          {playbackError ? (
            <div
              style={{
                margin: "0 1.5rem",
                marginTop: ".5rem",
                padding: ".625rem .75rem",
                borderRadius: ".5rem",
                background: "rgba(245,158,11,.15)",
                color: "#fde68a",
                fontSize: ".8125rem",
              }}
            >
              {playbackError}
            </div>
          ) : null}

          {showSpotifySearch ? (
            <SearchResultsView
              query={searchTitle || `Results for "${query.trim()}"`}
              tracks={searchTracks}
              artists={searchArtists}
              loading={searchLoading}
              error={searchError}
              onPlay={handlePlay}
              onArtistOpen={loadArtistTopTracks}
              playingId={current?.id}
              activeTrackIndex={activeTrackIndex}
            />
          ) : (
            <>
              <section className="rail" style={{ paddingTop: "1rem", paddingBottom: "1rem" }}>
                <div style={{ display: "grid", gap: ".75rem", gridTemplateColumns: "repeat(3,1fr)" }}>
                  {playlists.map((pl) => (
                    <button key={pl.id} onClick={() => setCurrentId(pl.id)} className="card">
                      <img className="cardImg" src={pl.cover} alt="" />
                      <div className="cardGrad">
                        <p style={{ fontWeight: 600, lineHeight: 1.2 }}>{pl.name}</p>
                        <p
                          className="cardDesc"
                          style={{
                            lineClamp: 1,
                            display: "-webkit-box",
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {pl.description}
                        </p>
                      </div>
                      <div className="cardPlay">
                        <div className="playBubble">▶</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <Rail title="Made For You" items={playlists} onOpen={setCurrentId} />
              <div style={{ height: "1rem" }} />
              <Rail title="Recently played" items={[...playlists].reverse()} onOpen={setCurrentId} />
              <PlaylistView playlist={filteredPlaylist} playingId={current?.id} onPlay={handlePlay} />
            </>
          )}
        </main>
      </div>

      <NowPlayingBar
        current={current}
        isPlaying={isPlaying}
        onToggle={togglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        progress={progress}
        duration={duration}
        volume={volume}
        setVolume={(v) => setVolume(v)}
      />

      {/* Local audio element for fallback playback */}
      <audio ref={audioRef} onTimeUpdate={onTimeUpdate} onEnded={handleNext} preload="metadata" />
    </div>
  );
}
