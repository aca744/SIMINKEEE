// ===== AKUN LOGIN =====
const USER_VALID = "admin";
const PASS_VALID = "admin123";

// ===== DATA =====
let transaksi = JSON.parse(localStorage.getItem("transaksi")) || [];

function simpanData() {
  localStorage.setItem("transaksi", JSON.stringify(transaksi));
}

function rupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

function formatTanggal(tgl) {
  const [y, m, d] = tgl.split("-");
  return `${d}/${m}/${y}`;
}

// ===== ELEMEN =====
const loginPage = document.getElementById("loginPage");
const appPage = document.getElementById("appPage");

// ===== LOGIN / LOGOUT =====
function tampilkanApp() {
  loginPage.classList.add("hidden");
  appPage.classList.remove("hidden");
  renderSemua();
}

document.getElementById("btnLogin").addEventListener("click", login);
document.getElementById("password").addEventListener("keydown", (e) => {
  if (e.key === "Enter") login();
});

function login() {
  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value;
  const err = document.getElementById("loginError");

  if (u === USER_VALID && p === PASS_VALID) {
    sessionStorage.setItem("login", "true");
    err.textContent = "";
    tampilkanApp();
  } else {
    err.textContent = "Username atau password salah!";
  }
}

document.getElementById("btnLogout").addEventListener("click", () => {
  sessionStorage.removeItem("login");
  appPage.classList.add("hidden");
  loginPage.classList.remove("hidden");
  document.getElementById("username").value = "";
  document.getElementById("password").value = "";
});

// Cek apakah sudah login sebelumnya (selama tab masih terbuka)
if (sessionStorage.getItem("login") === "true") tampilkanApp();

// ===== NAVIGASI MENU =====
document.querySelectorAll(".menu").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".menu").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".page").forEach((p) => p.classList.add("hidden"));
    document.getElementById(btn.dataset.page).classList.remove("hidden");
    renderSemua();
  });
});

// ===== TAMBAH TRANSAKSI =====
document.getElementById("tanggal").valueAsDate = new Date();

document.getElementById("btnTambah").addEventListener("click", () => {
  const tanggal = document.getElementById("tanggal").value;
  const keterangan = document.getElementById("keterangan").value.trim();
  const jenis = document.getElementById("jenis").value;
  const jumlah = parseFloat(document.getElementById("jumlah").value);

  if (!tanggal || !keterangan || !jumlah || jumlah <= 0) {
    alert("Lengkapi semua data dengan benar!");
    return;
  }

  transaksi.push({ id: Date.now(), tanggal, keterangan, jenis, jumlah });
  simpanData();

  document.getElementById("keterangan").value = "";
  document.getElementById("jumlah").value = "";
  renderSemua();
});

// ===== HAPUS TRANSAKSI =====
function hapus(id) {
  if (confirm("Yakin ingin menghapus transaksi ini?")) {
    transaksi = transaksi.filter((t) => t.id !== id);
    simpanData();
    renderSemua();
  }
}

// ===== RENDER =====
document.getElementById("cari").addEventListener("input", renderTabel);
document.getElementById("filterJenis").addEventListener("change", renderTabel);

function renderSemua() {
  renderDashboard();
  renderTabel();
}

function renderDashboard() {
  const masuk = transaksi.filter((t) => t.jenis === "masuk").reduce((a, t) => a + t.jumlah, 0);
  const keluar = transaksi.filter((t) => t.jenis === "keluar").reduce((a, t) => a + t.jumlah, 0);

  document.getElementById("totalMasuk").textContent = rupiah(masuk);
  document.getElementById("totalKeluar").textContent = rupiah(keluar);
  document.getElementById("saldo").textContent = rupiah(masuk - keluar);

  // 5 transaksi terakhir
  const terakhir = [...transaksi]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id)
    .slice(0, 5);

  document.getElementById("tabelTerakhir").innerHTML = terakhir.length
    ? terakhir.map((t) => `
      <tr>
        <td>${formatTanggal(t.tanggal)}</td>
        <td>${t.keterangan}</td>
        <td><span class="badge ${t.jenis}">${t.jenis === "masuk" ? "Pemasukan" : "Pengeluaran"}</span></td>
        <td>${rupiah(t.jumlah)}</td>
      </tr>`).join("")
    : `<tr><td colspan="4">Belum ada transaksi</td></tr>`;

  gambarGrafik();
}

function renderTabel() {
  const kata = document.getElementById("cari").value.toLowerCase();
  const jenis = document.getElementById("filterJenis").value;

  const data = transaksi
    .filter((t) => t.keterangan.toLowerCase().includes(kata))
    .filter((t) => jenis === "semua" || t.jenis === jenis)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id);

  document.getElementById("tabelTransaksi").innerHTML = data.length
    ? data.map((t) => `
      <tr>
        <td>${formatTanggal(t.tanggal)}</td>
        <td>${t.keterangan}</td>
        <td><span class="badge ${t.jenis}">${t.jenis === "masuk" ? "Pemasukan" : "Pengeluaran"}</span></td>
        <td>${rupiah(t.jumlah)}</td>
        <td><button class="btn-hapus" onclick="hapus(${t.id})">Hapus</button></td>
      </tr>`).join("")
    : `<tr><td colspan="5">Data tidak ditemukan</td></tr>`;
}

// ===== GRAFIK (Canvas) =====
function gambarGrafik() {
  const canvas = document.getElementById("chart");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Siapkan 6 bulan terakhir
  const bulanNama = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const hari = new Date();
  const daftar = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(hari.getFullYear(), hari.getMonth() - i, 1);
    daftar.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: bulanNama[d.getMonth()],
      masuk: 0,
      keluar: 0,
    });
  }

  transaksi.forEach((t) => {
    const b = daftar.find((x) => x.key === t.tanggal.slice(0, 7));
    if (b) b[t.jenis] += t.jumlah;
  });

  const maks = Math.max(1, ...daftar.map((b) => Math.max(b.masuk, b.keluar)));
  const W = canvas.width, H = canvas.height;
  const padB = 40, padT = 20;
  const tinggi = H - padB - padT;
  const lebarGrup = W / daftar.length;
  const lebarBar = lebarGrup / 4;

  daftar.forEach((b, i) => {
    const x = i * lebarGrup + lebarGrup / 2 - lebarBar;
    const hMasuk = (b.masuk / maks) * tinggi;
    const hKeluar = (b.keluar / maks) * tinggi;

    ctx.fillStyle = "#16a34a";
    ctx.fillRect(x, H - padB - hMasuk, lebarBar, hMasuk);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(x + lebarBar, H - padB - hKeluar, lebarBar, hKeluar);

    ctx.fillStyle = "#1e293b";
    ctx.font = "13px Arial";
    ctx.textAlign = "center";
    ctx.fillText(b.label, x + lebarBar, H - 15);
  });

  // Legenda
  ctx.textAlign = "left";
  ctx.fillStyle = "#16a34a"; ctx.fillRect(10, 5, 12, 12);
  ctx.fillStyle = "#1e293b"; ctx.fillText("Pemasukan", 28, 16);
  ctx.fillStyle = "#dc2626"; ctx.fillRect(120, 5, 12, 12);
  ctx.fillStyle = "#1e293b"; ctx.fillText("Pengeluaran", 138, 16);
}