const REGISTER_API_URL = "http://localhost:8085/api/auth/register";

// Mobile menu toggle
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");
if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", () => {
        navMenu.classList.toggle("open");
    });
}

// Form elements
const registerForm = document.getElementById("registerForm");
const nameInput = document.getElementById("registerName");
const emailInput = document.getElementById("registerEmail");
const phoneInput = document.getElementById("registerPhone");
const genderSelect = document.getElementById("registerGender");
const roleSelect = document.getElementById("registerRole");
const passwordInput = document.getElementById("registerPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");
const termsCheckbox = document.getElementById("terms");

const registerButton = document.getElementById("registerButton");
const registerButtonText = document.getElementById("registerButtonText");
const errorBox = document.getElementById("registerError");
const successBox = document.getElementById("registerSuccess");

const strengthBar = document.getElementById("strengthBar");
const strengthText = document.getElementById("strengthText");

// Show / hide password buttons
function togglePassword(btnId, inputEl) {
    const btn = document.getElementById(btnId);
    if (!btn || !inputEl) return;

    btn.addEventListener("click", () => {
        if (inputEl.type === "password") {
            inputEl.type = "text";
            btn.textContent = "🙈";
        } else {
            inputEl.type = "password";
            btn.textContent = "👁";
        }
    });
}

togglePassword("toggleRegisterPassword", passwordInput);
togglePassword("toggleConfirmPassword", confirmPasswordInput);

// Password strength check
passwordInput.addEventListener("input", () => {
    const val = passwordInput.value;
    if (!val) {
        strengthBar.style.width = "0%";
        strengthText.textContent = "Use 8+ characters";
    } else if (val.length < 6) {
        strengthBar.style.width = "35%";
        strengthBar.style.background = "#c0392b";
        strengthText.textContent = "Weak";
    } else if (val.length < 8) {
        strengthBar.style.width = "65%";
        strengthBar.style.background = "#d97706";
        strengthText.textContent = "Medium";
    } else {
        strengthBar.style.width = "100%";
        strengthBar.style.background = "#176b4d";
        strengthText.textContent = "Strong";
    }
});

// Enable Create Account button when terms checkbox is checked
termsCheckbox.addEventListener("change", () => {
    registerButton.disabled = !termsCheckbox.checked;
});
registerButton.disabled = !termsCheckbox.checked;

// Clear old field errors
function clearErrors() {
    errorBox.textContent = "";
    errorBox.classList.remove("show");
    successBox.textContent = "";
    successBox.classList.remove("show");
    document.getElementById("registerNameError").textContent = "";
    document.getElementById("registerEmailError").textContent = "";
    document.getElementById("registerPhoneError").textContent = "";
    document.getElementById("registerGenderError").textContent = "";
    document.getElementById("registerRoleError").textContent = "";
    document.getElementById("registerPasswordError").textContent = "";
    document.getElementById("confirmPasswordError").textContent = "";
}

// Form submit
registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const gender = genderSelect ? genderSelect.value : "";
    const role = roleSelect.value;
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    let valid = true;

    if (name.length < 2) {
        document.getElementById("registerNameError").textContent = "Enter your full name.";
        valid = false;
    }
    if (!email.includes("@")) {
        document.getElementById("registerEmailError").textContent = "Enter a valid email.";
        valid = false;
    }
    if (!/^[0-9]{10}$/.test(phone)) {
        document.getElementById("registerPhoneError").textContent = "Mandatory: enter 10-digit mobile number.";
        valid = false;
    }
    if (!gender) {
        document.getElementById("registerGenderError").textContent = "Select your gender.";
        valid = false;
    }
    if (!role) {
        document.getElementById("registerRoleError").textContent = "Select Farmer/Seller or Consumer/Buyer.";
        valid = false;
    }
    if (password.length < 8) {
        document.getElementById("registerPasswordError").textContent = "Minimum 8 characters required.";
        valid = false;
    }
    if (password !== confirmPassword) {
        document.getElementById("confirmPasswordError").textContent = "Passwords do not match.";
        valid = false;
    }

    if (!valid) return;

    registerButton.disabled = true;
    registerButtonText.textContent = "Creating Account...";

    try {
        const response = await fetch(REGISTER_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, phone, gender, password, role })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Registration failed.");
        }

        successBox.textContent = "Account created! Redirecting to login...";
        successBox.classList.add("show");
        registerForm.reset();

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1200);
    } catch (err) {
        errorBox.textContent =
            err.message === "Failed to fetch"
                ? "Cannot connect to backend server (localhost:8085)."
                : err.message;
        errorBox.classList.add("show");
        registerButton.disabled = !termsCheckbox.checked;
    } finally {
        registerButtonText.textContent = "Create Account";
    }
});
