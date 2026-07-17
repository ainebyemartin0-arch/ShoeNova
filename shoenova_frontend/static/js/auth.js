const Auth = {
    isLoggedIn: () => !!localStorage.getItem('access_token'),

    saveTokens: (data) => {
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
    },

    clearTokens: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
    },

    updateUI: () => {
        const userIconLink = document.querySelector('.nav-icons .fa-user')?.parentElement;
        const logoutBtn = document.getElementById('nav-logout-btn');
        
        if (Auth.isLoggedIn()) {
            if (userIconLink) {
                userIconLink.setAttribute('href', '/account');
                userIconLink.setAttribute('title', 'My Account');
            }
            if (logoutBtn) logoutBtn.style.display = 'flex';
            const mobileLogout = document.getElementById("mobile-logout");
            if (mobileLogout) mobileLogout.style.display = "block";
        } else {
            if (userIconLink) {
                userIconLink.setAttribute('href', '/login');
                userIconLink.setAttribute('title', 'Login');
            }
            if (logoutBtn) logoutBtn.style.display = 'none';
            const mobileLogout = document.getElementById("mobile-logout");
            if (mobileLogout) mobileLogout.style.display = "none";
        }
    },

    logout: async () => {
        const refreshToken = localStorage.getItem('refresh_token');
        try {
            if (refreshToken) {
                await API.logout(refreshToken);
            }
        } catch (error) {
            console.error("Logout error", error);
        } finally {
            Auth.clearTokens();
            window.location.href = '/';
        }
    },

    handleLogin: async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorEl = document.getElementById('login-error');

        try {
            const data = await API.login(email, password);
            Auth.saveTokens(data);
            window.location.href = '/';
        } catch (error) {
            errorEl.textContent = 'Invalid credentials. Please try again.';
            errorEl.style.display = 'block';
        }
    },

    handleRegister: async (e) => {
        e.preventDefault();
        const first_name = document.getElementById('first_name').value;
        const last_name = document.getElementById('last_name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const password2 = document.getElementById('password2').value;
        const errorEl = document.getElementById('register-error');

        if (password !== password2) {
            errorEl.textContent = 'Passwords do not match.';
            errorEl.style.display = 'block';
            return;
        }

        try {
            await API.register({ first_name, last_name, email, password, password2 });
            const loginData = await API.login(email, password);
            Auth.saveTokens(loginData);
            window.location.href = '/';
        } catch (error) {
            errorEl.textContent = 'Registration failed. ' + error.message;
            errorEl.style.display = 'block';
        }
    }
};

// Make logout globally accessible for inline onclick attributes
window.logoutUser = Auth.logout;

document.addEventListener('DOMContentLoaded', () => {
    Auth.updateUI();

    const loginForm = document.getElementById('login-form');
    if (loginForm) loginForm.addEventListener('submit', Auth.handleLogin);

    const registerForm = document.getElementById('register-form');
    if (registerForm) registerForm.addEventListener('submit', Auth.handleRegister);
});
