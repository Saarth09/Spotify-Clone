import { useEffect, useRef, useState } from "react";

export default function useSpotifyPlayer(getAccessToken){
  const [deviceId, setDeviceId] = useState(null);
  const [ready, setReady] = useState(false);
  const playerRef = useRef(null);

  useEffect(()=>{
    let cleanup = () => {};
    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js"; script.async = true;
    document.body.appendChild(script);

    window.onSpotifyWebPlaybackSDKReady = () => {
      const player = new window.Spotify.Player({
        name: "Your Clone",
        getOAuthToken: async cb => cb(await getAccessToken()),
        volume: 0.7
      });
      player.addListener("ready", ({device_id}) => { setDeviceId(device_id); setReady(true); });
      player.addListener("not_ready", ()=> setReady(false));
      player.addListener("initialization_error", e=>console.error(e));
      player.addListener("authentication_error", e=>console.error(e));
      player.addListener("account_error", e=>console.error(e));
      player.connect(); playerRef.current = player;
      cleanup = () => player.disconnect();
    };
    return ()=>{ cleanup(); script.remove(); };
  }, [getAccessToken]);

  return { player: playerRef.current, deviceId, ready };
}
