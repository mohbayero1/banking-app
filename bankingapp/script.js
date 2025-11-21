let currentUser = null;
const ADMIN_USERNAME = "admin";

// Encryption helpers
function encrypt(text) {
  return btoa(text);
}
function safeDecrypt(text) {
  try {
    return atob(text);
  } catch {
    return null; // Return null if it's not valid Base64
  }
}

// Toggle password visibility
function togglePassword(...ids) {
  ids.forEach(id => {
    const input = document.getElementById(id);
    if (input) {
      input.type = input.type === "password" ? "text" : "password";
    }
  });
}

// Get and save users
function getUsers() {
  return JSON.parse(localStorage.getItem("users")) || {};
}
function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

// Ensure default admin exists
(function ensureAdmin() {
  const users = getUsers();
  if (!users[ADMIN_USERNAME]) {
    users[ADMIN_USERNAME] = {
      email: "admin@bank.com",
      password: encrypt("admin123"),
      balance: 0,
      transactions: []
    };
    saveUsers(users);
    console.log("✅ Admin created: admin / admin123");
  }
})();

// Register new user
function register() {
  const username = document.getElementById("regUsername").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;
  const confirm = document.getElementById("regConfirmPassword").value;

  if (!username || !email || !password || !confirm) return alert("Please fill all fields.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return alert("Invalid email format.");
  if (password !== confirm) return alert("Passwords do not match.");

  const users = getUsers();
  if (Object.keys(users).some(u => u.toLowerCase() === username.toLowerCase())) {
    return alert("Username already exists.");
  }

  users[username] = {
    email,
    password: encrypt(password),
    balance: 0,
    transactions: []
  };

  saveUsers(users);
  alert("Registration successful. You can now log in.");

  document.getElementById("regUsername").value = "";
  document.getElementById("regEmail").value = "";
  document.getElementById("regPassword").value = "";
  document.getElementById("regConfirmPassword").value = "";
}

// Login user
function login() {
  const inputUsername = document.getElementById("loginUsername").value.trim();
  const inputPassword = document.getElementById("loginPassword").value;
  const users = getUsers();

  const matchedEntry = Object.entries(users).find(([key]) => key.toLowerCase() === inputUsername.toLowerCase());
  if (!matchedEntry) return alert("User not found.");

  const [foundUsername, user] = matchedEntry;
  const decryptedPass = safeDecrypt(user.password);

  if (!decryptedPass) {
    alert("Corrupted password. Please reset or re-register.");
    return;
  }

  if (decryptedPass !== inputPassword) {
    alert("Incorrect password.");
    return;
  }

  currentUser = foundUsername;
  foundUsername === ADMIN_USERNAME ? showAdmin() : showBankSection(user);

  document.getElementById("loginUsername").value = "";
  document.getElementById("loginPassword").value = "";
}

// Show banking dashboard
function showBankSection(user) {
  document.getElementById("userDisplay").textContent = currentUser;
  document.getElementById("balance").textContent = user.balance.toFixed(2);
  document.getElementById("transactions").innerHTML = user.transactions.map(t => `<li>${t}</li>`).join("");

  hideAllSections();
  document.getElementById("bank-section").style.display = "block";
}

// Hide all sections
function hideAllSections() {
  document.getElementById("register-section").style.display = "none";
  document.getElementById("login-section").style.display = "none";
  document.getElementById("reset-section").style.display = "none";
  document.getElementById("bank-section").style.display = "none";
  document.getElementById("admin-section").style.display = "none";
}

function updateUserData(updatedUser) {
  const users = getUsers();
  users[currentUser] = updatedUser;
  saveUsers(users);
}

// Deposit funds
function deposit() {
  const amount = parseFloat(document.getElementById("amount").value);
  if (isNaN(amount) || amount <= 0) return alert("Invalid amount.");

  const users = getUsers();
  const user = users[currentUser];
  user.balance += amount;
  user.transactions.unshift(`Deposited ₦${amount.toFixed(2)} on ${new Date().toLocaleString()}`);
  updateUserData(user);
  showBankSection(user);
  document.getElementById("amount").value = "";
}

// Withdraw funds
function withdraw() {
  const amount = parseFloat(document.getElementById("amount").value);
  const users = getUsers();
  const user = users[currentUser];

  if (isNaN(amount) || amount <= 0) return alert("Invalid amount.");
  if (amount > user.balance) return alert("Insufficient funds.");

  user.balance -= amount;
  user.transactions.unshift(`Withdrew ₦${amount.toFixed(2)} on ${new Date().toLocaleString()}`);
  updateUserData(user);
  showBankSection(user);
  document.getElementById("amount").value = "";
}

// Delete account
function deleteAccount() {
  if (!confirm("Are you sure you want to delete your account?")) return;
  const users = getUsers();
  delete users[currentUser];
  saveUsers(users);
  alert("Account deleted.");
  logout();
}

// Logout
function logout() {
  currentUser = null;
  hideAllSections();
  document.getElementById("register-section").style.display = "block";
  document.getElementById("login-section").style.display = "block";
}

// Admin dashboard
function showAdmin() {
  const users = getUsers();
  const userList = Object.keys(users)
    .filter(u => u !== ADMIN_USERNAME)
    .map(u => `<li>${u} (₦${users[u].balance.toFixed(2)}) <button onclick="adminDelete('${u}')">Delete</button></li>`)
    .join("");

  document.getElementById("userList").innerHTML = userList;

  const messages = JSON.parse(localStorage.getItem("supportMessages")) || [];
  const msgList = messages.map(m =>
    `<li><strong>${m.name}</strong> (${m.email})<br><em>${m.date}</em><br>${m.message}</li>`
  ).join("");
  document.getElementById("supportMessagesList").innerHTML = msgList;

  hideAllSections();
  document.getElementById("admin-section").style.display = "block";
}

function adminDelete(username) {
  if (!confirm(`Delete user "${username}"?`)) return;
  const users = getUsers();
  delete users[username];
  saveUsers(users);
  showAdmin();
}

// Dark mode toggle
function toggleDarkMode() {
  document.body.classList.toggle("dark");
}

// Export CSV
function exportCSV() {
  const users = getUsers();
  const user = users[currentUser];
  const csv = user.transactions.map(t => [t]).map(r => r.join(",")).join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${currentUser}-transactions.csv`;
  a.click();
}

// Export PDF
function exportPDF() {
  const users = getUsers();
  const user = users[currentUser];
  const win = window.open("", "", "width=800,height=600");
  win.document.write(`<h3>${currentUser}'s Transactions</h3><ul>`);
  user.transactions.forEach(t => win.document.write(`<li>${t}</li>`));
  win.document.write("</ul>");
  win.print();
  win.close();
}

// Password reset UI
function showResetSection() {
  hideAllSections();
  document.getElementById("reset-section").style.display = "block";
}
function cancelReset() {
  logout();
}

// Reset password
function resetPassword() {
  const username = document.getElementById("resetUsername").value.trim();
  const email = document.getElementById("resetEmail").value.trim().toLowerCase();
  const newPass = document.getElementById("newPassword").value;
  const confirmPass = document.getElementById("confirmNewPassword").value;

  const users = getUsers();
  const matchedEntry = Object.entries(users).find(([u]) => u.toLowerCase() === username.toLowerCase());

  if (!matchedEntry) return alert("User not found.");

  const [foundUsername, user] = matchedEntry;
  if (user.email.toLowerCase() !== email) return alert("Email mismatch.");
  if (newPass !== confirmPass) return alert("Passwords do not match.");

  user.password = encrypt(newPass);
  saveUsers(users);
  alert("Password reset successfully.");
  cancelReset();
}

// Submit customer support
function submitSupport() {
  const name = document.getElementById("supportName").value.trim();
  const email = document.getElementById("supportEmail").value.trim();
  const message = document.getElementById("supportMessage").value.trim();

  if (!name || !email || !message) return alert("Please fill all fields.");

  const messages = JSON.parse(localStorage.getItem("supportMessages")) || [];
  messages.push({ name, email, message, date: new Date().toLocaleString() });
  localStorage.setItem("supportMessages", JSON.stringify(messages));

  alert("Support message sent!");
  document.getElementById("supportName").value = "";
  document.getElementById("supportEmail").value = "";
  document.getElementById("supportMessage").value = "";
}