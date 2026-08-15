document.addEventListener("DOMContentLoaded", () => {
  if (Auth.isLoggedIn()) location.href = "/index.html";
  document.getElementById("register-btn").addEventListener("click", doRegister);
});

async function doRegister() {
  const fullName = document.getElementById("r-name").value.trim();
  const email = document.getElementById("r-email").value.trim();
  const phone = document.getElementById("r-phone").value.trim();
  const address = document.getElementById("r-address").value.trim();
  const password = document.getElementById("r-password").value;

  if (!fullName || !email || !password) {
    toast("Name, email and password are required.", "error");
    return;
  }
  if (password.length < 6) {
    toast("Password must be at least 6 characters.", "error");
    return;
  }

  const btn = document.getElementById("register-btn");
  btn.disabled = true;
  btn.textContent = "Creating account…";
  try {
    const res = await Api.register({
      fullName,
      email,
      password,
      phone: phone || null,
      address: address || null
    });
    Auth.save(res);
    toast(`Welcome, ${res.fullName.split(" ")[0]}!`, "success");
    const redirect = qs("redirect");
    setTimeout(() => (location.href = redirect || "/index.html"), 400);
  } catch (err) {
    showError(err, "Could not create account.");
    btn.disabled = false;
    btn.textContent = "Create Account";
  }
}
