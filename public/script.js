
// LOGIN
const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;
        const message = document.getElementById("login-message");

        message.textContent = "Logging in...";

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                message.textContent = result.message || "Login failed!";
                return;
            }

            localStorage.setItem("tasknestToken", result.token);
            localStorage.setItem("tasknestUser", JSON.stringify(result.user));

            message.textContent = "Login successful!";

            window.location.href = "dashboard.html";

        } catch (error) {
            console.error(error);
            message.textContent = "Unable to connect to server.";
        }
    });
}

// REGISTER
const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("register-name").value.trim();
        const email = document.getElementById("register-email").value.trim();
        const password = document.getElementById("register-password").value;
        const message = document.getElementById("register-message");

        message.textContent = "Creating account...";

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                message.textContent = result.message || "Registration failed!";
                return;
            }

            message.textContent = "Registration successful! Redirecting to login...";

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1500);

        } catch (error) {
            console.error(error);
            message.textContent = "Unable to connect to server.";
        }
    });
}
