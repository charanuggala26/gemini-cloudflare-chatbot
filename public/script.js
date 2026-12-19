const chatArea = document.getElementById("chatArea");
const welcome = document.getElementById("welcome");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const newChatButton = document.getElementById("newChatButton");
const statusText = document.getElementById("status");

let history = [];
let waiting = false;

function addMessage(text, role, isError = false) {
  const message = document.createElement("div");
  message.className = `message ${role}${isError ? " error" : ""}`;

  if (role === "assistant") {
    const icon = document.createElement("span");
    icon.className = "message-icon";
    icon.textContent = "✦";
    const body = document.createElement("div");
    body.className = "message-body";
    body.textContent = text;
    message.append(icon, body);
  } else {
    message.textContent = text;
  }

  chatArea.appendChild(message);
  chatArea.scrollTop = chatArea.scrollHeight;
  return message;
}

function setBusy(value) {
  waiting = value;
  sendButton.disabled = value;
  userInput.disabled = value;
  sendButton.textContent = value ? "…" : "↑";
}

async function sendMessage(rawText) {
  const text = rawText.trim();
  if (!text || waiting) return;

  welcome.hidden = true;
  addMessage(text, "user");
  userInput.value = "";
  userInput.style.height = "auto";
  statusText.textContent = "";

  const pending = addMessage("Thinking…", "assistant");
  setBusy(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        history: history.slice(-12)
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status}).`);
    }
    if (!data.reply) throw new Error("The AI returned an empty response.");

    pending.remove();
    addMessage(data.reply, "assistant");
    history.push(
      { role: "user", parts: [{ text }] },
      { role: "model", parts: [{ text: data.reply }] }
    );
  } catch (error) {
    pending.remove();
    addMessage(error.message || "Something went wrong.", "assistant", true);
    statusText.textContent = "Check your connection or Worker configuration, then try again.";
  } finally {
    setBusy(false);
    userInput.focus();
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(userInput.value);
});

userInput.addEventListener("input", () => {
  userInput.style.height = "auto";
  userInput.style.height = `${Math.min(userInput.scrollHeight, 180)}px`;
});

userInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

newChatButton.addEventListener("click", () => {
  history = [];
  chatArea.replaceChildren(welcome);
  welcome.hidden = false;
  statusText.textContent = "";
  userInput.focus();
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt || ""));
});
