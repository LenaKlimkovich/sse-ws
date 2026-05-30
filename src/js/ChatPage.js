export default class ChatPage {
  constructor() {
    console.log("ChatPage created");
    this.init();
  }

  init() {
    const input = document.getElementById("message-input");

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();

        const text = input.value.trim();
        if (!text) return;

        const currentUser = JSON.parse(localStorage.getItem("user"));

        window.socket.send(
          JSON.stringify({
            type: "send",
            message: text,
            user: {
              id: currentUser.id,
              name: currentUser.name
            }
          })
        );

        input.value = "";
      }
    });
  }
}
