import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js?v=500';

const PEER_PREFIX = 'axolotl-planet-v1-';
const SESSION_KEY = 'axolotl_online_session_v1';

export class OnlineManager {
  constructor(scene, callbacks) {
    this.scene = scene;
    this.callbacks = callbacks; // { onBuild, onWorldEvent, onSyncState, onChat, onStatus, getFullState }
    this.peer = null;
    this.isHost = false;
    this.roomCode = null;
    this.connections = new Map(); // peerId -> DataConnection
    this.remotePlayers = new Map(); // peerId -> { axo, targetPos, targetYaw, name, morph }
    this.myName = '開拓隊員';
    this.myMorph = 'leucistic';
    this.sendTimer = 0;
    this.syncTimer = 0;
    this._reconnectTimer = null;
    this._hostRetryCount = 0;
    this._intentionalLeave = false;
  }

  setProfile(name, morph) {
    this.myName = (name || '開拓隊員').trim().slice(0, 12);
    this.myMorph = morph || 'leucistic';
  }

  getPlayerCount() {
    return 1 + this.connections.size;
  }

  _saveSession() {
    if (!this.roomCode) return;
    try {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          role: this.isHost ? 'host' : 'guest',
          roomCode: this.roomCode,
          name: this.myName,
          morph: this.myMorph,
          ts: Date.now()
        })
      );
    } catch {}
  }

  static getSavedSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      // 12時間以内のセッションなら自動復帰対象
      if (!data || !data.roomCode || Date.now() - (data.ts || 0) > 12 * 60 * 60 * 1000) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }

  clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
  }

  _clearTimers() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
  }

  _cleanup(keepSession = false) {
    this._clearTimers();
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
    if (!keepSession) {
      this.roomCode = null;
      this.isHost = false;
    }
  }

  // 更新ボタン(🔄)やリロード直前に呼び出し：仲間に更新中を通知しつつルームIDを即時解放して維持！
  prepareForReload() {
    if (!this.roomCode) return;
    this._intentionalLeave = true;
    this._saveSession();
    if (this.isHost) {
      this._broadcast({ type: 'host_reloading', roomCode: this.roomCode });
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
  }

  // ユーザーが明示的にルームを退出するときだけ解散・セッション削除
  leaveRoom() {
    this._intentionalLeave = true;
    this._cleanup(false);
    this.clearSession();
    this.callbacks.onStatus('未接続（ソロプレイ中）', null);
    this.callbacks.onChat('システム', 'ルームから退出しました');
  }

  // リロード後に同じルームへ自動復帰（ホストなら同コードで再ホスト、ゲストなら自動再参加）
  resumeSavedSession() {
    const saved = OnlineManager.getSavedSession();
    if (!saved) return false;
    this.setProfile(saved.name, saved.morph);
    if (saved.role === 'host') {
      this.hostRoom(saved.roomCode);
    } else {
      this.joinRoom(saved.roomCode);
    }
    return true;
  }

  hostRoom(existingCode = null) {
    if (typeof window.Peer === 'undefined') {
      this.callbacks.onStatus('オンラインライブラリを読み込めませんでした');
      return;
    }
    this._intentionalLeave = false;
    this._cleanup(true);
    const code = existingCode || `AXO-${Math.floor(1000 + Math.random() * 9000)}`;
    this.roomCode = code;
    this.isHost = true;
    this._saveSession();
    this.callbacks.onStatus(existingCode ? `ルーム ${code} を再接続中...` : `ルーム ${code} を作成中...`, code);

    this.peer = new window.Peer(PEER_PREFIX + code);
    this.peer.on('open', () => {
      this._hostRetryCount = 0;
      this.callbacks.onStatus(`ホスト中！コード「${code}」を友達に共有しよう（更新しても維持）`, code);
    });
    this.peer.on('connection', (conn) => {
      this._setupConnection(conn);
    });
    this.peer.on('error', (err) => {
      // リロード直後は旧PeerID解放待ちで unavailable-id になることがあるため自動リトライ！
      if (err && err.type === 'unavailable-id' && this._hostRetryCount < 12) {
        this._hostRetryCount++;
        this.callbacks.onStatus(`ルーム ${code} の復帰待機中... (${this._hostRetryCount})`, code);
        this._clearTimers();
        this._reconnectTimer = setTimeout(() => {
          if (!this._intentionalLeave) this.hostRoom(code);
        }, 1200);
        return;
      }
      this.callbacks.onStatus(`接続エラー: ${err.type || err.message}`, code);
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
    this._intentionalLeave = false;
    this._cleanup(true);
    this.roomCode = code;
    this.isHost = false;
    this._saveSession();
    this.callbacks.onStatus(`ルーム ${code} に接続中...`, code);

    this.peer = new window.Peer();
    this.peer.on('open', () => {
      const conn = this.peer.connect(PEER_PREFIX + code, { reliable: true });
      this._setupConnection(conn);
    });
    this.peer.on('error', (err) => {
      if (!this._intentionalLeave && this.roomCode) {
        this.callbacks.onStatus(`ホスト(${code})の復帰を待機中... 自動再接続します`, code);
        this._scheduleGuestReconnect();
      } else {
        this.callbacks.onStatus(`参加失敗: ${err.type || err.message}`);
      }
    });
  }

  _scheduleGuestReconnect() {
    if (this._intentionalLeave || this.isHost || !this.roomCode) return;
    this._clearTimers();
    this._reconnectTimer = setTimeout(() => {
      if (!this._intentionalLeave && !this.isHost && this.roomCode && this.connections.size === 0) {
        this.joinRoom(this.roomCode);
      }
    }, 1800);
  }

  _setupConnection(conn) {
    conn.on('open', () => {
      this._clearTimers();
      this.connections.set(conn.peer, conn);
      this.callbacks.onStatus(
        this.isHost
          ? `ホスト中 (${this.roomCode}) — ${this.getPlayerCount()}人で協力プレイ中！`
          : `ルーム ${this.roomCode} に接続中！（更新しても維持）`,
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
      if (this._intentionalLeave) return;

      if (!this.isHost && this.roomCode) {
        // ホスト更新中などで一時切断されても部屋を解散せず自動再接続！
        this.callbacks.onChat('システム', '🔄 ホストの更新・再接続を待機しています...');
        this.callbacks.onStatus(`ルーム ${this.roomCode} へ自動再接続中...`, this.roomCode);
        this._scheduleGuestReconnect();
      } else {
        this.callbacks.onChat('システム', '仲間が一時退出しました（更新中なら自動で戻ります）');
        this.callbacks.onStatus(
          this.connections.size > 0
            ? `ホスト中 (${this.roomCode}) — ${this.getPlayerCount()}人`
            : `ホスト中 (${this.roomCode}) — 参加待ち`,
          this.roomCode
        );
      }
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
    } else if (msg.type === 'world_event') {
      if (this.callbacks.onWorldEvent) {
        this.callbacks.onWorldEvent(msg.eventType, msg.payload, msg.sender || '仲間');
      }
      if (this.isHost) {
        this._broadcastExcept(fromPeerId, msg);
      }
    } else if (msg.type === 'full_state') {
      this.callbacks.onSyncState(msg.state, !!msg.silent);
      if (this.isHost) {
        this._broadcastExcept(fromPeerId, msg);
      }
    } else if (msg.type === 'host_reloading') {
      this.callbacks.onChat('システム', '🔄 ホストがゲームを更新中... 完了後自動で再接続します！');
      this.callbacks.onStatus(`ホスト更新中 (${this.roomCode}) — 自動再接続待機中...`, this.roomCode);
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

  // 将来追加されるあらゆる機能もすべて共有できる汎用イベント同期！
  broadcastEvent(eventType, payload = {}) {
    if (this.connections.size === 0) return;
    this._broadcast({ type: 'world_event', eventType, payload, sender: this.myName });
  }

  // 惑星全体の共有状態スナップショットを全員へ同期
  broadcastFullState(silent = true) {
    if (this.connections.size === 0 || !this.callbacks.getFullState) return;
    this._broadcast({ type: 'full_state', state: this.callbacks.getFullState(), silent });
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

      // ホストは3.5秒ごとに全共有状態（Ti・倍率・ロッカー・解放・時間・将来追加要素）を自動同期！
      if (this.isHost && this.callbacks.getFullState) {
        this.syncTimer += dt;
        if (this.syncTimer >= 3.5) {
          this.syncTimer = 0;
          this.broadcastFullState(true);
        }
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
