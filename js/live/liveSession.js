/**
 * liveSession.js — 課堂即時互動統一傳輸層（Firebase Realtime Database × 本機 BroadcastChannel 後備）
 *
 * 統一 API：
 * - createRoom(options)
 * - joinRoom(roomCode)
 * - publishSlide({ slideId, title })
 * - openCloud(question)
 * - closeCloud()
 * - submitAnswer(text, cloudId?)
 * - onState(cb) / onCloud(cb) / onAnswers(cb) / onConnectionStatus(cb)
 * - dispose()
 *
 * 遵循 instructor-tools-contract.md 第 5、6 節：
 * - 雲端模式僅於實際建立或加入教室時動態 import Firebase Modular ES Modules
 * - 講師寫入 public/state 與 public/cloud 時，一律透過 multi-path update 同步寫入 secret/proof
 * - enabled:false 或未填金鑰時，自動以 BroadcastChannel('firstaid-live') + localStorage 快照運作
 */

import {
  LIVE_CONFIG,
  LIVE_BROADCAST_CHANNEL,
  LIVE_HOST_STORAGE_KEY,
  isCloudLiveConfigured,
} from '../config/liveConfig.js';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 排除易混淆字元 0/O/1/I
const KEY_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const LOCAL_ROOM_PREFIX = 'firstaid_live_local_room_v1_';

/** 單例快取已動態載入的 Firebase 模組與 Database 實例 */
let cachedFirebaseBundle = null;

/**
 * 產生指定長度的密碼學安全隨機字串
 * @param {string} alphabet
 * @param {number} length
 * @returns {string}
 */
function randomString(alphabet, length) {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

/** 產生 6 碼教室代碼（大寫英數，排除 0/O/1/I） */
export function generateRoomCode() {
  return randomString(ROOM_ALPHABET, 6);
}

/** 產生 32 碼隨機教室驗證金鑰 */
export function generateSecretKey() {
  return randomString(KEY_ALPHABET, 32);
}

/** 驗證教室代碼格式是否符合契約規範 */
export function isValidRoomCode(code) {
  return typeof code === 'string' && /^[A-HJ-NP-Z2-9]{6}$/.test(code.trim().toUpperCase());
}

/** 讀取講師瀏覽器儲存的教室代碼與密鑰 */
export function loadSavedHostRoom() {
  try {
    const raw = window.localStorage.getItem(LIVE_HOST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      isValidRoomCode(parsed.roomCode) &&
      typeof parsed.secretKey === 'string' &&
      parsed.secretKey.length >= 16
    ) {
      return {
        roomCode: parsed.roomCode.trim().toUpperCase(),
        secretKey: parsed.secretKey,
        seq: Number(parsed.seq) || 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** 儲存講師教室代碼與密鑰至 localStorage['firstaid_live_host_v1'] */
export function saveHostRoom({ roomCode, secretKey, seq = 0 }) {
  try {
    window.localStorage.setItem(
      LIVE_HOST_STORAGE_KEY,
      JSON.stringify({ roomCode, secretKey, seq })
    );
  } catch {
    // 略過隱私模式儲存限制
  }
}

/** 動態載入 Firebase Modular ES Module（僅於需要雲端連線時執行） */
async function loadFirebaseDatabaseSdk(cfg = LIVE_CONFIG) {
  if (cachedFirebaseBundle) return cachedFirebaseBundle;

  const ver = String(cfg.sdkVersion || '11.0.2').trim();
  const base = `https://www.gstatic.com/firebasejs/${encodeURIComponent(ver)}`;

  const [appMod, dbMod] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-database.js`),
  ]);

  const appName = 'firstaid-live-app';
  const existing = appMod.getApps().find((a) => a.name === appName);
  const app = existing || appMod.initializeApp(cfg.firebase, appName);
  const db = dbMod.getDatabase(app);

  cachedFirebaseBundle = { appMod, dbMod, app, db };
  return cachedFirebaseBundle;
}

/** 本機後備模式：讀寫單一教室快照 */
function readLocalSnapshot(roomCode) {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_ROOM_PREFIX}${roomCode}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocalSnapshot(roomCode, snapshot) {
  try {
    window.localStorage.setItem(
      `${LOCAL_ROOM_PREFIX}${roomCode}`,
      JSON.stringify(snapshot)
    );
  } catch {
    // 略過儲存空間限制
  }
}

/**
 * 建立一個獨立的即時互動 Session 控制器
 * @param {{ config?: typeof LIVE_CONFIG }} [options]
 */
export function createLiveSession(options = {}) {
  const cfg = options.config || LIVE_CONFIG;

  let mode = isCloudLiveConfigured(cfg) ? 'cloud' : 'local';
  let role = null; // 'host' | 'student' | null
  let roomCode = '';
  let secretKey = '';
  let seq = 0;

  let currentState = null;
  let currentInstructorSlide = null;
  let currentCloud = null;
  let currentAnswers = []; // Array<{ id: string, text: string }>
  let currentQuestions = []; // Array<{ id: string, text: string, tag: string, at: number }>
  let currentAnswered = {}; // Record<string, boolean>
  let currentStatus = {
    state: mode === 'cloud' ? 'idle' : 'local',
    mode,
    label: mode === 'cloud' ? '準備連線雲端' : '本機模式（尚未連線雲端）',
  };

  const stateListeners = new Set();
  const currentListeners = new Set();
  const cloudListeners = new Set();
  const answersListeners = new Set();
  const questionsListeners = new Set();
  const answeredListeners = new Set();
  const statusListeners = new Set();

  // 清理句柄
  let firebaseBundle = null;
  let unsubFirebase = [];
  let unsubAnswersFirebase = null;
  let subscribedCloudId = null;

  let channel = null;
  let storageHandler = null;
  let onlineHandler = null;
  let offlineHandler = null;
  let reconnectTimer = null;
  let disposed = false;

  const emitStatus = (nextState, label) => {
    currentStatus = { state: nextState, mode, label };
    statusListeners.forEach((cb) => {
      try {
        cb(currentStatus);
      } catch {
        // 單一監聽例外不中斷其餘監聽器
      }
    });
  };

  const emitState = (nextState) => {
    currentState = nextState;
    if (nextState && typeof nextState.seq === 'number' && nextState.seq > seq) {
      seq = nextState.seq;
    }
    stateListeners.forEach((cb) => {
      try {
        cb(nextState);
      } catch {
        // 略過監聽例外
      }
    });
  };

  const emitCurrent = (nextCurrent) => {
    currentInstructorSlide = nextCurrent;
    currentListeners.forEach((cb) => {
      try {
        cb(nextCurrent);
      } catch {
        // 略過監聽例外
      }
    });
  };

  const emitCloud = (nextCloud) => {
    currentCloud = nextCloud;
    cloudListeners.forEach((cb) => {
      try {
        cb(nextCloud);
      } catch {
        // 略過監聽例外
      }
    });
  };

  const emitAnswers = (nextAnswers) => {
    currentAnswers = nextAnswers;
    answersListeners.forEach((cb) => {
      try {
        cb(nextAnswers);
      } catch {
        // 略過監聽例外
      }
    });
  };

  const emitQuestions = (nextQuestions) => {
    currentQuestions = nextQuestions;
    questionsListeners.forEach((cb) => {
      try {
        cb(nextQuestions);
      } catch {
        // 略過監聽例外
      }
    });
  };

  const emitAnswered = (nextAnswered) => {
    currentAnswered = nextAnswered;
    answeredListeners.forEach((cb) => {
      try {
        cb(nextAnswered);
      } catch {
        // 略過監聽例外
      }
    });
  };

  const teardownTransport = () => {
    if (reconnectTimer) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (typeof unsubAnswersFirebase === 'function') {
      try {
        unsubAnswersFirebase();
      } catch {
        // 略過
      }
      unsubAnswersFirebase = null;
    }
    subscribedCloudId = null;

    unsubFirebase.forEach((fn) => {
      try {
        fn();
      } catch {
        // 略過
      }
    });
    unsubFirebase = [];

    if (channel) {
      try {
        channel.close();
      } catch {
        // 略過
      }
      channel = null;
    }
    if (storageHandler) {
      window.removeEventListener('storage', storageHandler);
      storageHandler = null;
    }
    if (onlineHandler) {
      window.removeEventListener('online', onlineHandler);
      onlineHandler = null;
    }
    if (offlineHandler) {
      window.removeEventListener('offline', offlineHandler);
      offlineHandler = null;
    }
  };

  /* ------------------------------------------------------------------------
   * 本機後備傳輸層（BroadcastChannel('firstaid-live') + localStorage 快照）
   * ---------------------------------------------------------------------- */

  const postLocalMessage = (msg) => {
    if (!channel) return;
    try {
      channel.postMessage(msg);
    } catch {
      // 略過已關閉之頻道
    }
  };

  const applyLocalSnapshot = (snap) => {
    if (!snap || typeof snap !== 'object') return;
    if (snap.state) {
      const prevSeq = currentState?.seq ?? -1;
      if (snap.state.seq !== prevSeq || snap.state.at !== currentState?.at) {
        emitState(snap.state);
      }
    }
    if (snap.current) {
      if (
        snap.current.slideId !== currentInstructorSlide?.slideId ||
        snap.current.at !== currentInstructorSlide?.at
      ) {
        emitCurrent(snap.current);
      }
    }
    if (snap.cloud) {
      const cloudChanged =
        snap.cloud.id !== currentCloud?.id ||
        snap.cloud.open !== currentCloud?.open ||
        snap.cloud.question !== currentCloud?.question;
      if (cloudChanged) {
        emitCloud(snap.cloud);
      }
      const cid = snap.cloud.id;
      const list = Array.isArray(snap.answersByCloud?.[cid])
        ? snap.answersByCloud[cid]
        : [];
      if (
        list.length !== currentAnswers.length ||
        list[list.length - 1]?.id !== currentAnswers[currentAnswers.length - 1]?.id
      ) {
        emitAnswers(list.slice());
      }
    }
    if (Array.isArray(snap.questions)) {
      if (
        snap.questions.length !== currentQuestions.length ||
        snap.questions[snap.questions.length - 1]?.id !==
          currentQuestions[currentQuestions.length - 1]?.id
      ) {
        emitQuestions(snap.questions.slice());
      }
    }
    if (snap.answered && typeof snap.answered === 'object') {
      if (JSON.stringify(snap.answered) !== JSON.stringify(currentAnswered)) {
        emitAnswered({ ...snap.answered });
      }
    }
  };

  const attachLocalTransport = (targetRoom) => {
    mode = 'local';
    emitStatus('local', '本機模式（尚未連線雲端）');

    if (typeof BroadcastChannel === 'function') {
      channel = new BroadcastChannel(LIVE_BROADCAST_CHANNEL);
      channel.addEventListener('message', (event) => {
        const msg = event.data;
        if (!msg || msg.roomCode !== targetRoom) return;

        if (msg.type === 'room-snapshot' && msg.snapshot) {
          applyLocalSnapshot(msg.snapshot);
        } else if (msg.type === 'state-update' && msg.state) {
          emitState(msg.state);
        } else if (msg.type === 'current-update' && msg.current) {
          emitCurrent(msg.current);
        } else if (msg.type === 'cloud-update' && msg.cloud) {
          const prevId = currentCloud?.id;
          emitCloud(msg.cloud);
          if (msg.cloud.id !== prevId) {
            const snap = readLocalSnapshot(targetRoom);
            const list = snap?.answersByCloud?.[msg.cloud.id] || [];
            emitAnswers(list.slice());
          }
        } else if (msg.type === 'answer-added' && msg.cloudId && msg.item) {
          if (currentCloud?.id === msg.cloudId) {
            const exists = currentAnswers.some((a) => a.id === msg.item.id);
            if (!exists) {
              const next = [...currentAnswers, msg.item];
              emitAnswers(next);
            }
          }
          // 講師端同時更新快照，確保後續新開分頁也能拿到最新作答
          if (role === 'host') {
            const snap = readLocalSnapshot(targetRoom) || {
              state: currentState,
              current: currentInstructorSlide,
              cloud: currentCloud,
              answersByCloud: {},
              questions: currentQuestions,
              answered: currentAnswered,
            };
            snap.answersByCloud = snap.answersByCloud || {};
            const arr = Array.isArray(snap.answersByCloud[msg.cloudId])
              ? snap.answersByCloud[msg.cloudId]
              : [];
            if (!arr.some((a) => a.id === msg.item.id)) {
              arr.push(msg.item);
              snap.answersByCloud[msg.cloudId] = arr;
              writeLocalSnapshot(targetRoom, snap);
            }
          }
        } else if (msg.type === 'question-added' && msg.item) {
          if (!currentQuestions.some((q) => q.id === msg.item.id)) {
            emitQuestions([...currentQuestions, msg.item]);
          }
          if (role === 'host') {
            const snap = readLocalSnapshot(targetRoom) || {
              state: currentState,
              current: currentInstructorSlide,
              cloud: currentCloud,
              answersByCloud: {},
              questions: [],
              answered: currentAnswered,
            };
            snap.questions = Array.isArray(snap.questions) ? snap.questions : [];
            if (!snap.questions.some((q) => q.id === msg.item.id)) {
              snap.questions.push(msg.item);
              writeLocalSnapshot(targetRoom, snap);
            }
          }
        } else if (msg.type === 'answered-update' && msg.questionId) {
          emitAnswered({ ...currentAnswered, [msg.questionId]: Boolean(msg.answered) });
        } else if (msg.type === 'join-sync-request' && role === 'host') {
          const snap = readLocalSnapshot(targetRoom) || {
            state: currentState,
            current: currentInstructorSlide,
            cloud: currentCloud,
            answersByCloud: currentCloud?.id
              ? { [currentCloud.id]: currentAnswers }
              : {},
            questions: currentQuestions,
            answered: currentAnswered,
          };
          postLocalMessage({
            type: 'room-snapshot',
            roomCode: targetRoom,
            snapshot: snap,
          });
        }
      });
    }

    // 同時監聽 localStorage storage 事件（跨分頁第二重保險）
    storageHandler = (event) => {
      if (event.key !== `${LOCAL_ROOM_PREFIX}${targetRoom}` || !event.newValue) {
        return;
      }
      try {
        const snap = JSON.parse(event.newValue);
        applyLocalSnapshot(snap);
      } catch {
        // 略過格式錯誤
      }
    };
    window.addEventListener('storage', storageHandler);
  };

  /* ------------------------------------------------------------------------
   * Firebase Realtime Database 雲端傳輸層
   * ---------------------------------------------------------------------- */

  const subscribeCloudAnswers = (targetRoom, cloudId) => {
    if (!firebaseBundle || !cloudId) return;
    if (subscribedCloudId === cloudId && unsubAnswersFirebase) return;

    if (typeof unsubAnswersFirebase === 'function') {
      try {
        unsubAnswersFirebase();
      } catch {
        // 略過
      }
      unsubAnswersFirebase = null;
    }

    subscribedCloudId = cloudId;
    emitAnswers([]);

    const { db, dbMod } = firebaseBundle;
    const answersRef = dbMod.ref(db, `rooms/${targetRoom}/public/answers/${cloudId}`);
    const unsub = dbMod.onValue(
      answersRef,
      (snapshot) => {
        const val = snapshot.val();
        if (!val || typeof val !== 'object') {
          emitAnswers([]);
          return;
        }
        const list = Object.entries(val)
          .filter(([, text]) => typeof text === 'string' && text.trim())
          .map(([id, text]) => ({ id, text }));
        emitAnswers(list);
      },
      () => {
        // 讀取失敗時保留既有作答清單
      }
    );
    unsubAnswersFirebase = typeof unsub === 'function' ? unsub : () => dbMod.off(answersRef);
  };

  const attachCloudListeners = (targetRoom) => {
    const { db, dbMod } = firebaseBundle;

    // 監控 Firebase 連線狀態（自動偵測斷線與重連）
    const connRef = dbMod.ref(db, '.info/connected');
    let hasConnectedOnce = false;
    const unsubConn = dbMod.onValue(connRef, (snap) => {
      const connected = snap.val() === true;
      if (connected) {
        hasConnectedOnce = true;
        if (reconnectTimer) {
          window.clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        emitStatus('connected', '已連線雲端（即時同步中）');
      } else if (hasConnectedOnce) {
        emitStatus('reconnecting', '網路中斷，自動重連中……');
      } else {
        emitStatus('connecting', '正在連線雲端教室……');
      }
    });
    unsubFirebase.push(typeof unsubConn === 'function' ? unsubConn : () => dbMod.off(connRef));

    // 同步瀏覽器網路狀態事件
    onlineHandler = () => {
      if (currentStatus.state !== 'connected') {
        emitStatus('reconnecting', '網路恢復，重新連線中……');
      }
    };
    offlineHandler = () => {
      emitStatus('disconnected', '裝置已離線，恢復網路後將自動重連');
    };
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);

    // 訂閱 public/state
    const stateRef = dbMod.ref(db, `rooms/${targetRoom}/public/state`);
    const unsubState = dbMod.onValue(stateRef, (snap) => {
      const val = snap.val();
      if (val && typeof val === 'object') {
        emitState(val);
      }
    });
    unsubFirebase.push(typeof unsubState === 'function' ? unsubState : () => dbMod.off(stateRef));

    // 訂閱 public/cloud，並自動連動訂閱對應 cloudId 的 answers
    const cloudRef = dbMod.ref(db, `rooms/${targetRoom}/public/cloud`);
    const unsubCloud = dbMod.onValue(cloudRef, (snap) => {
      const val = snap.val();
      if (val && typeof val === 'object') {
        emitCloud(val);
        if (val.id && val.id !== 'init') {
          subscribeCloudAnswers(targetRoom, val.id);
        } else {
          emitAnswers([]);
        }
      }
    });
    unsubFirebase.push(typeof unsubCloud === 'function' ? unsubCloud : () => dbMod.off(cloudRef));

    // 訂閱 public/current（講師被動當前頁面，供迷路學員隨時跟上）
    const currentRef = dbMod.ref(db, `rooms/${targetRoom}/public/current`);
    const unsubCurrent = dbMod.onValue(currentRef, (snap) => {
      const val = snap.val();
      if (val && typeof val === 'object') {
        emitCurrent(val);
      }
    });
    unsubFirebase.push(typeof unsubCurrent === 'function' ? unsubCurrent : () => dbMod.off(currentRef));

    // 訂閱 public/questions（匿名提問佇列）
    const questionsRef = dbMod.ref(db, `rooms/${targetRoom}/public/questions`);
    const unsubQuestions = dbMod.onValue(questionsRef, (snap) => {
      const val = snap.val();
      if (!val || typeof val !== 'object') {
        emitQuestions([]);
        return;
      }
      const list = Object.entries(val)
        .filter(([, q]) => q && typeof q.text === 'string' && q.text.trim())
        .map(([id, q]) => ({
          id,
          text: String(q.text).trim(),
          tag: typeof q.tag === 'string' && q.tag.trim() ? q.tag.trim() : '一般提問',
          at: Number(q.at) || 0,
        }))
        .sort((a, b) => a.at - b.at);
      emitQuestions(list);
    });
    unsubFirebase.push(typeof unsubQuestions === 'function' ? unsubQuestions : () => dbMod.off(questionsRef));

    // 訂閱 public/answered（講師已回答標記）
    const answeredRef = dbMod.ref(db, `rooms/${targetRoom}/public/answered`);
    const unsubAnswered = dbMod.onValue(answeredRef, (snap) => {
      const val = snap.val();
      if (!val || typeof val !== 'object') {
        emitAnswered({});
        return;
      }
      const map = {};
      Object.entries(val).forEach(([id, flag]) => {
        if (flag === true) map[id] = true;
      });
      emitAnswered(map);
    });
    unsubFirebase.push(typeof unsubAnswered === 'function' ? unsubAnswered : () => dbMod.off(answeredRef));
  };

  /* ------------------------------------------------------------------------
   * 對外公開 API
   * ---------------------------------------------------------------------- */

  /**
   * 講師建立或恢復教室
   * @param {{ roomCode?: string, secretKey?: string, initialSlide?: { slideId: string, title: string }, forceNew?: boolean }} [opts]
   */
  async function createRoom(opts = {}) {
    if (disposed) throw new Error('Session 已釋放');
    teardownTransport();

    role = 'host';
    const saved = !opts.forceNew ? loadSavedHostRoom() : null;
    const isResuming = Boolean(saved && !opts.roomCode && !opts.forceNew);

    roomCode = isValidRoomCode(opts.roomCode)
      ? opts.roomCode.trim().toUpperCase()
      : saved
        ? saved.roomCode
        : generateRoomCode();
    secretKey =
      typeof opts.secretKey === 'string' && opts.secretKey.length >= 16
        ? opts.secretKey
        : saved
          ? saved.secretKey
          : generateSecretKey();
    seq = isResuming ? saved.seq : 0;

    const initialSlideId = opts.initialSlide?.slideId || 'hero-overview';
    const initialSlideTitle = opts.initialSlide?.title || '首頁總覽';
    const now = Date.now();

    const initState = {
      slideId: initialSlideId,
      title: initialSlideTitle,
      seq,
      at: now,
    };
    const initCurrent = {
      slideId: initialSlideId,
      title: initialSlideTitle,
      at: now,
    };
    const initCloud = {
      id: 'init',
      question: '',
      open: false,
      at: now,
    };

    saveHostRoom({ roomCode, secretKey, seq });

    if (isCloudLiveConfigured(cfg)) {
      mode = 'cloud';
      emitStatus('connecting', '正在連線雲端教室……');
      try {
        firebaseBundle = await loadFirebaseDatabaseSdk(cfg);
        const { db, dbMod } = firebaseBundle;
        const roomRef = dbMod.ref(db, `rooms/${roomCode}`);

        // 若為恢復舊教室先檢查是否已存在，避免重複寫入 secret/key 觸發 !data.exists() 拒絕
        let alreadyExists = false;
        if (isResuming && typeof dbMod.get === 'function') {
          try {
            const snap = await dbMod.get(dbMod.ref(db, `rooms/${roomCode}/public/state`));
            alreadyExists = snap.exists();
          } catch {
            alreadyExists = false;
          }
        }

        if (!alreadyExists) {
          await dbMod.update(roomRef, {
            'secret/key': secretKey,
            'secret/proof': secretKey,
            'public/state': initState,
            'public/current': initCurrent,
            'public/cloud': initCloud,
          });
        }

        attachCloudListeners(roomCode);
        if (!alreadyExists) {
          emitState(initState);
          emitCurrent(initCurrent);
          emitCloud(initCloud);
          emitAnswers([]);
          emitQuestions([]);
          emitAnswered({});
        }
        return { roomCode, secretKey, mode };
      } catch (err) {
        console.warn('[LiveSession] 雲端建立教室失敗，降級為本機後備模式：', err);
        teardownTransport();
        mode = 'local';
      }
    }

    // 本機後備模式
    attachLocalTransport(roomCode);
    const existingSnap = isResuming ? readLocalSnapshot(roomCode) : null;
    if (existingSnap && existingSnap.state) {
      applyLocalSnapshot(existingSnap);
    } else {
      const snap = {
        state: initState,
        current: initCurrent,
        cloud: initCloud,
        answersByCloud: {},
        questions: [],
        answered: {},
      };
      writeLocalSnapshot(roomCode, snap);
      emitState(initState);
      emitCurrent(initCurrent);
      emitCloud(initCloud);
      emitAnswers([]);
      emitQuestions([]);
      emitAnswered({});
      postLocalMessage({ type: 'room-snapshot', roomCode, snapshot: snap });
    }

    return { roomCode, secretKey, mode };
  }

  /**
   * 學員加入指定教室
   * @param {string} targetRoomCode
   */
  async function joinRoom(targetRoomCode) {
    if (disposed) throw new Error('Session 已釋放');
    const normalized = String(targetRoomCode || '').trim().toUpperCase();
    if (!isValidRoomCode(normalized)) {
      throw new Error('教室代碼格式無效（應為 6 碼大寫英數）');
    }

    teardownTransport();
    role = 'student';
    roomCode = normalized;
    secretKey = '';

    if (isCloudLiveConfigured(cfg)) {
      mode = 'cloud';
      emitStatus('connecting', '正在連線雲端教室……');
      try {
        firebaseBundle = await loadFirebaseDatabaseSdk(cfg);
        attachCloudListeners(roomCode);
        return { roomCode, mode };
      } catch (err) {
        console.warn('[LiveSession] 雲端加入教室失敗，降級為本機後備模式：', err);
        teardownTransport();
        mode = 'local';
      }
    }

    attachLocalTransport(roomCode);
    const existingSnap = readLocalSnapshot(roomCode);
    if (existingSnap) {
      applyLocalSnapshot(existingSnap);
    }
    postLocalMessage({ type: 'join-sync-request', roomCode });
    return { roomCode, mode };
  }

  /**
   * 講師推送「全員跳到我這頁」指令（seq + 1，雲端以 multi-path update 一併寫入 secret/proof）
   * @param {{ slideId: string, title?: string }} slideInfo
   */
  async function publishSlide({ slideId, title = '' }) {
    if (role !== 'host' || !roomCode) {
      throw new Error('尚未建立講師教室');
    }
    const cleanId = String(slideId || '').trim().slice(0, 80);
    if (!cleanId) {
      throw new Error('無法取得目前頁面的投影片代碼');
    }
    const cleanTitle = String(title || cleanId).trim().slice(0, 120);
    seq += 1;

    const nextState = {
      slideId: cleanId,
      title: cleanTitle,
      seq,
      at: Date.now(),
    };
    const nextCurrent = {
      slideId: cleanId,
      title: cleanTitle,
      at: nextState.at,
    };
    saveHostRoom({ roomCode, secretKey, seq });

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      await dbMod.update(dbMod.ref(db, `rooms/${roomCode}`), {
        'secret/proof': secretKey,
        'public/state': nextState,
        'public/current': nextCurrent,
      });
    } else {
      const snap = readLocalSnapshot(roomCode) || {
        state: nextState,
        current: nextCurrent,
        cloud: currentCloud || { id: 'init', question: '', open: false, at: Date.now() },
        answersByCloud: {},
        questions: currentQuestions,
        answered: currentAnswered,
      };
      snap.state = nextState;
      snap.current = nextCurrent;
      writeLocalSnapshot(roomCode, snap);
      postLocalMessage({ type: 'state-update', roomCode, state: nextState });
      postLocalMessage({ type: 'current-update', roomCode, current: nextCurrent });
    }

    emitState(nextState);
    emitCurrent(nextCurrent);
    return nextState;
  }

  /**
   * 講師被動同步「目前所在頁」（不增加 seq、不強制拉動學員；供迷路學員點「跟上老師」使用）
   * @param {{ slideId: string, title?: string }} slideInfo
   */
  async function updateCurrentSlide({ slideId, title = '' }) {
    if (role !== 'host' || !roomCode) return null;
    const cleanId = String(slideId || '').trim().slice(0, 80);
    if (!cleanId) return null;
    const cleanTitle = String(title || cleanId).trim().slice(0, 120);
    if (currentInstructorSlide?.slideId === cleanId && currentInstructorSlide?.title === cleanTitle) {
      return currentInstructorSlide;
    }

    const nextCurrent = {
      slideId: cleanId,
      title: cleanTitle,
      at: Date.now(),
    };

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      await dbMod.update(dbMod.ref(db, `rooms/${roomCode}`), {
        'secret/proof': secretKey,
        'public/current': nextCurrent,
      });
    } else {
      const snap = readLocalSnapshot(roomCode) || {
        state: currentState,
        current: nextCurrent,
        cloud: currentCloud || { id: 'init', question: '', open: false, at: Date.now() },
        answersByCloud: {},
        questions: currentQuestions,
        answered: currentAnswered,
      };
      snap.current = nextCurrent;
      writeLocalSnapshot(roomCode, snap);
      postLocalMessage({ type: 'current-update', roomCode, current: nextCurrent });
    }

    emitCurrent(nextCurrent);
    return nextCurrent;
  }

  /**
   * 學員提交一則匿名提問（1–120 字，隨時可送出，不打斷講課節奏）
   * @param {string} rawText
   * @param {string} [rawTag]
   */
  async function askQuestion(rawText, rawTag = '一般提問') {
    if (!roomCode) {
      throw new Error('尚未加入教室');
    }
    const text = String(rawText || '').trim();
    if (text.length < 1 || text.length > 120) {
      throw new Error('問題內容須介於 1 至 120 字');
    }
    const tag = String(rawTag || '一般提問').trim().slice(0, 24) || '一般提問';
    const payload = { text, tag, at: Date.now() };

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      const questionsRef = dbMod.ref(db, `rooms/${roomCode}/public/questions`);
      const pushed = await dbMod.push(questionsRef, payload);
      return { id: pushed.key || `q_${Date.now()}`, ...payload };
    }

    const item = {
      id: `qloc_${Date.now().toString(36)}_${randomString(ROOM_ALPHABET, 4)}`,
      ...payload,
    };
    const snap = readLocalSnapshot(roomCode) || {
      state: currentState,
      current: currentInstructorSlide,
      cloud: currentCloud,
      answersByCloud: {},
      questions: [],
      answered: currentAnswered,
    };
    snap.questions = Array.isArray(snap.questions) ? snap.questions : [];
    snap.questions.push(item);
    writeLocalSnapshot(roomCode, snap);
    postLocalMessage({ type: 'question-added', roomCode, item });
    emitQuestions(snap.questions.slice());
    return item;
  }

  /**
   * 講師標記或取消標記提問為「已回答」（需透過 secret/proof 驗證）
   * @param {string} questionId
   * @param {boolean} answeredFlag
   */
  async function setQuestionAnswered(questionId, answeredFlag = true) {
    if (role !== 'host' || !roomCode) {
      throw new Error('僅講師端可標記問題狀態');
    }
    const cleanId = String(questionId || '').trim();
    if (!cleanId) return;
    const flag = Boolean(answeredFlag);

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      await dbMod.update(dbMod.ref(db, `rooms/${roomCode}`), {
        'secret/proof': secretKey,
        [`public/answered/${cleanId}`]: flag,
      });
    } else {
      const snap = readLocalSnapshot(roomCode) || {
        state: currentState,
        current: currentInstructorSlide,
        cloud: currentCloud,
        answersByCloud: {},
        questions: currentQuestions,
        answered: {},
      };
      snap.answered = snap.answered && typeof snap.answered === 'object' ? snap.answered : {};
      snap.answered[cleanId] = flag;
      writeLocalSnapshot(roomCode, snap);
      postLocalMessage({ type: 'answered-update', roomCode, questionId: cleanId, answered: flag });
    }

    emitAnswered({ ...currentAnswered, [cleanId]: flag });
  }

  /**
   * 講師開啟新一題匿名文字雲（雲端以 multi-path update 一併寫入 secret/proof）
   * @param {string} question
   */
  async function openCloud(question) {
    if (role !== 'host' || !roomCode) {
      throw new Error('尚未建立講師教室');
    }
    const cleanQ = String(question || '').trim().slice(0, 80);
    if (!cleanQ) {
      throw new Error('請先輸入文字雲題目');
    }

    const cloudId = `c_${Date.now().toString(36)}_${randomString(ROOM_ALPHABET, 4)}`;
    const nextCloud = {
      id: cloudId,
      question: cleanQ,
      open: true,
      at: Date.now(),
    };

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      await dbMod.update(dbMod.ref(db, `rooms/${roomCode}`), {
        'secret/proof': secretKey,
        'public/cloud': nextCloud,
      });
      subscribeCloudAnswers(roomCode, cloudId);
    } else {
      const snap = readLocalSnapshot(roomCode) || {
        state: currentState,
        cloud: nextCloud,
        answersByCloud: {},
      };
      snap.cloud = nextCloud;
      snap.answersByCloud = snap.answersByCloud || {};
      snap.answersByCloud[cloudId] = [];
      writeLocalSnapshot(roomCode, snap);
      postLocalMessage({ type: 'cloud-update', roomCode, cloud: nextCloud });
      emitAnswers([]);
    }

    emitCloud(nextCloud);
    return nextCloud;
  }

  /**
   * 講師結束文字雲收集（保留目前作答結果供投影檢視與匯出 CSV）
   */
  async function closeCloud() {
    if (role !== 'host' || !roomCode) {
      throw new Error('尚未建立講師教室');
    }
    const nextCloud = {
      id: currentCloud?.id || 'init',
      question: currentCloud?.question || '',
      open: false,
      at: Date.now(),
    };

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      await dbMod.update(dbMod.ref(db, `rooms/${roomCode}`), {
        'secret/proof': secretKey,
        'public/cloud': nextCloud,
      });
    } else {
      const snap = readLocalSnapshot(roomCode) || {
        state: currentState,
        cloud: nextCloud,
        answersByCloud: {},
      };
      snap.cloud = nextCloud;
      writeLocalSnapshot(roomCode, snap);
      postLocalMessage({ type: 'cloud-update', roomCode, cloud: nextCloud });
    }

    emitCloud(nextCloud);
    return nextCloud;
  }

  /**
   * 學員提交一則匿名文字雲作答（1–20 字，只新增不可改刪）
   * @param {string} rawText
   * @param {string} [cloudIdOverride]
   */
  async function submitAnswer(rawText, cloudIdOverride) {
    if (!roomCode) {
      throw new Error('尚未加入教室');
    }
    const targetCloudId = cloudIdOverride || currentCloud?.id;
    if (!targetCloudId || targetCloudId === 'init' || !currentCloud?.open) {
      throw new Error('目前文字雲尚未開放作答或已結束收集');
    }

    const text = String(rawText || '').trim();
    if (text.length < 1 || text.length > 20) {
      throw new Error('作答文字長度須介於 1 至 20 字');
    }

    if (mode === 'cloud' && firebaseBundle) {
      const { db, dbMod } = firebaseBundle;
      const answersRef = dbMod.ref(
        db,
        `rooms/${roomCode}/public/answers/${targetCloudId}`
      );
      const pushed = await dbMod.push(answersRef, text);
      return { id: pushed.key || `a_${Date.now()}`, text };
    }

    // 本機後備模式
    const item = {
      id: `loc_${Date.now().toString(36)}_${randomString(ROOM_ALPHABET, 4)}`,
      text,
    };
    const snap = readLocalSnapshot(roomCode) || {
      state: currentState,
      cloud: currentCloud,
      answersByCloud: {},
    };
    snap.answersByCloud = snap.answersByCloud || {};
    const arr = Array.isArray(snap.answersByCloud[targetCloudId])
      ? snap.answersByCloud[targetCloudId]
      : [];
    arr.push(item);
    snap.answersByCloud[targetCloudId] = arr;
    writeLocalSnapshot(roomCode, snap);

    postLocalMessage({
      type: 'answer-added',
      roomCode,
      cloudId: targetCloudId,
      item,
    });
    emitAnswers(arr.slice());
    return item;
  }

  function onState(cb) {
    if (typeof cb !== 'function') return () => {};
    stateListeners.add(cb);
    if (currentState) cb(currentState);
    return () => stateListeners.delete(cb);
  }

  function onCurrent(cb) {
    if (typeof cb !== 'function') return () => {};
    currentListeners.add(cb);
    if (currentInstructorSlide) cb(currentInstructorSlide);
    return () => currentListeners.delete(cb);
  }

  function onCloud(cb) {
    if (typeof cb !== 'function') return () => {};
    cloudListeners.add(cb);
    if (currentCloud) cb(currentCloud);
    return () => cloudListeners.delete(cb);
  }

  function onAnswers(cb) {
    if (typeof cb !== 'function') return () => {};
    answersListeners.add(cb);
    cb(currentAnswers.slice());
    return () => answersListeners.delete(cb);
  }

  function onQuestions(cb) {
    if (typeof cb !== 'function') return () => {};
    questionsListeners.add(cb);
    cb(currentQuestions.slice());
    return () => questionsListeners.delete(cb);
  }

  function onAnswered(cb) {
    if (typeof cb !== 'function') return () => {};
    answeredListeners.add(cb);
    cb({ ...currentAnswered });
    return () => answeredListeners.delete(cb);
  }

  function onConnectionStatus(cb) {
    if (typeof cb !== 'function') return () => {};
    statusListeners.add(cb);
    cb(currentStatus);
    return () => statusListeners.delete(cb);
  }

  function dispose() {
    disposed = true;
    teardownTransport();
    stateListeners.clear();
    currentListeners.clear();
    cloudListeners.clear();
    answersListeners.clear();
    questionsListeners.clear();
    answeredListeners.clear();
    statusListeners.clear();
  }

  return {
    get mode() {
      return mode;
    },
    get roomCode() {
      return roomCode;
    },
    get state() {
      return currentState;
    },
    get current() {
      return currentInstructorSlide;
    },
    get cloud() {
      return currentCloud;
    },
    get answers() {
      return currentAnswers.slice();
    },
    get questions() {
      return currentQuestions.slice();
    },
    get answered() {
      return { ...currentAnswered };
    },
    get status() {
      return currentStatus;
    },
    createRoom,
    joinRoom,
    publishSlide,
    updateCurrentSlide,
    openCloud,
    closeCloud,
    submitAnswer,
    askQuestion,
    setQuestionAnswered,
    onState,
    onCurrent,
    onCloud,
    onAnswers,
    onQuestions,
    onAnswered,
    onConnectionStatus,
    dispose,
  };
}

/* 預設共用單例便利匯出（相容直接具名 import 呼叫方式） */
let defaultSession = null;
function ensureDefaultSession() {
  if (!defaultSession) {
    defaultSession = createLiveSession();
  }
  return defaultSession;
}

export const createRoom = (opts) => ensureDefaultSession().createRoom(opts);
export const joinRoom = (code) => ensureDefaultSession().joinRoom(code);
export const publishSlide = (slide) => ensureDefaultSession().publishSlide(slide);
export const updateCurrentSlide = (slide) => ensureDefaultSession().updateCurrentSlide(slide);
export const openCloud = (q) => ensureDefaultSession().openCloud(q);
export const closeCloud = () => ensureDefaultSession().closeCloud();
export const submitAnswer = (text, cid) => ensureDefaultSession().submitAnswer(text, cid);
export const askQuestion = (text, tag) => ensureDefaultSession().askQuestion(text, tag);
export const setQuestionAnswered = (id, flag) =>
  ensureDefaultSession().setQuestionAnswered(id, flag);
export const onState = (cb) => ensureDefaultSession().onState(cb);
export const onCurrent = (cb) => ensureDefaultSession().onCurrent(cb);
export const onCloud = (cb) => ensureDefaultSession().onCloud(cb);
export const onAnswers = (cb) => ensureDefaultSession().onAnswers(cb);
export const onQuestions = (cb) => ensureDefaultSession().onQuestions(cb);
export const onAnswered = (cb) => ensureDefaultSession().onAnswered(cb);
export const onConnectionStatus = (cb) => ensureDefaultSession().onConnectionStatus(cb);
export function dispose() {
  if (defaultSession) {
    defaultSession.dispose();
    defaultSession = null;
  }
}
