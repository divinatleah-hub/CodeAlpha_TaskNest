
const PROFILE_API_URL = "/api/profile";

const token = localStorage.getItem("tasknestToken");

if (!token) {
    window.location.href = "/";
}

const profileForm = document.getElementById("profile-form");
const nameInput = document.getElementById("profile-name");
const emailInput = document.getElementById("profile-email");
const avatar = document.getElementById("profile-avatar");
const message = document.getElementById("profile-message");

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#4ade80" : "#f87171";
}

function updateAvatar(name) {
    avatar.textContent = name
        ? name.trim().charAt(0).toUpperCase()
        : "U";
}

// LOAD PROFILE
async function loadProfile() {
    try {
        const response = await fetch(PROFILE_API_URL, {
            method: "GET",
            headers: getHeaders()
        });

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("tasknestToken");
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to load profile");
        }

        nameInput.value = data.user.name || "";
        emailInput.value = data.user.email || "";

        updateAvatar(data.user.name);

    } catch (error) {
        console.error("Profile Error:", error);
        showMessage(error.message);
    }
}


// UPDATE PROFILE
profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!name || !email) {
        showMessage("Please fill in all fields.");
        return;
    }

    try {
        const saveButton = profileForm.querySelector(
            ".profile-save-btn"
        );

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        const response = await fetch(PROFILE_API_URL, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify({ name, email })
        });

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("tasknestToken");
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Profile update failed");
        }

        nameInput.value = data.user.name;
        emailInput.value = data.user.email;

        updateAvatar(data.user.name);

        showMessage("Profile updated successfully!", true);

    } catch (error) {
        console.error("Update Profile Error:", error);
        showMessage(error.message);

    } finally {
        const saveButton = profileForm.querySelector(
            ".profile-save-btn"
        );

        saveButton.disabled = false;
        saveButton.textContent = "Save Changes";
    }
});


// RESET FORM TO ORIGINAL VALUES
profileForm.addEventListener("reset", () => {
    setTimeout(() => {
        updateAvatar(nameInput.value);
        message.textContent = "";
    }, 0);
});


// LOGOUT
function logout() {
    localStorage.removeItem("tasknestToken");
    window.location.href = "/";
}

loadProfile();
