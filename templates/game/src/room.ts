import { DbConnection, tables } from "./bindings";
import type { Player } from "./bindings/types";
import type { Point } from "./game";

export function join(uri: string, db: string, run: Point, others: Map<string, Point>) {
  const status = document.querySelector("#status")!;
  const mic = document.querySelector<HTMLButtonElement>("#voice")!;
  type Peer = {
    pc: RTCPeerConnection;
    audio: HTMLAudioElement;
    pending: RTCIceCandidateInit[];
    describe: () => Promise<void>;
  };
  const peers = new Map<string, Peer>();
  let stream: MediaStream | undefined;
  let timer: number | undefined;
  let online = false;
  function close(key: string) {
    const peer = peers.get(key);
    if (!peer) return;
    peers.delete(key);
    peer.pc.close();
    peer.audio.srcObject = null;
  }
  function mute() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
    peers.forEach((_, key) => close(key));
    mic.textContent = "Enable mic";
  }
  function offline() {
    online = false;
    window.clearInterval(timer);
    others.clear();
    mute();
    mic.hidden = true;
    status.textContent = "Offline";
  }
  status.textContent = "Connecting…";
  const connection = DbConnection.builder()
    .withUri(uri)
    .withDatabaseName(db)
    .onConnectError(offline)
    .onDisconnect(offline)
    .onConnect((c) => {
      const self = c.connectionId.toHexString();
      mic.onclick = async () => {
        if (stream) return mute();
        mic.disabled = true;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!online) return mute();
          stream.getAudioTracks()[0].onended = mute;
          mic.textContent = "Stop mic";
        } catch {
          mic.textContent = "Mic unavailable · Retry";
        } finally {
          mic.disabled = false;
        }
      };
      function connect(player: Player) {
        const key = player.id.toHexString();
        const pc = new RTCPeerConnection({
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });
        const audio = new Audio();
        function send(message: unknown) {
          if (peers.get(key)?.pc === pc)
            c.reducers
              .send({ to: player.id, data: JSON.stringify(message) })
              .catch(() => close(key));
        }
        async function describe() {
          await pc.setLocalDescription();
          send(pc.localDescription);
        }
        const peer: Peer = { pc, audio, pending: [], describe };
        peers.set(key, peer);
        for (const track of stream!.getAudioTracks()) pc.addTrack(track, stream!);
        pc.ontrack = (e) => {
          audio.srcObject = e.streams[0];
          audio.play().catch(() => {
            mic.textContent = "Audio blocked · Stop mic";
          });
        };
        pc.onicecandidate = (e) => {
          if (e.candidate) send({ type: "ice", candidate: e.candidate });
        };
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "failed" && peers.get(key)?.pc === pc)
            mic.textContent = "Call failed · Stop mic";
        };
        return peer;
      }
      async function receive(key: string, data: string) {
        if (!stream) return;
        const player = [...c.db.player.iter()].find((p) => p.id.toHexString() === key);
        if (!player?.voice) return;
        const message = JSON.parse(data);
        let peer = peers.get(key);
        if (message?.type === "ice" && message.candidate) {
          if (!peer && key < self) peer = connect(player);
          if (!peer) return;
          if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(message.candidate);
          else if (peer.pending.length < 64) peer.pending.push(message.candidate);
          return;
        }
        if (typeof message?.sdp !== "string") return;
        if (message.type === "offer" && key < self) {
          if (peer?.pc.remoteDescription) {
            close(key);
            peer = undefined;
          }
          peer ??= connect(player);
          await peer.pc.setRemoteDescription({ type: "offer", sdp: message.sdp });
          await peer.describe();
        } else if (
          message.type === "answer" &&
          key > self &&
          peer?.pc.signalingState === "have-local-offer"
        ) {
          await peer.pc.setRemoteDescription({ type: "answer", sdp: message.sdp });
        } else return;
        for (const candidate of peer.pending.splice(0)) await peer.pc.addIceCandidate(candidate);
      }
      c.db.inbox.onInsert((_, row) => {
        void receive(row.sender.toHexString(), row.data).catch(() => {});
      });
      function sync() {
        const me = c.db.player.id.find(c.connectionId);
        online = !!me;
        mic.hidden = !online || !navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection;
        if (!online && stream) mute();
        others.clear();
        for (const p of c.db.player.iter()) {
          const key = p.id.toHexString();
          if (key === self) continue;
          others.set(key, p);
          if (!stream || !me?.voice || !p.voice) {
            close(key);
            continue;
          }
          if (self < key && !peers.has(key)) {
            const peer = connect(p);
            peer.describe().catch(() => close(key));
          }
          const peer = peers.get(key);
          if (peer) peer.audio.volume = Math.max(0, 1 - Math.hypot(run.x - p.x, run.y - p.y) / 14);
        }
        peers.forEach((_, key) => {
          if (!others.has(key)) close(key);
        });
        const calls = [...peers.values()].filter(
          (p) => p.pc.connectionState === "connected",
        ).length;
        const label = online
          ? others.size +
            1 +
            " online" +
            (stream ? " · " + calls + (calls === 1 ? " call" : " calls") : "")
          : "Joining or full";
        if (status.textContent !== label) status.textContent = label;
      }
      function stop() {
        offline();
        c.disconnect();
      }
      c.subscriptionBuilder()
        .onError(stop)
        .onApplied(() => {
          timer = window.setInterval(() => {
            sync();
            c.reducers.move({ x: run.x, y: run.y, voice: !!stream }).catch(stop);
          }, 80);
        })
        .subscribe([tables.player, tables.inbox]);
    })
    .build();
  window.addEventListener(
    "pagehide",
    () => {
      offline();
      connection.disconnect();
    },
    { once: true },
  );
}
