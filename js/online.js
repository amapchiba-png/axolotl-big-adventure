import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js';

const PEER_PREFIX = 'axolotl-planet-v1-';

export class OnlineManager {
  constructor(scene, callbacks) {
    this.scene = scene;
    this.callbacks = callbacks; // { onBuild, onSyncState, onChat, onStatus, getFullState }
    this.peer = null;
    this.isHost = false;
    this.roomCode = null;
    this.connections = new Map(); // peerId -> DataConnection
    this.remotePlayers = new Map(); // peerId -> { axo, targetPos, targetYaw, name, morph }
    this.myName = 'ウーパー隊員';
    this.myMorph = 'leucistic';
    this.sendTimer = 0;
  }

  setProfile(name, morph) {
    this.myName = (name || 'ウーパー隊員').trim().slice(0, 12);
    this.myMorph = morph || 'leucistic';
  }

  getPlayerCount() {
    return 1 + this.connections.size;
  }

  _cleanup() {
    for (const conn of this.connections.values()) {
      try { conn.close(); } catch {}
    }
    this.connections.clear();
    for (const rp of this.remotePlayers.values()) {
      this.scene.remove(rp.axo.group);
    }
    this.remotePlayers.clear();
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
  }

  hostRoom() {
    if (typeof window.Peer === 'undefined') {
      this.callbacks.onStatus('オンラインライブラリを読み込めませんでした');
      return;
    }
    this._cleanup();
    const num = Math.floor(1000 + Math.random() * 9000);
    this.roomCode = `AXO-${num}`;
    this.isHost = true;
    this.callbacks.onStatus(`ルーム ${this.roomCode} を作成中...`);

    this.peer = new window.Peer(PEER_PREFIX + this.roomCode);
    this.peer.on('open', () => {
      this.callbacks.onStatus(`ホスト中！コード「${this.roomCode}」を友達に共有しよう`, this.roomCode);
    });
    this.peer.on('connection', (conn) => {
      this._setupConnection(conn);
    });
    this.peer.on('error', (err) => {
      this.callbacks.onStatus(`接続エラー: ${err.type || err.message}`);
    });
  }

  joinRoom(codeRaw) {
    if (typeof window.Peer === 'undefined') {
      this.callbacks.onStatus('オンラインライブラリを読み込めませんでした');
      return;
    }
    const code = (codeRaw || '').trim().toUpperCase();
    if (!code) {
      this.callbacks.onStatus('ルームコードを入力してください');
      return;
    }
    this._cleanup();
    this.roomCode = code;
    this.isHost = false;
    this.callbacks.onStatus(`ルーム ${code} に接続中...`);

    this.peer = new window.Peer();
    this.peer.on('open', () => {
      const conn = this.peer.connect(PEER_PREFIX + code, { reliable: true });
      this._setupConnection(conn);
    });
    this.peer.on('error', (err) => {
      this.callbacks.onStatus(`参加失敗: ${err.type || err.message}`);
    });
  }

  _setupConnection(conn) {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
      this.callbacks.onStatus(
        this.isHost
          ? `ホスト中 (${this.roomCode}) — ${this.getPlayerCount()}人で協力プレイ中！`
          : `ルーム ${this.roomCode} に接続しました！`,
        this.roomCode
      );
      this.callbacks.onChat('システム', '仲間が惑星に到着しました！ 🌐');

      // ホストなら現在の惑星状態（建築物＋Ti）を新規ゲストへ同期
      if (this.isHost && this.callbacks.getFullState) {
        conn.send({ type: 'full_state', state: this.callbacks.getFullState() });
      }
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      this._handleMessage(conn.peer, msg);
    });

    conn.on('close', () => {
      this.connections.delete(conn.peer);
      const rp = this.remotePlayers.get(conn.peer);
      if (rp) {
        this.scene.remove(rp.axo.group);
        this.remotePlayers.delete(conn.peer);
      }
      this.callbacks.onChat('システム', '仲間がルームから退出しました');
      this.callbacks.onStatus(
        this.connections.size > 0
          ? `接続中 (${this.roomCode}) — ${this.getPlayerCount()}人`
          : this.isHost
          ? `ホスト中 (${this.roomCode}) — 参加待ち`
          : '切断されました',
        this.roomCode
      );
    });
  }

  _handleMessage(fromPeerId, msg) {
    if (msg.type === 'pos') {
      const pid = msg.id || fromPeerId;
      let rp = this.remotePlayers.get(pid);
      if (!rp) {
        const axo = new Axolotl3D(msg.morph || 'leucistic', { scale: 0.95 });
        // 宇宙ヘルメット（透明球）を被せて分かりやすく！
        const helmet = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0x9ef7ff, transparent: true, opacity: 0.25, wireframe: false })
        );
        helmet.position.set(0, 0.05, -0.78);
        axo.group.add(helmet);
        this.scene.add(axo.group);
        rp = {
          axo,
          targetPos: new THREE.Vector3(msg.x, msg.y, msg.z),
          targetYaw: msg.yaw || 0,
          name: msg.name || '仲間',
          morph: msg.morph || 'leucistic'
        };
        axo.group.position.copy(rp.targetPos);
        this.remotePlayers.set(pid, rp);
      } else {
        rp.targetPos.set(msg.x, msg.y, msg.z);
        rp.targetYaw = msg.yaw || 0;
        if (msg.morph && msg.morph !== rp.morph) {
          rp.morph = msg.morph;
          rp.axo.setMorph(msg.morph);
        }
      }
      // ホストなら他のゲストへ転送
      if (this.isHost) {
        this._broadcastExcept(fromPeerId, { ...msg, id: pid });
      }
    } else if (msg.type === 'build') {
      this.callbacks.onBuild(msg.build);
      if (this.isHost) {
        this._broadcastExcept(fromPeerId, msg);
      }
    } else if (msg.type === 'chat') {
      this.callbacks.onChat(msg.name || '仲間', msg.text || '');
      if (this.isHost) {
        this._broadcastExcept(fromPeerId, msg);
      }
    } else if (msg.type === 'full_state') {
      this.callbacks.onSyncState(msg.state);
    }
  }

  _broadcast(payload) {
    for (const conn of this.connections.values()) {
      if (conn.open) conn.send(payload);
    }
  }

  _broadcastExcept(skipPeerId, payload) {
    for (const [pid, conn] of this.connections.entries()) {
      if (pid !== skipPeerId && conn.open) conn.send(payload);
    }
  }

  broadcastBuild(build) {
    if (this.connections.size === 0) return;
    this._broadcast({ type: 'build', build });
  }

  sendChat(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    this.callbacks.onChat(this.myName, clean);
    this._broadcast({ type: 'chat', name: this.myName, text: clean });
  }

  update(dt, myPos, myYaw) {
    // 自分の位置を約12Hzで送信
    if (this.connections.size > 0) {
      this.sendTimer += dt;
      if (this.sendTimer >= 0.085) {
        this.sendTimer = 0;
        this._broadcast({
          type: 'pos',
          x: myPos.x,
          y: myPos.y,
          z: myPos.z,
          yaw: myYaw,
          name: this.myName,
          morph: this.myMorph
        });
      }
    }

    // 他プレイヤー3Dウーパーの滑らかな補間
    for (const rp of this.remotePlayers.values()) {
      const dist = rp.axo.group.position.distanceTo(rp.targetPos);
      rp.axo.group.position.lerp(rp.targetPos, Math.min(1, dt * 10));
      rp.axo.group.rotation.y = rp.targetYaw;
      rp.axo.update(dt, Math.min(10, dist * 6));
    }
  }
}
