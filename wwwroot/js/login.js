document.addEventListener("DOMContentLoaded", () => {
  if (Auth.isLoggedIn()) redirectAfterLogin();

  document.getElementById("login-btn").addEventListener("click", doLogin);
  document.getElementById("l-password").addEventListener("keydown", (e) => {
    if (e.key === "Enter") doLogin();
  });
});

async function doLogin() {
  const email = document.getElementById("l-email").value.trim();
  const password = document.getElementById("l-password").value;
  if (!email || !password) {
    toast("Enter your email and password.", "error");
    return;
  }

  const btn = document.getElementById("login-btn");
  btn.disabled = true;
  btn.textContent = "Logging in…";
  try {
    const res = await Api.login({ email, password });
    Auth.save(res);
    toast(`Welcome back, ${res.fullName.split(" ")[0]}!`, "success");
    setTimeout(redirectAfterLogin, 400);
  } catch (err) {
    showError(err, "Invalid email or password.");
    btn.disabled = false;
    btn.textContent = "Login";
  }
}

function redirectAfterLogin() {
  const redirect = qs("redirect");
  const user = Auth.getUser();
  if (redirect) {
    location.href = redirect;
  } else if (user.role === "Admin") {
    location.href = "/admin/index.html";
  } else if (user.role === "Salesman") {
    location.href = "/salesman/index.html";
  } else {
    location.href = "/index.html";
  }
}
