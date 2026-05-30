export default class UsersPanel {
    constructor() {
        this.usersList = document.getElementById("users-list");
    }

    update(users) {
        this.usersList.innerHTML = "";

        const currentUser = JSON.parse(localStorage.getItem("user"));

        users.forEach(user => {
            const li = document.createElement("li");

            if (currentUser.id === user.id) {
                li.innerHTML = `
                    <div class="round"></div>
                    <span style="color:red;">You</span>
                `;
            } else {
                li.innerHTML = `
                    <div class="round"></div>
                    <span>${user.name}</span>
                `;
            }

            this.usersList.append(li);
        });
    }
}

