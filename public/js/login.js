// ===== Login Page Logic =====
(function() {
  // Check if already logged in
  if (sessionStorage.getItem('dropguard_auth') === 'true') {
    window.location.href = 'dashboard.html';
    return;
  }

  const form = document.getElementById('loginForm');
  const alert = document.getElementById('loginAlert');
  const alertText = document.getElementById('loginAlertText');
  const loginBtn = document.getElementById('loginBtn');

  // Demo credentials
  const VALID_CREDENTIALS = { username: 'admin', password: 'admin123' };

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    // Validate
    if (!username || !password) {
      showAlert('Please enter both username and password.');
      return;
    }

    // Animate button
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<span class="spinner" style="width:20px;height:20px;border-width:2px;"></span> <span>Signing in...</span>';

    // Simulate a short delay for UX
    setTimeout(() => {
      if (username === VALID_CREDENTIALS.username && password === VALID_CREDENTIALS.password) {
        sessionStorage.setItem('dropguard_auth', 'true');
        sessionStorage.setItem('dropguard_user', username);
        window.location.href = 'dashboard.html';
      } else {
        showAlert('Invalid username or password. Try admin / admin123');
        loginBtn.disabled = false;
        loginBtn.innerHTML = '<span>Sign In</span> <span>→</span>';
      }
    }, 800);
  });

  function showAlert(message) {
    alertText.textContent = message;
    alert.classList.add('show');
    setTimeout(() => alert.classList.remove('show'), 4000);
  }
})();
