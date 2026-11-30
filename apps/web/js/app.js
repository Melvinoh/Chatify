const API = "http://localhost:5000";
const PK = window.CHATI_PK;
const $ = (id) => document.getElementById(id);
let me = null;
let currentChat = null;

const b64 = PK.split("_")[2];
const domain = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)).slice(0, -1);

const s = document.createElement("script");
s.async = true;
s.crossOrigin = "anonymous";
s.setAttribute("data-clerk-publishable-key", PK);
s.src = "https://" + domain + "/npm/@clerk/clerk-js@5/dist/clerk.browser.js";
s.onload = start;
document.head.appendChild(s);

async function api(path, opts = {}) {
  const token = await window.Clerk.session.getToken();
  const res = await fetch(API + "/api" + path, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function start() {
  await window.Clerk.load();
  if (!window.Clerk.user) return window.Clerk.mountSignUp($("auth"));
  $("auth").classList.add("hidden");
  $("app").classList.remove("hidden");
  me = await api("/me");
  $("me").textContent = me.name || me.email;
  loadChats();
  setInterval(() => {
    loadMessages(false).catch(() => {});
    loadChats().catch(() => {});
  }, 3000);
}

function otherOf(chat) {
  return chat.members.find((m) => m._id !== me.id) || chat.members[0];
}

async function loadChats() {
  const chats = await api("/chats");
  const box = $("chats");
  box.innerHTML = "";
  chats.forEach((c) => {
    const other = otherOf(c);
    const div = document.createElement("div");
    div.className = "item" + (currentChat && currentChat._id === c._id ? " active" : "");
    div.innerHTML = "<b></b><small></small>";
    div.children[0].textContent = other.name || other.email;
    div.children[1].textContent = c.lastMessage ? c.lastMessage.text : "No messages yet";
    div.onclick = () => openChat(c);
    box.appendChild(div);
  });
}


let searchTimer;
let searchRequest = 0;

$("search").oninput = () => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(async () => {
    const q = $("search").value.trim();
    const box = $("results");

    const requestId = ++searchRequest;
    box.innerHTML = "";

    if (q.length < 3) return;

    box.appendChild(el("div", "empty", "Searching users..."));

    try {
      const users = await api(
        "/users/search?email=" + encodeURIComponent(q)
      );

      // Ignore outdated search responses.
      if (requestId !== searchRequest) return;

      box.innerHTML = "";

      if (!users.length) {
        box.appendChild(el("div", "empty", "No users found"));
        return;
      }

      users.forEach((u) => {
        const row = el("div", "chat-item");
        row.appendChild(avatar(u));

        const body = el("div", "chat-body");
        body.appendChild(el("div", "chat-name", nameOf(u)));
        body.appendChild(el("div", "chat-msg", u.email));

        row.appendChild(body);

        row.onclick = async () => {
          if (row.dataset.opening === "true") return;

          row.dataset.opening = "true";

          try {
            const chat = await api("/chats", {
              method: "POST",
              body: JSON.stringify({ userId: u._id })
            });

            $("search").value = "";
            $("search").classList.add("hidden");
            box.innerHTML = "";

            await loadChats();
            await openChat(chat);
          } catch (e) {
            row.dataset.opening = "false";
            toast(e.message);
          }
        };

        box.appendChild(row);
      });

    } catch (e) {
      if (requestId === searchRequest) {
        box.innerHTML = "";
        toast(e.message);
      }
    }
  }, 300);
};


async function openChat(chat) {
  currentChat = chat;
  $("title").textContent = otherOf(chat).name || otherOf(chat).email;
  document.body.classList.add("chat-open");
  await loadMessages(true);
  loadChats();
}

async function loadMessages(scrollDown) {
  if (!currentChat) return;
  const msgs = await api("/chats/" + currentChat._id + "/messages");
  const box = $("messages");
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.innerHTML = "";
  msgs.forEach((m) => {
    const d = document.createElement("div");
    d.className = "msg " + (m.sender && m.sender._id === me.id ? "mine" : "theirs");
    d.textContent = m.text;
    box.appendChild(d);
  });
  if (scrollDown || atBottom) box.scrollTop = box.scrollHeight;
}

$("form").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("text").value.trim();
  if (!text || !currentChat) return;
  $("text").value = "";
  await api("/chats/" + currentChat._id + "/messages", { method: "POST", body: JSON.stringify({ text }) });
  loadMessages(true);
  loadChats();
};

$("back").onclick = () => {
  currentChat = null;
  document.body.classList.remove("chat-open");
};
$("out").onclick = () => window.Clerk.signOut().then(() => location.reload());
