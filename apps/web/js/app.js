
const API = `${window.location.protocol}//${window.location.hostname}:5000`;
const PK = window.CHATI_PK;
const $ = (id) => document.getElementById(id);

const COLORS = ["#5b8def", "#e0775b", "#4caf8a", "#a06bd6", "#e0a23b", "#d1568f"];
const FILTERS = ["All", "Favorites", "Work", "Groups", "Communities"];

let me = null;
let currentChat = null;
let typingUsers = new Set();
let typingTimer = null;
let typingActive = false;
let socket = null;
let onlineUsers = new Set();
let presenceLastSeen = new Map();
let chatsCache = [];
let activeFilter = "All";
let chatsKey = "";
let msgsKey = "";
let pendingAvatar = null;
let toastTimer;
let statusCache = [];
let statusViewerList = [];
let statusViewerIndex = 0;

const ICON = {
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.2"/><path d="M9 7l1.2-2h3.6L15 7"/></svg>',
  more: '<svg viewBox="0 0 24 24" class="fill"><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  video: '<svg viewBox="0 0 24 24"><rect x="3" y="6.5" width="12" height="11" rx="3"/><path d="M15 10.5l6-3v9l-6-3"/></svg>',
  send: '<svg viewBox="0 0 24 24" class="fill"><path d="M3 11.5L21 3l-8.5 18-2.3-7.2z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  chats: '<svg viewBox="0 0 24 24"><path d="M12 4c4.4 0 8 3 8 6.8S16.4 17.6 12 17.6c-1 0-2-.1-2.8-.4L5 19l1-3.3C4.7 14.6 4 12.8 4 10.8 4 7 7.6 4 12 4z"/></svg>',
  call: '<svg viewBox="0 0 24 24"><path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 005.7 5.7L16 13l4 1.5v3c0 1-1 2-2 2C10.8 19.5 4.5 13.2 4.5 6c0-1 1-2 2-2z"/></svg>',
  updates: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/></svg>',
  profile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/></svg>',
  files: '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-2 4 3"/></svg>',
  audio: '<svg viewBox="0 0 24 24"><path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><rect x="3" y="6.5" width="13" height="11" rx="3"/><path d="M16 10.5l5-2.5v7l-5-2.5"/></svg>',
};


/* CHATI VOICE CALLS */

let peerConnection = null;
let localStream = null;
let activeCallId = null;
let incomingCall = null;
let callRole = null;
let activeCallType = "audio";
let queuedIceCandidates = [];
let queuedLocalCandidates = [];
let ringContext = null;
let ringInterval = null;
let callTimerInterval = null;
let callConnectedAt = null;

function callStatus(message) {
  const status = $("callStatus");
  if (status) status.textContent = message;
}

function stopCallRingtone() {
  if (ringInterval) clearInterval(ringInterval);
  ringInterval = null;

  if (ringContext) {
    ringContext.close().catch(() => {});
    ringContext = null;
  }
}

function playRingPulse(frequency) {
  if (!ringContext || ringContext.state !== "running") return;

  const oscillator = ringContext.createOscillator();
  const gain = ringContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.001, ringContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, ringContext.currentTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, ringContext.currentTime + 0.42);

  oscillator.connect(gain);
  gain.connect(ringContext.destination);
  oscillator.start();
  oscillator.stop(ringContext.currentTime + 0.45);
}

async function startCallRingtone(kind) {
  stopCallRingtone();

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    ringContext = new AudioContextClass();
    await ringContext.resume();

    const frequency = kind === "incoming" ? 440 : 480;
    const delay = kind === "incoming" ? 1800 : 2400;

    const ring = () => {
      playRingPulse(frequency);
      setTimeout(() => playRingPulse(frequency), 350);
    };

    ring();
    ringInterval = setInterval(ring, delay);
  } catch (error) {
    console.warn("Ringtone could not play:", error);
  }
}

function startCallTimer() {
  if (callTimerInterval) return;

  stopCallRingtone();
  callConnectedAt = Date.now();

  const timer = $("callTimer");
  if (timer) {
    timer.textContent = "00:00";
    timer.classList.remove("hidden");
  }

  callStatus("Connected");

  callTimerInterval = setInterval(() => {
    if (!callConnectedAt) return;

    const seconds = Math.floor((Date.now() - callConnectedAt) / 1000);
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    if (timer) {
      timer.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(remaining).padStart(2, "0");
    }
  }, 1000);
}

function stopCallTimer() {
  if (callTimerInterval) clearInterval(callTimerInterval);
  callTimerInterval = null;
  callConnectedAt = null;

  const timer = $("callTimer");
  if (timer) {
    timer.textContent = "00:00";
    timer.classList.add("hidden");
  }
}

function showCallModal() {
  $("callModal")?.classList.remove("hidden");
}

function hideCallModal() {
  $("callModal")?.classList.add("hidden");
}

function setCallButtons(mode) {
  $("callAccept").classList.toggle("hidden", mode !== "incoming");
  $("callReject").classList.toggle("hidden", mode !== "incoming");
  $("callEnd").classList.toggle("hidden", mode === "incoming");
}

function createPeerConnection() {
  peerConnection = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" }
    ]
  });

  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  peerConnection.ontrack = event => {
    const stream = event.streams?.[0] || new MediaStream([event.track]);
    const audio = $("remoteAudio");
    const video = $("remoteVideo");

    if (audio) {
      audio.srcObject = stream;
      audio.muted = false;
      audio.volume = 1;
      audio.play().catch(error => {
        console.warn("Remote audio playback blocked:", error);
      });
    }

    if (video && event.track.kind === "video") {
      video.srcObject = stream;
      video.play().catch(error => {
        console.warn("Remote video playback blocked:", error);
      });
    }
  };

  peerConnection.onicecandidate = event => {
    if (!event.candidate || !socket || !socket.connected) return;

    if (activeCallId) {
      socket.emit("call:ice", {
        callId: activeCallId,
        candidate: event.candidate
      });
    } else {
      queuedLocalCandidates.push(event.candidate);
    }
  };

  peerConnection.onconnectionstatechange = () => {
    if (!peerConnection) return;

    const state = peerConnection.connectionState;

    if (state === "connected") {
      startCallTimer();
    } else if (state === "connecting") {
      callStatus("Connecting...");
    } else if (state === "failed") {
      callStatus("Connection failed");
      finishVoiceCall(true);
    }
  };
}

function flushLocalCandidates() {
  if (!activeCallId || !socket) return;

  queuedLocalCandidates.forEach(candidate => {
    socket.emit("call:ice", {
      callId: activeCallId,
      candidate
    });
  });

  queuedLocalCandidates = [];
}

async function addRemoteCandidate(candidate) {
  if (!peerConnection || !peerConnection.remoteDescription) {
    queuedIceCandidates.push(candidate);
    return;
  }

  try {
    await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (error) {
    console.error("ICE candidate error:", error);
  }
}

async function flushRemoteCandidates() {
  const candidates = queuedIceCandidates;
  queuedIceCandidates = [];

  for (const candidate of candidates) {
    await addRemoteCandidate(candidate);
  }
}

async function startCall(isVideo = false) {
  if (!currentChat || !socket || !socket.connected) {
    toast("Chat connection is not ready");
    return;
  }

  if (currentChat.isGroup) {
    toast("Voice calls currently support one-to-one chats");
    return;
  }

  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    toast("Camera and microphone require HTTPS or localhost");
    return;
  }

  if (activeCallId || incomingCall) {
    toast("You are already handling a call");
    return;
  }

  const other = otherOf(currentChat);
  if (!other || !other._id) {
    toast("Could not find the other user");
    return;
  }

  try {
    callRole = "caller";
    activeCallType = isVideo ? "video" : "audio";
    queuedIceCandidates = [];
    queuedLocalCandidates = [];

    localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: isVideo ? { facingMode: "user" } : false
    });

    const localVideo = $("localVideo");
    if (localVideo && isVideo) {
      localVideo.srcObject = localStream;
      localVideo.play().catch(() => {});
    }

    $("videoStage")?.classList.toggle("hidden", !isVideo);
    $("videoControls")?.classList.toggle("hidden", !isVideo);

    createPeerConnection();

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    $("callName").textContent = nameOf(other);
    callStatus("Calling...");
    setCallButtons("outgoing");
    showCallModal();
    startCallRingtone("outgoing");

    socket.emit("call:start", {
      chatId: String(currentChat._id),
      toUserId: String(other._id),
      callType: activeCallType,
      offer: peerConnection.localDescription
    }, result => {
      if (!result || !result.ok) {
        toast(result?.error || "Could not start call");
        finishVoiceCall(false);
        return;
      }

      activeCallId = result.callId;
      flushLocalCandidates();
    });

  } catch (error) {
    console.error("Could not start voice call:", error);
    toast(error.message || "Microphone access failed");
    finishVoiceCall(false);
  }
}

async function acceptVoiceCall() {
  if (!incomingCall || !socket || !socket.connected) return;

  const call = incomingCall;

  try {
    stopCallRingtone();
    callRole = "callee";
    activeCallId = call.callId;
    activeCallType = call.callType === "video" ? "video" : "audio";
    queuedIceCandidates = [];
    queuedLocalCandidates = [];

    localStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: activeCallType === "video" ? { facingMode: "user" } : false
    });

    const localVideo = $("localVideo");
    if (localVideo && activeCallType === "video") {
      localVideo.srcObject = localStream;
      localVideo.play().catch(() => {});
    }

    $("videoStage")?.classList.toggle("hidden", activeCallType !== "video");
    $("videoControls")?.classList.toggle("hidden", activeCallType !== "video");

    createPeerConnection();

    await peerConnection.setRemoteDescription(
      new RTCSessionDescription(call.offer)
    );

    await flushRemoteCandidates();

    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    socket.emit("call:accept", {
      callId: activeCallId,
      answer: peerConnection.localDescription
    }, result => {
      if (!result || !result.ok) {
        toast(result?.error || "Could not accept call");
        finishVoiceCall(true);
        return;
      }

      incomingCall = null;
      $("callName").textContent = call.fromName || "CHATI user";
      callStatus("Connecting...");
      setCallButtons("outgoing");
      flushLocalCandidates();
    });

  } catch (error) {
    console.error("Could not accept voice call:", error);
    toast(error.message || "Could not access microphone");
    finishVoiceCall(true);
  }
}

function toggleCallMicrophone() {
  if (!localStream) return;
  const track = localStream.getAudioTracks()[0];
  if (!track) return;
  track.enabled = !track.enabled;
  $("muteCallBtn").textContent = track.enabled ? "Mute mic" : "Unmute mic";
}

function toggleCallCamera() {
  if (!localStream) return;
  const track = localStream.getVideoTracks()[0];
  if (!track) return;
  track.enabled = !track.enabled;
  $("cameraCallBtn").textContent = track.enabled ? "Turn camera off" : "Turn camera on";
}

async function switchCallCamera() {
  if (!localStream || !peerConnection) return;
  const oldTrack = localStream.getVideoTracks()[0];
  if (!oldTrack) return;

  try {
    const currentFacing = oldTrack.getSettings().facingMode;
    const nextFacing = currentFacing === "environment" ? "user" : "environment";
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: nextFacing } },
      audio: false
    });

    const newTrack = newStream.getVideoTracks()[0];
    const sender = peerConnection.getSenders().find(item =>
      item.track && item.track.kind === "video"
    );

    if (!newTrack || !sender) {
      newStream.getTracks().forEach(track => track.stop());
      return;
    }

    await sender.replaceTrack(newTrack);
    localStream.removeTrack(oldTrack);
    oldTrack.stop();
    localStream.addTrack(newTrack);

    const preview = $("localVideo");
    if (preview) preview.srcObject = localStream;
  } catch (error) {
    console.error("Camera switch failed:", error);
    toast("Could not switch camera");
  }
}

function rejectVoiceCall() {
  if (incomingCall && socket) {
    socket.emit("call:reject", { callId: incomingCall.callId });
  }

  finishVoiceCall(false);
}

function finishVoiceCall(notifyOther = true) {
  const callId = activeCallId || incomingCall?.callId;

  stopCallRingtone();
  stopCallTimer();

  if (notifyOther && callId && socket && socket.connected) {
    socket.emit("call:end", { callId });
  }

  if (peerConnection) {
    peerConnection.ontrack = null;
    peerConnection.onicecandidate = null;
    peerConnection.close();
    peerConnection = null;
  }

  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }

  const audio = $("remoteAudio");
  if (audio) audio.srcObject = null;

  const remoteVideo = $("remoteVideo");
  const localVideo = $("localVideo");
  if (remoteVideo) remoteVideo.srcObject = null;
  if (localVideo) localVideo.srcObject = null;

  $("videoStage")?.classList.add("hidden");
  $("videoControls")?.classList.add("hidden");
  $("muteCallBtn").textContent = "Mute mic";
  $("cameraCallBtn").textContent = "Turn camera off";

  activeCallType = "audio";
  activeCallId = null;
  incomingCall = null;
  callRole = null;
  queuedIceCandidates = [];
  queuedLocalCandidates = [];

  hideCallModal();
}

function setupCallSocketEvents() {
  socket.on("call:incoming", data => {
    if (!data || activeCallId || incomingCall) return;

    incomingCall = data;
    $("callName").textContent = data.fromName || "CHATI user";
    callStatus(data.callType === "video" ? "Incoming video call..." : "Incoming voice call...");
    setCallButtons("incoming");
    showCallModal();
    startCallRingtone("incoming");
  });

  socket.on("call:accepted", async data => {
    if (!data || data.callId !== activeCallId || !peerConnection) return;

    try {
      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(data.answer)
      );
      await flushRemoteCandidates();
      stopCallRingtone();
      callStatus("Connecting...");
    } catch (error) {
      console.error("Call answer error:", error);
      finishVoiceCall(true);
    }
  });

  socket.on("call:ice", data => {
    if (!data) return;

    if (data.callId === activeCallId) {
      addRemoteCandidate(data.candidate);
    } else if (incomingCall && data.callId === incomingCall.callId) {
      queuedIceCandidates.push(data.candidate);
    }
  });

  socket.on("call:rejected", data => {
    if (!data || data.callId !== activeCallId) return;
    toast("Call declined");
    finishVoiceCall(false);
  });

  socket.on("call:ended", data => {
    const currentId = activeCallId || incomingCall?.callId;
    if (!data || data.callId !== currentId) return;

    toast("Call ended");
    finishVoiceCall(false);
  });
}


/* CLERK */

const b64 = PK.split("_")[2];
const domain = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)).slice(0, -1);

const s = document.createElement("script");
s.async = true;
s.crossOrigin = "anonymous";
s.setAttribute("data-clerk-publishable-key", PK);
s.src = "https://" + domain + "/npm/@clerk/clerk-js@5/dist/clerk.browser.js";
s.onload = start;
document.head.appendChild(s);

/* HELPERS */

async function api(path, opts = {}) {
  const token = await window.Clerk.session.getToken();

  const res = await fetch(API + "/api" + path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      ...(opts.headers || {})
    },
  });

  const data = await res.json();

  if (!res.ok) throw new Error(data.error || "Request failed");

  return data;
}

async function uploadMedia(file) {
  const token = await window.Clerk.session.getToken();
  const body = new FormData();
  body.append("file", file);

  const res = await fetch(API + "/api/media/upload", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function nameOf(u) {
  return (u && (u.name || u.email)) || "Unknown";
}

function initials(n) {
  return n.split(/[ ,@.]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function colorFor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return COLORS[h % COLORS.length];
}

function avatar(user, size) {
  const n = nameOf(user);
  const a = el("div", "avatar" + (size ? " " + size : ""));

  if (user && user.avatar) {
    const img = el("img");
    img.src = user.avatar;
    img.alt = n;
    a.appendChild(img);
  } else {
    a.textContent = initials(n);
    a.style.backgroundColor = colorFor(n);
  }

  return a;
}

function fmtTime(d) {
  return d ? new Date(d).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  }) : "";
}

function fmtAgo(d) {
  if (!d) return "";

  const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);

  if (mins < 1) return "now";
  if (mins < 60) return mins + "min";
  if (mins < 1440) return Math.floor(mins / 60) + "h";

  return new Date(d).toLocaleDateString([], {
    day: "numeric",
    month: "short"
  });
}

function dayLabel(d) {
  const dt = new Date(d);

  return dt.toDateString() === new Date().toDateString()
    ? "Today, " + dt.toLocaleDateString([], { day: "numeric", month: "long" })
    : dt.toLocaleDateString([], { weekday: "short", day: "numeric", month: "long" });
}

function toast(msg) {
  let t = $("toast");

  if (!t) {
    t = el("div");
    t.id = "toast";
    document.body.appendChild(t);
  }

  t.textContent = msg;
  t.className = "show";

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ""), 2200);
}

function previewOf(c) {
  const m = c.lastMessage;
  if (!m) return "No messages yet";
  const labels = { image: "📷 Photo", video: "🎥 Video", audio: "🎤 Audio", file: "📎 File" };
  if (m.type && labels[m.type]) return labels[m.type] + (m.text ? " " + m.text : "");
  return m.text || "";
}

/* GROUPS */

/* GROUP PHOTO */

var groupDraftPhoto = null;
var avatarPicker = null;

function pickImage() {
  return new Promise((resolve) => {
    if (!avatarPicker) {
      avatarPicker = document.createElement("input");
      avatarPicker.type = "file";
      avatarPicker.accept = "image/*";
      avatarPicker.hidden = true;
      document.body.appendChild(avatarPicker);
    }
    avatarPicker.value = "";
    avatarPicker.onchange = () => resolve(avatarPicker.files[0] || null);
    avatarPicker.click();
  });
}

// Crop to a centered square and shrink, so uploads stay small
function squareImage(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error("Could not read that image"));
        resolve(new File([blob], "group.jpg", { type: "image/jpeg" }));
      }, "image/jpeg", 0.85);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file is not a valid image"));
    };
    img.src = url;
  });
}

async function setGroupPhoto(chatId, file) {
  const up = await uploadMedia(file);
  return api("/groups/" + chatId, {
    method: "PATCH",
    body: JSON.stringify({ avatar: up.url })
  });
}

// Used by the New group screen: create the group, then attach the chosen photo
async function createGroupApi(path, opts) {
  const chat = await api(path, opts);
  if (!groupDraftPhoto) return chat;
  try {
    return await setGroupPhoto(chat._id, groupDraftPhoto);
  } catch (err) {
    toast("Group created, but the photo failed: " + err.message);
    return chat;
  }
}

function groupPhotoNode(chat) {
  const box = el("div", "gi-photo");
  const label = chat.name || "Group";
  if (chat.avatar) {
    const img = el("img");
    img.src = chat.avatar;
    img.alt = label;
    box.appendChild(img);
  } else {
    box.textContent = initials(label);
    box.style.backgroundColor = colorFor(label);
  }
  return box;
}

// Group info screen: photo, members, leave
async function openGroupInfo() {
  if (!currentChat || !currentChat.isGroup) return;

  const old = document.getElementById("groupInfo");
  if (old) old.remove();

  let chat;
  try {
    chat = await api("/groups/" + currentChat._id);
  } catch (err) {
    return toast(err.message);
  }

  const adminIds = new Set((chat.admins || []).map((a) => String(a._id || a)));
  const isAdmin = adminIds.has(String(me.id));

  const modal = document.createElement("div");
  modal.id = "groupInfo";
  modal.className = "profile-modal";
  modal.innerHTML = `
    <div class="profile-card group-card">
      <button class="profile-close" id="giClose" type="button">×</button>
      <div id="giPhotoBox" class="gi-photo-box"></div>
      <button id="giChange" class="gi-change" type="button">Change photo</button>
      <h3 id="giName"></h3>
      <p id="giCount"></p>
      <div id="giMembers" class="group-list"></div>
      <button id="giLeave" class="group-create gi-leave" type="button">Leave group</button>
    </div>`;
  document.body.appendChild(modal);

  const $g = (id) => modal.querySelector("#" + id);
  const close = () => modal.remove();
  $g("giClose").onclick = close;
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  function paint() {
    const box = $g("giPhotoBox");
    box.innerHTML = "";
    box.appendChild(groupPhotoNode(chat));
    $g("giName").textContent = chat.name || "Group";
    $g("giCount").textContent = chat.members.length + " members";

    const list = $g("giMembers");
    list.innerHTML = "";
    chat.members.forEach((m) => {
      const row = el("div", "group-row");
      row.appendChild(avatar(m));
      const info = el("div", "group-row-info");
      const you = String(m._id) === String(me.id) ? " (you)" : "";
      info.appendChild(el("div", "group-row-name", nameOf(m) + you));
      if (m.email) info.appendChild(el("div", "group-row-email", m.email));
      row.appendChild(info);
      if (adminIds.has(String(m._id))) row.appendChild(el("span", "group-row-act", "Admin"));
      list.appendChild(row);
    });
  }
  paint();

  const change = $g("giChange");
  if (!isAdmin) change.style.display = "none";

  change.onclick = async () => {
    const file = await pickImage();
    if (!file) return;
    change.disabled = true;
    change.textContent = "Uploading...";
    try {
      const small = await squareImage(file, 512);
      const updated = await setGroupPhoto(chat._id, small);
      chat = updated;
      if (currentChat && String(currentChat._id) === String(updated._id)) {
        currentChat.avatar = updated.avatar;
      }
      chatsKey = "";
      loadChats().catch(() => {});
      paint();
      toast("Group photo updated");
    } catch (err) {
      toast(err.message);
    }
    change.disabled = false;
    change.textContent = "Change photo";
  };

  $g("giLeave").onclick = async () => {
    if (!confirm("Leave this group?")) return;
    try {
      await api("/groups/" + chat._id + "/leave", { method: "POST" });
      close();
      if (currentChat && String(currentChat._id) === String(chat._id)) $("back").click();
      chatsKey = "";
      loadChats().catch(() => {});
    } catch (err) {
      toast(err.message);
    }
  };
}

function openGroupModal() {
  const old = document.getElementById("groupModal");
  if (old) old.remove();

  groupDraftPhoto = null;
  const picked = new Map();
  let results = [];
  const uidOf = (u) => String(u._id || u.id);

  const modal = document.createElement("div");
  modal.id = "groupModal";
  modal.className = "profile-modal";
  modal.innerHTML = `
    <div class="profile-card group-card">
      <button class="profile-close" id="groupClose" type="button">×</button>
      <h2>New group</h2>
      <div class="group-photo-row">
        <button type="button" id="groupPhoto" class="group-photo" aria-label="Choose group photo">${ICON.camera}</button>
        <span>Group photo (optional)</span>
      </div>
      <div class="profile-fields">
        <label for="groupName">Group name</label>
        <input id="groupName" type="text" maxlength="60" placeholder="e.g. Weekend plans" autocomplete="off" />
        <label for="groupSearch">Add people</label>
        <input id="groupSearch" type="text" placeholder="Type an email to search" autocomplete="off" />
      </div>
      <div id="groupPicked" class="group-picked"></div>
      <div id="groupList" class="group-list"></div>
      <button id="groupCreate" class="group-create" type="button">Create group</button>
    </div>`;
  document.body.appendChild(modal);

  const $m = (id) => modal.querySelector("#" + id);
  const close = () => modal.remove();
  $m("groupClose").onclick = close;

  $m("groupPhoto").onclick = async () => {
    const file = await pickImage();
    if (!file) return;
    try {
      groupDraftPhoto = await squareImage(file, 512);
      const btn = $m("groupPhoto");
      btn.style.backgroundImage = "url(" + URL.createObjectURL(groupDraftPhoto) + ")";
      btn.classList.add("has-photo");
    } catch (err) {
      toast(err.message);
    }
  };
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  function render() {
    const pk = $m("groupPicked");
    pk.innerHTML = "";
    picked.forEach((u, id) => {
      const chip = el("button", "group-chip", nameOf(u) + " ×");
      chip.type = "button";
      chip.onclick = () => { picked.delete(id); render(); };
      pk.appendChild(chip);
    });

    const list = $m("groupList");
    list.innerHTML = "";
    const q = $m("groupSearch").value.trim().toLowerCase();
    const fromSearch = new Set(results.map(uidOf));
    const contacts = chatsCache.filter((c) => !c.isGroup).map((c) => otherOf(c));

    const seen = new Set();
    const shown = [];
    results.concat(contacts).forEach((u) => {
      const id = uidOf(u);
      if (seen.has(id) || id === String(me.id) || picked.has(id)) return;
      seen.add(id);
      const text = (nameOf(u) + " " + (u.email || "")).toLowerCase();
      if (!q || fromSearch.has(id) || text.includes(q)) shown.push(u);
    });

    if (!shown.length) {
      list.appendChild(el("div", "group-empty", q ? "No one found. Try the full email." : "Search for people by email."));
      return;
    }

    shown.forEach((u) => {
      const row = el("div", "group-row");
      row.appendChild(avatar(u));
      const info = el("div", "group-row-info");
      info.appendChild(el("div", "group-row-name", nameOf(u)));
      if (u.email) info.appendChild(el("div", "group-row-email", u.email));
      row.appendChild(info);
      row.appendChild(el("span", "group-row-act", "Add"));
      row.onclick = () => { picked.set(uidOf(u), u); render(); };
      list.appendChild(row);
    });
  }

  let timer = null;
  $m("groupSearch").oninput = () => {
    clearTimeout(timer);
    const q = $m("groupSearch").value.trim();
    if (q.length < 3) { results = []; render(); return; }
    render();
    timer = setTimeout(async () => {
      try {
        const res = await api("/users/search?email=" + encodeURIComponent(q));
        results = Array.isArray(res) ? res : (res.users || []);
        render();
      } catch (err) { /* ignore search errors */ }
    }, 350);
  };

  $m("groupCreate").onclick = async () => {
    const name = $m("groupName").value.trim();
    if (!name) return toast("Give the group a name");
    if (!picked.size) return toast("Add at least one person");

    const btn = $m("groupCreate");
    btn.disabled = true;

    try {
      const chat = await createGroupApi("/groups", {
        method: "POST",
        body: JSON.stringify({ name, memberIds: [...picked.keys()] })
      });
      close();
      chatsKey = "";
      await loadChats();
      openChat(chat);
    } catch (err) {
      toast(err.message);
      btn.disabled = false;
    }
  };

  render();
  $m("groupName").focus();
}

function otherOf(chat) {
  if (chat.isGroup) {
    return { _id: String(chat._id), name: chat.name || "Group", avatar: chat.avatar || "" };
  }
  return chat.members.find((m) => m._id !== me.id) || chat.members[0];
}

function isOnline(user) {
  return user && onlineUsers.has(String(user._id));
}

function lastSeenText(user) {
  const value = presenceLastSeen.has(String(user._id))
    ? presenceLastSeen.get(String(user._id))
    : user.lastSeen;

  if (!value) return "Offline";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Offline";

  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  if (date.toDateString() === today) {
    return "Last seen today at " + date.toLocaleTimeString([], {
      hour: "2-digit", minute: "2-digit"
    });
  }

  if (date.toDateString() === yesterday) {
    return "Last seen yesterday at " + date.toLocaleTimeString([], {
      hour: "2-digit", minute: "2-digit"
    });
  }

  return "Last seen " + date.toLocaleDateString([], {
    day: "numeric", month: "short"
  }) + " at " + date.toLocaleTimeString([], {
    hour: "2-digit", minute: "2-digit"
  });
}

function updateChatHeader() {
  if (currentChat && currentChat.isGroup) {
    const gs = $("chatStatus");
    if (gs) {
      gs.textContent = currentChat.members.length + " members · tap for info";
      gs.className = "chat-presence offline";
    }
    return;
  }

  if (!currentChat) return;

  const person = otherOf(currentChat);
  const status = $("chatStatus");

  if (!status || !person) return;

  const personId = String(person._id || person.id);

  if (typingUsers.has(personId)) {
    status.textContent = "typing...";
    status.className = "chat-presence typing";
    return;
  }

  if (isOnline(person)) {
    status.textContent = "● Online";
    status.className = "chat-presence online";
  } else {
    status.textContent = lastSeenText(person);
    status.className = "chat-presence offline";
  }
}

/* PROFILE PICTURES */

function setProfilePreview(src) {
  const preview = $("profilePreview");
  preview.innerHTML = "";

  if (src) {
    const img = el("img");
    img.src = src;
    img.alt = "Profile picture";
    preview.appendChild(img);
  } else {
    const fallback = el("div", "profile-initials", initials(nameOf(me)));
    fallback.style.backgroundColor = colorFor(nameOf(me));
    preview.appendChild(fallback);
  }
}

function openProfile() {
  pendingAvatar = me.avatar || "";

  $("profileName").textContent = nameOf(me);
  $("profileEmail").textContent = me.email || "";
  $("profileNameInput").value = me.name || "";
  $("profilePhoneInput").value = me.phone || "";
  $("profileAboutInput").value = me.about || "";

  setProfilePreview(pendingAvatar);
  $("profileModal").classList.remove("hidden");
}

function closeProfile() {
  $("profileModal").classList.add("hidden");
  pendingAvatar = null;
}

async function resizeAvatar(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Image must be smaller than 8MB");
  }

  const image = new Image();
  const url = URL.createObjectURL(file);

  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    const size = 256;

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");
    const crop = Math.min(image.width, image.height);
    const x = (image.width - crop) / 2;
    const y = (image.height - crop) / 2;

    ctx.drawImage(image, x, y, crop, crop, 0, 0, size, size);

    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function wireProfile() {
  $("profileBtn").onclick = openProfile;
  $("profileClose").onclick = closeProfile;

  $("profileModal").onclick = (e) => {
    if (e.target.id === "profileModal") closeProfile();
  };

  $("chooseAvatar").onclick = () => $("avatarFile").click();

  $("avatarFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      pendingAvatar = await resizeAvatar(file);
      setProfilePreview(pendingAvatar);
    } catch (err) {
      toast(err.message || "Could not load image");
    }

    e.target.value = "";
  };

  $("removeAvatar").onclick = () => {
    pendingAvatar = "";
    setProfilePreview("");
  };

  $("saveAvatar").onclick = async () => {
    if (pendingAvatar === null) return;

    const button = $("saveAvatar");
    button.disabled = true;
    button.textContent = "Saving...";

    try {
      const profile = {
        name: $("profileNameInput").value.trim(),
        phone: $("profilePhoneInput").value.trim(),
        about: $("profileAboutInput").value.trim(),
        avatar: pendingAvatar
      };

      const result = await api("/users/profile", {
        method: "PUT",
        body: JSON.stringify(profile),
      });

      me.name = result.name;
      me.phone = result.phone;
      me.about = result.about;
      me.avatar = result.avatar;

      chatsKey = "";
      msgsKey = "";

      await loadChats();

      if (currentChat) {
        await loadMessages(true);
      }

      closeProfile();
      toast("Profile updated successfully!");
    } catch (err) {
      toast(err.message || "Could not update profile");
    } finally {
      button.disabled = false;
      button.textContent = "Save changes";
    }
  };
}

/* LAYOUT */

function buildShell() {
  $("app").className = "app";

  $("app").innerHTML = `
  <section class="screen list-screen">
    <header class="topbar">
      <h1>Chats</h1>
      <div class="actions">
        <button class="icon-btn" id="searchBtn" aria-label="Search">${ICON.search}</button>
        <button class="icon-btn" data-soon="Camera" aria-label="Camera">${ICON.camera}</button>
        <button class="icon-btn" id="out" aria-label="Menu">${ICON.more}</button>
      </div>
    </header>

    <input id="search" class="search hidden"
      placeholder="Search by email to start a chat..."
      autocomplete="off" />

    <div id="results"></div>
    <section class="stories" id="stories"></section>
    <nav class="pills" id="pills"></nav>
    <main class="chat-list" id="chats"></main>
    <main class="updates-page hidden" id="updatesPage">
      <div class="updates-intro">
        <h2>Status</h2>
        
      </div>

      <div class="updates-create">
        <div class="updates-own-avatar" id="myStatusAvatar"></div>
        <div class="updates-create-text">
          <b>My status</b>
          <span id="myStatusCaption">Tap to add a status</span>
        </div>
        <button class="updates-add status-write" id="statusTextBtn" aria-label="Write text status">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20z"/>
            <path d="M14.5 6.5l3 3"/>
          </svg>
        </button>
        <button class="updates-add status-camera" id="statusPhotoBtn" aria-label="Add photo or video">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <circle cx="12" cy="13" r="4"/>
          </svg>
        </button>
      </div>

      <input id="statusImageInput" type="file" accept="image/*" hidden />
      <input id="statusVideoInput" type="file" accept="video/*" hidden />

      <div class="updates-section">
        <h3>Recent updates</h3>
        <div id="recentStatuses"></div>
      </div>

      <div class="updates-section">
        <h3>Viewed updates</h3>
        <div id="viewedStatuses"></div>
      </div>

      <div id="statusViewer" class="status-viewer hidden">
        <div class="status-viewer-top">
          <div id="statusProgress" class="status-progress"></div>
          <div class="status-viewer-user">
            <b id="statusViewerName"></b>
            <span id="statusViewerTime"></span>
          </div>
          <button id="statusViewerClose" class="status-viewer-close">×</button>
        </div>
        <button id="statusPrevious" class="status-side previous">‹</button>
        <div id="statusViewerContent" class="status-viewer-content"></div>
        <button id="statusNext" class="status-side next">›</button>
        <div class="status-viewer-bottom" id="statusViewerCaption"></div>
      </div>
    </main>

    <footer class="bottom-nav">
      <div class="tabs">
        <button class="tab active" data-page="chats">${ICON.chats}<span>Chats</span></button>
        <button class="tab" data-soon="Calls">${ICON.call}<span>Call</span></button>
        <button class="tab" data-page="updates">${ICON.updates}<span>Updates</span></button>
        <button class="tab" id="profileBtn">${ICON.profile}<span>Profile</span></button>
      </div>
      <button class="fab" id="fab" aria-label="New chat">${ICON.plus}</button>
    </footer>
  </section>

  <section class="screen chat-screen">
    <header class="chat-head">
      <button class="icon-btn plain" id="back" aria-label="Back">${ICON.back}</button>
      <div class="head-title"><b id="title"></b><div id="chatStatus" class="chat-presence offline">Offline</div></div>
      <div class="actions">
        <button class="icon-btn plain" id="voiceCallBtn" aria-label="Voice call">${ICON.call}</button>
        <button class="icon-btn plain" id="videoCallBtn" aria-label="Video call">${ICON.clip}</button>
        <button class="icon-btn plain" data-soon="Chat options" aria-label="More">${ICON.more}</button>
      </div>
    </header>

    <div id="messages" class="messages"></div>

    <div class="attach">
      <button data-pick="file">${ICON.files}<span>Files</span></button>
      <button data-pick="image">${ICON.image}<span>Images</span></button>
      <button data-pick="audio">${ICON.audio}<span>Audio</span></button>
      <button data-pick="video">${ICON.clip}<span>Video</span></button>
    </div>

    <form id="form" class="composer">
      <input id="text" placeholder="Type message..." autocomplete="off" />
      <button class="send" type="submit" aria-label="Send">${ICON.send}</button>
    </form>
  </section>

  <div id="profileModal" class="profile-modal hidden">
    <div class="profile-card">
      <button id="profileClose" class="profile-close">×</button>
      <h2>Your profile</h2>
      <div id="profilePreview" class="profile-preview"></div>
      <h3 id="profileName"></h3>
      <p id="profileEmail"></p>

      <div class="profile-fields">
        <label for="profileNameInput">Display name</label>
        <input id="profileNameInput" type="text" maxlength="60" placeholder="Your name" />

        <label for="profilePhoneInput">Phone number</label>
        <input id="profilePhoneInput" type="tel" maxlength="30" placeholder="Your phone number" />

        <label for="profileAboutInput">About</label>
        <textarea id="profileAboutInput" maxlength="160" rows="3" placeholder="Tell people about yourself"></textarea>
      </div>

      <input id="avatarFile" type="file" accept="image/*" hidden />

      <button id="chooseAvatar" class="profile-button">Choose photo</button>
      <button id="removeAvatar" class="profile-remove">Remove photo</button>
      <button id="saveAvatar" class="profile-save">Save changes</button>
    </div>
  </div>

  <div id="callModal" class="call-modal hidden">
    <div class="call-card">
      <div class="call-avatar">${ICON.call}</div>
      <h2 id="callName">CHATI user</h2>
      <p id="callStatus">Calling...</p>
      <div id="callTimer" class="call-timer hidden">00:00</div>
      <div id="videoStage" class="video-stage hidden">
        <video id="remoteVideo" autoplay playsinline muted></video>
        <video id="localVideo" autoplay playsinline muted></video>
      </div>
      <audio id="remoteAudio" autoplay playsinline></audio>
      <div id="videoControls" class="video-controls hidden">
        <button id="muteCallBtn" type="button">Mute mic</button>
        <button id="cameraCallBtn" type="button">Turn camera off</button>
        <button id="switchCameraBtn" type="button">Switch camera</button>
      </div>
      <div class="call-actions">
        <button id="callAccept" class="call-accept hidden">Accept</button>
        <button id="callReject" class="call-reject hidden">Decline</button>
        <button id="callEnd" class="call-end">End call</button>
      </div>
    </div>
  </div>`;

  wire();
}

/* EVENTS */

function wire() {
  document.querySelectorAll(".tab[data-page]").forEach(button => {
    button.onclick = () => {
      const page = button.dataset.page;
      document.querySelectorAll(".tab[data-page]").forEach(tab =>
        tab.classList.toggle("active", tab === button)
      );

      const updates = page === "updates";
      $("updatesPage").classList.toggle("hidden", !updates);
      $("stories").classList.toggle("hidden", updates);
      $("pills").classList.toggle("hidden", updates);
      $("chats").classList.toggle("hidden", updates);
      $("search").classList.add("hidden");
      $("results").innerHTML = "";
      $("fab").classList.toggle("hidden", updates);
      document.querySelector(".topbar h1").textContent = updates ? "Updates" : "Chats";

      if (updates) loadStatuses().catch(err => toast(err.message));
    };
  });

  $("statusTextBtn").onclick = createTextStatus;
  $("statusPhotoBtn").onclick = () => {
    const choice = confirm("Choose OK for a photo, or Cancel for a video.");
    $(choice ? "statusImageInput" : "statusVideoInput").click();
  };

  $("statusImageInput").onchange = event => {
    const file = event.target.files[0];
    if (file) createMediaStatus(file, "image");
    event.target.value = "";
  };

  $("statusVideoInput").onchange = event => {
    const file = event.target.files[0];
    if (file) createMediaStatus(file, "video");
    event.target.value = "";
  };

  $("statusViewerClose").onclick = closeStatusViewer;
  $("statusPrevious").onclick = () => showStatusAt(statusViewerIndex - 1);
  $("statusNext").onclick = () => showStatusAt(statusViewerIndex + 1);

  document.querySelectorAll("[data-soon]").forEach((b) => {
    b.onclick = () => toast(b.dataset.soon + " is coming soon");
  });

  wireProfile();

  $("voiceCallBtn").onclick = () => startCall(false);
  $("videoCallBtn").onclick = () => startCall(true);
  $("muteCallBtn").onclick = toggleCallMicrophone;
  $("cameraCallBtn").onclick = toggleCallCamera;
  $("switchCameraBtn").onclick = switchCallCamera;
  $("callAccept").onclick = acceptVoiceCall;
  $("callReject").onclick = rejectVoiceCall;
  $("callEnd").onclick = () => finishVoiceCall(true);


  $("searchBtn").onclick = toggleSearch;
  $("fab").onclick = toggleSearch;

  $("out").onclick = () => {
    if (confirm("Sign out?")) {
      window.Clerk.signOut().then(() => location.reload());
    }
  };

  let searchTimer;

  $("search").oninput = () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(async () => {
      const q = $("search").value.trim();
      const box = $("results");

      box.innerHTML = "";
      if (q.length < 3) return;

      try {
        const users = await api("/users/search?email=" + encodeURIComponent(q));

        users.forEach((u) => {
          const row = el("div", "chat-item");
          row.appendChild(avatar(u));

          const body = el("div", "chat-body");
          body.appendChild(el("div", "chat-name", nameOf(u)));
          body.appendChild(el("div", "chat-msg", u.email));

          row.appendChild(body);

          row.onclick = async () => {
            const chat = await api("/chats", {
              method: "POST",
              body: JSON.stringify({ userId: u._id })
            });

            $("search").value = "";
            $("search").classList.add("hidden");
            box.innerHTML = "";

            openChat(chat);
          };

          box.appendChild(row);
        });

        if (!users.length) {
          box.appendChild(el("div", "empty", "No users found"));
        }
      } catch (e) {
        toast(e.message);
      }
    }, 300);
  };

  $("text").oninput = () => {
    if (!currentChat || !socket || !socket.connected) return;

    const text = $("text").value.trim();

    if (!text) {
      stopTyping();
      return;
    }

    if (!typingActive) {
      console.log("FRONTEND SENDING TYPING:", currentChat._id);
      socket.emit("typing", {
        chatId: String(currentChat._id),
        isTyping: true
      });
      typingActive = true;
    }

    clearTimeout(typingTimer);
    typingTimer = setTimeout(stopTyping, 1200);
  };

  $("form").onsubmit = async (e) => {
    e.preventDefault();

    stopTyping();

    const text = $("text").value.trim();
    if (!text || !currentChat) return;

    $("text").value = "";

    try {
      await api("/chats/" + currentChat._id + "/messages", {
        method: "POST",
        body: JSON.stringify({ text })
      });

      await loadMessages(true);
      loadChats();
    } catch (err) {
      toast(err.message);
    }
  };

  // Attach bar: pick a file, upload it, send it as a message
  const picker = document.createElement("input");
  picker.type = "file";
  picker.hidden = true;
  document.body.appendChild(picker);

  const PICK_ACCEPT = { file: "*/*", image: "image/*", audio: "audio/*", video: "video/*" };

  document.querySelector(".attach").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-pick]");
    if (!btn || !currentChat) return;
    picker.accept = PICK_ACCEPT[btn.dataset.pick] || "*/*";
    picker.value = "";
    picker.click();
  });

  picker.onchange = async () => {
    const file = picker.files[0];
    if (!file || !currentChat) return;

    if (file.size > 25 * 1024 * 1024) {
      toast("File too large (max 25 MB)");
      return;
    }

    const chatId = currentChat._id;
    toast("Uploading " + file.name + "...");

    try {
      const up = await uploadMedia(file);

      await api("/chats/" + chatId + "/messages", {
        method: "POST",
        body: JSON.stringify({
          type: up.kind,
          mediaUrl: up.url,
          fileName: up.name,
          fileSize: up.size
        })
      });

      await loadMessages(true);
      loadChats();
    } catch (err) {
      toast(err.message);
    }
  };

  // Tap the title of a group chat to see its info and change the photo
  const headTitle = document.querySelector(".head-title");
  if (headTitle) {
    headTitle.style.cursor = "pointer";
    headTitle.onclick = () => {
      if (currentChat && currentChat.isGroup) openGroupInfo();
    };
  }

  $("back").onclick = () => {
    stopTyping();

    if (socket && socket.connected && currentChat) {
      socket.emit("leave-chat", String(currentChat._id));
    }

    typingUsers.clear();
    currentChat = null;
    msgsKey = "";
    document.body.classList.remove("chat-open");
    loadChats();
  };
}

function toggleSearch() {
  const input = $("search");

  input.classList.toggle("hidden");

  if (input.classList.contains("hidden")) {
    input.value = "";
    $("results").innerHTML = "";
  } else {
    input.focus();
  }
}

/* START */

async function start() {
  ["auth", "app"].forEach((id) => {
    if (!$(id)) {
      const d = el("div");
      d.id = id;
      document.body.appendChild(d);
    }
  });

  await window.Clerk.load();

  if (!window.Clerk.user) {
    return window.Clerk.mountSignUp($("auth"));
  }

  $("auth").classList.add("hidden");

  buildShell();

  me = await api("/me");

  const token = await window.Clerk.session.getToken();

  socket = io(API, {
    auth: { token },
  });

  setupCallSocketEvents();

  socket.on("connect", () => {
    console.log("CHATI real-time connection established");

    if (currentChat) {
      socket.emit("join-chat", currentChat._id);
    }
  });

  socket.on("connect_error", (err) => {
    console.error("Socket connection error:", err.message);
    toast("Real-time connection failed");
  });

  socket.on("presence-snapshot", (ids) => {
    onlineUsers = new Set((ids || []).map(String));
    renderChats();
    updateChatHeader();
  });

  socket.on("user-status", (data) => {
    if (!data || !data.userId) return;

    const id = String(data.userId);

    if (data.online) {
      onlineUsers.add(id);
      presenceLastSeen.delete(id);
    } else {
      onlineUsers.delete(id);
      if (data.lastSeen) {
        presenceLastSeen.set(id, data.lastSeen);
      }
    }

    renderChats();
    updateChatHeader();
  });

  socket.on("new-message", (data) => {
    if (currentChat && String(currentChat._id) === String(data.chatId)) {
      loadMessages(true).catch(console.error);
    }

    loadChats().catch(console.error);
  });

  // Personal notification also works when the conversation is not open.
  socket.on("chat-notification", () => {
    loadChats().catch(console.error);
  });

    // Group events from the server
  socket.on("group:created", () => {
    chatsKey = "";
    loadChats().catch(console.error);
  });

  socket.on("group:updated", (chat) => {
    chatsKey = "";
    if (currentChat && chat && String(currentChat._id) === String(chat._id)) {
      currentChat = chat;
      $("title").textContent = nameOf(otherOf(currentChat));
      updateChatHeader();
    }
    loadChats().catch(console.error);
  });

  socket.on("group:removed", (data) => {
    if (currentChat && data && String(currentChat._id) === String(data.chatId)) {
      toast("You are no longer in this group");
      $("back").click();
    }
    chatsKey = "";
    loadChats().catch(console.error);
  });
  socket.on("receipt-update", (data) => {
    if (
      currentChat &&
      data &&
      String(currentChat._id) === String(data.chatId)
    ) {
      loadMessages(false).catch(console.error);
    }
  });

  socket.on("user-typing", (data) => {
    console.log("FRONTEND RECEIVED TYPING:", data);
    if (
      !currentChat ||
      !data ||
      String(currentChat._id) !== String(data.chatId)
    ) return;

    const id = String(data.userId);

    if (data.typing) {
      typingUsers.add(id);
    } else {
      typingUsers.delete(id);
    }

    updateChatHeader();
  });

  await loadChats();

  setInterval(() => {
    loadMessages(false).catch(() => {});
    loadChats().catch(() => {});
  }, 3000);
}

/* CHATI UPDATES FEATURE */


let statusTimer = null;
let statusStartedAt = 0;
let statusDuration = 5000;
let statusTouchStartX = 0;
let statusTouchStartY = 0;

function stopStatusTimer() {
  if (statusTimer) {
    clearInterval(statusTimer);
    statusTimer = null;
  }
}

function groupStatuses(statuses) {
  const map = new Map();

  statuses.forEach(status => {
    const user = status.user || {};
    const id = String(user._id || user);

    if (!map.has(id)) map.set(id, { user, items: [] });
    map.get(id).items.push(status);
  });

  return [...map.values()].sort((a, b) =>
    new Date(b.items[b.items.length - 1].createdAt) -
    new Date(a.items[a.items.length - 1].createdAt)
  );
}

async function loadStatuses() {
  statusCache = await api("/status");
  renderStatusSections();
  renderStories();
}

function renderStatusSections() {
  const own = statusCache.filter(status =>
    String(status.user?._id || status.user) === String(me?._id)
  );

  $("myStatusCaption").textContent = own.length
    ? own.length + " status update" +
      (own.length === 1 ? "" : "s") + " · expires after 24 hours"
    : "Tap to add a status";

  const myAvatar = $("myStatusAvatar");
  myAvatar.innerHTML = "";

  if (me?.avatar) {
    const img = el("img");
    img.src = me.avatar;
    img.alt = "My profile photo";
    myAvatar.appendChild(img);
  } else {
    myAvatar.textContent = initials(me?.name || "You");
  }

  myAvatar.classList.toggle("has-status", own.length > 0);

  $("recentStatuses").innerHTML = "";
  $("viewedStatuses").innerHTML = "";

  const contacts = groupStatuses(statusCache.filter(status =>
    String(status.user?._id || status.user) !== String(me?._id)
  ));

  let recentCount = 0;
  let viewedCount = 0;

  contacts.forEach(group => {
    const allViewed = group.items.every(status =>
      (status.viewers || []).some(viewer =>
        String(viewer.user?._id || viewer.user) === String(me?._id)
      )
    );

    const row = el("div", "updates-contact");
    const photo = el("div", "updates-contact-avatar");

    if (group.user.avatar) {
      const img = el("img");
      img.src = group.user.avatar;
      img.alt = nameOf(group.user);
      photo.appendChild(img);
    } else {
      photo.textContent = initials(nameOf(group.user));
      photo.style.background = colorFor(nameOf(group.user));
    }

    photo.classList.toggle("viewed", allViewed);

    const info = el("div", "updates-contact-info");
    info.appendChild(el("b", "", nameOf(group.user)));
    info.appendChild(el("span", "",
      group.items.length + " update" +
      (group.items.length === 1 ? "" : "s") + " · " +
      new Date(group.items[group.items.length - 1].createdAt)
        .toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    ));

    row.append(photo, info);
    row.onclick = () => openStatusGroup(group.items);

    if (allViewed) {
      $("viewedStatuses").appendChild(row);
      viewedCount++;
    } else {
      $("recentStatuses").appendChild(row);
      recentCount++;
    }
  });

  if (!recentCount) {
    $("recentStatuses").appendChild(
      el("div", "updates-empty", "No new updates")
    );
  }

  if (!viewedCount) {
    $("viewedStatuses").appendChild(
      el("div", "updates-empty", "Viewed updates will appear here")
    );
  }
}

async function createTextStatus() {
  const text = prompt("What's on your mind?");
  if (!text || !text.trim()) return;

  try {
    await api("/status", {
      method: "POST",
      body: JSON.stringify({
        type: "text",
        text: text.trim()
      })
    });

    toast("Status posted");
    await loadStatuses();
  } catch (err) {
    toast(err.message);
  }
}

async function createMediaStatus(file, type) {
  if (file.size > 25 * 1024 * 1024) {
    toast("Maximum upload size is 25 MB");
    return;
  }

  try {
    toast("Uploading status...");
    const uploaded = await uploadMedia(file);

    await api("/status", {
      method: "POST",
      body: JSON.stringify({
        type,
        mediaUrl: uploaded.url,
        fileName: uploaded.name || file.name
      })
    });

    toast("Status posted");
    await loadStatuses();
  } catch (err) {
    toast(err.message || "Could not upload status");
  }
}

function openStatusGroup(items) {
  stopStatusTimer();

  statusViewerList = [...items].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );

  showStatusAt(0);
}

function updateStatusProgress() {
  const elapsed = Date.now() - statusStartedAt;
  const progress = Math.min(100, elapsed / statusDuration * 100);

  const bars = $("statusProgress").children;

  Array.from(bars).forEach((bar, i) => {
    const fill = bar.querySelector("span");
    if (!fill) return;

    if (i < statusViewerIndex) {
      fill.style.width = "100%";
    } else if (i === statusViewerIndex) {
      fill.style.width = progress + "%";
    } else {
      fill.style.width = "0%";
    }
  });

  if (elapsed >= statusDuration) {
    stopStatusTimer();
    showStatusAt(statusViewerIndex + 1);
  }
}

function startStatusTimer(duration) {
  stopStatusTimer();

  statusDuration = duration;
  statusStartedAt = Date.now();

  statusTimer = setInterval(updateStatusProgress, 50);
}

function showStatusControls(status, own) {
  const top = $("statusViewer").querySelector(".status-viewer-top");
  const bottom = $("statusViewerCaption");

  let controls = $("statusOwnerControls");

  if (controls) controls.remove();

  if (!own) return;

  controls = el("div", "status-owner-controls");
  controls.id = "statusOwnerControls";

  const viewers = el("button", "status-owner-button",
    "◉ " + (status.viewers || []).length + " views"
  );

  viewers.onclick = () => {
    const names = (status.viewers || []).map(viewer => {
      const person = viewer.user || {};
      return nameOf(person) + " · " +
        new Date(viewer.viewedAt).toLocaleString();
    });

    alert(names.length
      ? "Viewed by:\n\n" + names.join("\n")
      : "Nobody has viewed this status yet."
    );
  };

  const remove = el("button", "status-owner-button status-delete",
    "Delete"
  );

  remove.onclick = async () => {
    if (!confirm("Delete this status permanently?")) return;

    try {
      await api("/status/" + status._id, { method: "DELETE" });

      statusCache = statusCache.filter(
        item => String(item._id) !== String(status._id)
      );

      statusViewerList = statusViewerList.filter(
        item => String(item._id) !== String(status._id)
      );

      toast("Status deleted");

      if (!statusViewerList.length) {
        closeStatusViewer();
      } else {
        showStatusAt(Math.min(
          statusViewerIndex,
          statusViewerList.length - 1
        ));
      }

      renderStatusSections();
      renderStories();
    } catch (err) {
      toast(err.message || "Could not delete status");
    }
  };

  controls.append(viewers, remove);
  top.appendChild(controls);
}

async function showStatusAt(index) {
  stopStatusTimer();

  if (index < 0 || index >= statusViewerList.length) {
    closeStatusViewer();
    return;
  }

  statusViewerIndex = index;

  const status = statusViewerList[index];
  const user = status.user || {};
  const content = $("statusViewerContent");

  $("statusViewer").classList.remove("hidden");
  $("statusViewerName").textContent = nameOf(user);
  $("statusViewerTime").textContent =
    new Date(status.createdAt).toLocaleString();

  $("statusViewerCaption").textContent = status.text || "";
  content.innerHTML = "";

  $("statusProgress").innerHTML = "";

  statusViewerList.forEach((item, i) => {
    const bar = el("div", "status-progress-bar");
    const fill = el("span");

    if (i < index) fill.style.width = "100%";

    bar.appendChild(fill);
    $("statusProgress").appendChild(bar);
  });

  const own = String(user._id || user) === String(me?._id);

  showStatusControls(status, own);

  if (status.type === "image") {
    const img = el("img");
    img.src = status.mediaUrl;
    img.alt = "Status photo";
    content.appendChild(img);
    startStatusTimer(5000);

  } else if (status.type === "video") {
    const video = el("video");
    video.src = status.mediaUrl;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";

    content.appendChild(video);

    video.onended = () => {
      if (statusViewerList[statusViewerIndex]?._id === status._id) {
        showStatusAt(statusViewerIndex + 1);
      }
    };

    video.onloadedmetadata = () => {
      if (video.duration && Number.isFinite(video.duration)) {
        statusDuration = Math.max(1000, video.duration * 1000);
        statusStartedAt = Date.now();
      }
    };

    startStatusTimer(15000);

    video.play().catch(() => {});

  } else {
    const text = el("div", "status-text-content", status.text);
    content.appendChild(text);
    startStatusTimer(7000);
  }

  const oldViewer = $("statusTouchArea");
  if (oldViewer) oldViewer.remove();

  const touchArea = el("div", "status-touch-area");
  touchArea.id = "statusTouchArea";

  touchArea.addEventListener("touchstart", event => {
    statusTouchStartX = event.changedTouches[0].clientX;
    statusTouchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  touchArea.addEventListener("touchend", event => {
    const dx = event.changedTouches[0].clientX - statusTouchStartX;
    const dy = event.changedTouches[0].clientY - statusTouchStartY;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) showStatusAt(statusViewerIndex + 1);
      else showStatusAt(statusViewerIndex - 1);
    }
  }, { passive: true });

  content.appendChild(touchArea);

  if (!own) {
    try {
      await api("/status/" + status._id + "/view", {
        method: "POST"
      });

      const viewer = status.viewers || [];

      if (!viewer.some(v =>
        String(v.user?._id || v.user) === String(me?._id)
      )) {
        viewer.push({
          user: me._id,
          viewedAt: new Date()
        });
      }

      status.viewers = viewer;
      renderStatusSections();

    } catch (err) {
      console.warn("Could not record status view:", err.message);
    }
  }
}

function closeStatusViewer() {
  stopStatusTimer();

  $("statusViewer").classList.add("hidden");

  const video = $("statusViewerContent").querySelector("video");
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  $("statusViewerContent").innerHTML = "";

  loadStatuses().catch(() => {});
}

/* CHATS */

function matchesFilter(c) {
  if (activeFilter === "All") return true;
  if (activeFilter === "Groups") return c.isGroup || c.members.length > 2;
  return false;
}

function renderPills() {
  const nav = $("pills");
  nav.innerHTML = "";

  FILTERS.forEach((f) => {
    const b = el("button", "pill" + (f === activeFilter ? " active" : ""), f);

    b.onclick = () => {
      activeFilter = f;
      chatsKey = "";
      renderPills();
      renderChats();
    };

    nav.appendChild(b);
  });
}

function renderStories() {
  const box = $("stories");
  if (!box) return;
  box.innerHTML = "";

  const own = statusCache.filter(status =>
    String(status.user?._id || status.user) === String(me?._id)
  );

  const you = el("div", "story you");
  you.appendChild(el("div", "thumb", own.length ? "●" : initials(me?.name || "You")));
  you.appendChild(el("span", "name", "You"));
  you.onclick = () => {
    if (own.length) openStatusGroup(own);
    else createTextStatus();
  };
  box.appendChild(you);

  const groups = groupStatuses(statusCache.filter(status =>
    String(status.user?._id || status.user) !== String(me?._id)
  ));

  groups.slice(0, 8).forEach(group => {
    const user = group.user;
    const st = el("div", "story");
    const th = el("div", "thumb");

    if (user.avatar) {
      const img = el("img");
      img.src = user.avatar;
      img.alt = nameOf(user);
      th.appendChild(img);
    } else {
      th.textContent = initials(nameOf(user));
      th.style.backgroundColor = colorFor(nameOf(user));
    }

    st.appendChild(th);
    st.appendChild(el("span", "name", nameOf(user).split(" ")[0].slice(0, 8)));
    st.onclick = () => openStatusGroup(group.items);
    box.appendChild(st);
  });
}

function renderChats() {
  const box = $("chats");
  box.innerHTML = "";

  const totalUnread = chatsCache.reduce(
    (total, chat) => total + (Number(chat.unreadCount) || 0),
    0
  );

  document.title = totalUnread
    ? "(" + totalUnread + ") CHATI"
    : "CHATI — Connect instantly";

    if (activeFilter === "Groups") {
    const add = el("div", "chat-item new-group-row");
    add.appendChild(el("div", "new-group-plus", "+"));
    const info = el("div", "chat-body");
    info.appendChild(el("div", "chat-name", "New group"));
    info.appendChild(el("div", "chat-msg", "Pick a name and add people"));
    add.appendChild(info);
    add.onclick = openGroupModal;
    box.appendChild(add);
  }
  const list = chatsCache.filter(matchesFilter);

  if (!list.length) {
    box.appendChild(el("div", "empty",
      chatsCache.length ? "Nothing here yet" : "No chats yet. Tap + to find someone by email."
    ));
    return;
  }

  list.forEach((c) => {
    const other = otherOf(c);

    const row = el("div", "chat-item" +
      (currentChat && currentChat._id === c._id ? " active" : "")
    );

    const picture = avatar(other);
    picture.classList.add("presence-avatar");

    if (isOnline(other)) {
      picture.appendChild(el("span", "presence-dot"));
    }

    row.appendChild(picture);

    const body = el("div", "chat-body");
    body.appendChild(el("div", "chat-name", nameOf(other)));
    body.appendChild(el("div", "chat-msg",
      previewOf(c)
    ));

    row.appendChild(body);

    const meta = el("div", "chat-meta");
    meta.appendChild(el("span", "", fmtAgo(
      c.updatedAt || (c.lastMessage && c.lastMessage.createdAt)
    )));

    const unread = Number(c.unreadCount) || 0;
    if (unread > 0) {
      meta.appendChild(el(
        "span",
        "unread-badge",
        unread > 99 ? "99+" : String(unread)
      ));
    }

    row.appendChild(meta);
    row.onclick = () => openChat(c);
    box.appendChild(row);
  });
}

async function loadChats() {
  const chats = await api("/chats");

  const key = JSON.stringify(chats.map((c) => [
    c._id,
    c.lastMessage && c.lastMessage.text,
    c.updatedAt,
    c.members.map((m) => m.avatar), c.name, c.avatar, c.members.length, c.lastMessage && c.lastMessage.type
  ])) + activeFilter + (currentChat ? currentChat._id : "");

  if (key === chatsKey) return;

  chatsKey = key;
  chatsCache = chats;

  renderStories();
  renderPills();
  renderChats();
}

function stopTyping() {
  if (typingTimer) {
    clearTimeout(typingTimer);
    typingTimer = null;
  }

  if (typingActive && socket && socket.connected && currentChat) {
    socket.emit("typing", {
      chatId: String(currentChat._id),
      isTyping: false
    });
  }

  typingActive = false;
}

/* CONVERSATION */

async function openChat(chat) {
  stopTyping();

  if (
    socket &&
    socket.connected &&
    currentChat &&
    String(currentChat._id) !== String(chat._id)
  ) {
    socket.emit("leave-chat", String(currentChat._id));
  }

  typingUsers.clear();
  currentChat = chat;
  msgsKey = "";

  $("title").textContent = nameOf(otherOf(chat));
  ["voiceCallBtn", "videoCallBtn"].forEach((id) => {
    const b = $(id);
    if (b) b.style.display = chat.isGroup ? "none" : "";
  });
  updateChatHeader();
  document.body.classList.add("chat-open");

  if (socket && socket.connected) {
    socket.emit("join-chat", String(chat._id), (result) => {
      if (!result || !result.ok) {
        toast("Could not join conversation");
      }
    });
  }

  await loadMessages(true);
}


function formatMediaSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return size + " B";
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
  return (size / (1024 * 1024)).toFixed(1) + " MB";
}

function createMediaContent(message) {
  const url = message.mediaUrl;
  if (!url) return null;

  const media = document.createElement("div");
  media.className = "media-preview";

  if (message.type === "image") {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const img = document.createElement("img");
    img.src = url;
    img.alt = message.fileName || "Shared image";
    img.loading = "lazy";

    link.appendChild(img);
    media.appendChild(link);
  } else if (message.type === "video") {
    const video = document.createElement("video");
    video.src = url;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    media.appendChild(video);
  } else if (message.type === "audio") {
    const audio = document.createElement("audio");
    audio.src = url;
    audio.controls = true;
    audio.preload = "metadata";
    media.appendChild(audio);
  } else {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "document-preview";

    const icon = document.createElement("span");
    icon.className = "document-icon";
    icon.textContent = "📄";

    const details = document.createElement("div");
    details.className = "document-details";

    const name = document.createElement("strong");
    name.textContent = message.fileName || "Shared document";

    const size = document.createElement("span");
    size.textContent = formatMediaSize(message.fileSize);

    details.appendChild(name);
    details.appendChild(size);
    link.appendChild(icon);
    link.appendChild(details);
    media.appendChild(link);
  }

  return media;
}


async function loadMessages(scrollDown) {
  if (!currentChat) return;

  const msgs = await api("/chats/" + currentChat._id + "/messages");

  const key = currentChat._id + ":" + msgs.map((m) =>
    [
      m._id, m.text || "", m.type || "text", m.mediaUrl || "",
      m.fileName || "", m.fileSize || 0,
      m.deliveredAt || "", m.readAt || ""
    ].join(":")
  ).join(",");

  if (key === msgsKey) return;
  msgsKey = key;

  const box = $("messages");
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;

  box.innerHTML = "";

  let lastDay = "";
  const other = otherOf(currentChat);

  msgs.forEach((m) => {
    if (m.createdAt) {
      const day = new Date(m.createdAt).toDateString();

      if (day !== lastDay) {
        lastDay = day;
        box.appendChild(el("div", "day", dayLabel(m.createdAt)));
      }
    }

    const mine = m.sender &&
      String(m.sender._id) === String(me.id);

    const row = el("div", "row " + (mine ? "mine" : "theirs"));

    if (!mine) {
      const sender = m.sender || other;
      row.appendChild(avatar(sender, "small"));
    }

    const wrap = el("div", "wrap");
    const bubble = el("div", "msg " + (mine ? "mine" : "theirs"));

    if (m.type && m.type !== "text") {
      bubble.classList.add("has-media");

      const mediaContent = createMediaContent(m);
      if (mediaContent) bubble.appendChild(mediaContent);

      if (m.text) {
        bubble.appendChild(el("div", "msg-text", m.text));
      }
    } else {
      bubble.textContent = m.text || "";
    }

    wrap.appendChild(bubble);

    const time = el("div", "time", fmtTime(m.createdAt));

    if (mine) {
      const ticks = el(
        "span",
        "message-ticks" + (m.readAt ? " read" : ""),
        m.readAt ? "✓✓" : m.deliveredAt ? "✓✓" : "✓"
      );

      ticks.title = m.readAt
        ? "Read"
        : m.deliveredAt
          ? "Delivered"
          : "Sent";

      time.appendChild(ticks);
    }

    wrap.appendChild(time);
    row.appendChild(wrap);
    box.appendChild(row);
  });

  if (scrollDown || atBottom) {
    box.scrollTop = box.scrollHeight;
  }
}

