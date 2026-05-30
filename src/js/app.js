import UsersPanel from "./UsersPanel.js";
import ChatPage from "./ChatPage.js";

const usersPanel = new UsersPanel();

export function connectWS(user) {
  if (window.socket) {
    window.socket.close();
  }

  window.socket = new WebSocket("ws://localhost:3000");
  window.socket.addEventListener("open", () => {
    console.log("WS connected");

    // window.socket.send(JSON.stringify({ type: "clearUsers" }));

    window.socket.send(
      JSON.stringify({
        type: "join",
        user
      })
    );
  });

  window.socket.addEventListener("message", (event) => {
    console.log("RAW:", event.data);

    let data;
    try {
      data = JSON.parse(event.data);
    } catch {
      console.warn("Not JSON:", event.data);
      return;
    }

    // 1. Если пришёл массив — это список пользователей
    if (Array.isArray(data)) {
     window.userState = data;
  usersPanel.update(data);
  return;
    }

    // 2. Если пришло сообщение чата
    if (data.type === "send") {
      addIncomingMessage(data);
      return;
    }

    console.log("Unknown WS message:", data);
  });
}

export const continueBtn = document.querySelector(".continue");

continueBtn.addEventListener("click", async () => {
  const nickname = document.getElementById("nickname").value.trim();

  if (!nickname) {
    alert("Введите псевдоним");
    return;
  }
  const response = await fetch("http://localhost:3000/new-user", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name: nickname })
  });
  const result = await response.json();
  if (result.status === "ok") {
    
    let user = result.user;

    localStorage.setItem("user", JSON.stringify(user));

    document.getElementById("popup").style.display = "none";
    document.querySelector(".chat-container").style.display = "flex";

    connectWS(result.user);
    new ChatPage();
  } else {
    alert(result.message);
  }
});


function addIncomingMessage(data) {
  const messages = document.querySelector(".messages");

  const now = new Date();
  const time = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
  const date = now.toLocaleDateString();

  const currentUser = JSON.parse(localStorage.getItem("user"));

  const div = document.createElement("div");
  div.classList.add("message");

  if (data.user.id === currentUser.id) {
    div.classList.add("mine");

    div.innerHTML = `
      <div class="name-time-date">
        <span class="name" style="color:red;">You,</span>
        <span class="time">${time}</span>
        <span class="date">${date}</span>
      </div>
      <div class="text">${data.message}</div>
    `;
  } else {
    div.classList.add("other");

    div.innerHTML = `
      <div class="name-time-date">
        <span class="name">${data.user.name}</span>
        <span class="time">${time}</span>
        <span class="date">${date}</span>
      </div>
      <div class="text">${data.message}</div>
    `;
  }

  messages.append(div);
  messages.scrollTop = messages.scrollHeight;
}
