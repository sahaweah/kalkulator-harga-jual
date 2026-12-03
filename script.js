/** @type {HTMLFormElement | null} */
const form = /** @type {HTMLFormElement | null} */ (document.getElementById("calcForm"));
const resetBtn = document.getElementById("resetBtn");
const resultBox = document.getElementById("resultBox");
const storePreset = /** @type {HTMLSelectElement | null} */ (document.getElementById("storePreset"));
const customAdminWrapper = document.getElementById("customAdminWrapper");
const customAdminInput = /** @type {HTMLInputElement | null} */ (document.getElementById("customAdminInput"));
const adminPctInput = /** @type {HTMLInputElement | null} */ (document.getElementById("adminPct"));

/** @param {number} angka */
function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Math.round(angka));
}

/** @param {string} id */
function getNum(id) {
  const el = /** @type {HTMLInputElement | null} */ (document.getElementById(id));
  if (!el || el.value === "") return 0;
  const parsed = parseFloat(el.value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * @param {string} id
 * @param {string} val
 */
function setVal(id, val) {
  const el = /** @type {HTMLInputElement | null} */ (document.getElementById(id));
  if (el) el.value = val;
}

/** @param {string} teks */
function salinKeClipboard(teks) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    return navigator.clipboard.writeText(teks).catch(function () {
      return salinManual(teks);
    });
  }
  return Promise.resolve(salinManual(teks));
}

/** @param {string} teks */
function salinManual(teks) {
  const area = document.createElement("textarea");
  area.value = teks;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } catch (err) {
    // Abaikan jika gagal di browser tertentu
  }
  document.body.removeChild(area);
  return Promise.resolve();
}

function aturTampilanPreset() {
  if (!storePreset) return;
  const val = storePreset.value;

  if (val === "custom") {
    if (customAdminWrapper) customAdminWrapper.style.display = "block";
    if (customAdminInput && adminPctInput) {
      customAdminInput.value = adminPctInput.value;
      customAdminInput.focus();
    }
    return;
  }

  if (customAdminWrapper) customAdminWrapper.style.display = "none";

  if (val === "nonstar_new") {
    setVal("adminPct", "0");
  } else if (val === "nonstar") {
    setVal("adminPct", "6.5");
  } else if (val === "star") {
    setVal("adminPct", "7.5");
  } else if (val === "mall") {
    setVal("adminPct", "8.5");
  }
}

if (storePreset) {
  storePreset.addEventListener("change", aturTampilanPreset);
}

// Sinkronisasi antara kolom Custom di atas dan Biaya Administrasi di bawah
if (customAdminInput && adminPctInput) {
  customAdminInput.addEventListener("input", function () {
    adminPctInput.value = customAdminInput.value;
  });

  adminPctInput.addEventListener("input", function () {
    if (storePreset && storePreset.value !== "custom") {
      storePreset.value = "custom";
      if (customAdminWrapper) customAdminWrapper.style.display = "block";
    }
    customAdminInput.value = adminPctInput.value;
  });
}

function hitungHarga() {
  const hpp = getNum("hpp");
  const packing = getNum("packing");
  const profit = getNum("profit");
  const voucherRp = getNum("voucherRp");

  const adminPct = getNum("adminPct");
  const cashbackPct = getNum("cashbackPct");
  const goPct = getNum("goPct");
  const goCap = getNum("goCap");
  const paymentPct = getNum("paymentPct");
  const adsPct = getNum("adsPct");
  const affiliatePct = getNum("affiliatePct");
  const discountPct = getNum("discountPct");

  if (!resultBox) return;
  resultBox.style.display = "block";

  const biayaTetap = hpp + packing + profit + voucherRp;
  const totalPctFull = adminPct + cashbackPct + goPct + paymentPct + adsPct + affiliatePct;

  if (totalPctFull >= 100 || discountPct >= 100) {
    resultBox.className = "card result-box error";
    resultBox.innerHTML =
      "<strong>Total persentase potongan atau diskon tidak boleh 100% atau lebih.</strong><p class='subtitle'>Periksa kembali angka persentase yang Anda masukkan.</p>";
    resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }

  let hargaJual = biayaTetap / (1 - totalPctFull / 100);
  let potonganGo = hargaJual * (goPct / 100);

  if (goCap > 0 && potonganGo > goCap) {
    const pctTanpaGo = adminPct + cashbackPct + paymentPct + adsPct + affiliatePct;
    if (pctTanpaGo >= 100) {
      resultBox.className = "card result-box error";
      resultBox.innerHTML = "<strong>Persentase potongan lainnya terlalu besar.</strong>";
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    hargaJual = (biayaTetap + goCap) / (1 - pctTanpaGo / 100);
    potonganGo = goCap;
  }

  const potonganAdmin = hargaJual * (adminPct / 100);
  const potonganCashback = hargaJual * (cashbackPct / 100);
  const potonganPayment = hargaJual * (paymentPct / 100);
  const potonganAds = hargaJual * (adsPct / 100);
  const potonganAffiliate = hargaJual * (affiliatePct / 100);

  const totalPotonganSemua =
    potonganAdmin +
    potonganCashback +
    potonganGo +
    potonganPayment +
    potonganAds +
    potonganAffiliate +
    voucherRp;

  const danaCair = hargaJual - (potonganAdmin + potonganCashback + potonganGo + potonganPayment + voucherRp);
  const marginBersihPct = hargaJual > 0 ? (profit / hargaJual) * 100 : 0;

  const ruangIklan = profit + potonganAds;
  const breakEvenRoas = ruangIklan > 0 ? (hargaJual / ruangIklan).toFixed(2) + "x" : "-";

  const hargaCoret = discountPct > 0 ? hargaJual / (1 - discountPct / 100) : 0;

  const ringkasanTeks = [
    `Harga Jual Shopee: ${formatRupiah(hargaJual)}`,
    discountPct > 0 ? `Harga Coret (${discountPct}%): ${formatRupiah(hargaCoret)}` : null,
    `HPP + Packing: ${formatRupiah(hpp + packing)}`,
    `Target Untung: ${formatRupiah(profit)} (${marginBersihPct.toFixed(1)}%)`,
    `Total Potongan & Promo: ${formatRupiah(totalPotonganSemua)}`,
    `Break-Even ROAS Iklan: ${breakEvenRoas}`
  ]
    .filter(Boolean)
    .join("\n");

  resultBox.className = "card result-box";
  resultBox.innerHTML = `
    <div class="price-highlight">
      <div class="metric-label">Harga Jual Ideal (Setelah Diskon):</div>
      <div class="price-big">${formatRupiah(hargaJual)}</div>
      ${
        discountPct > 0
          ? `<div class="strike-info">Pasang Harga Coret: <del>${formatRupiah(hargaCoret)}</del> (Diskon ${discountPct}%)</div>`
          : ""
      }
    </div>

    <div class="metrics-grid">
      <div class="metric-box">
        <div class="metric-label">Margin Untung Bersih</div>
        <div class="metric-val">${marginBersihPct.toFixed(1)}% (${formatRupiah(profit)})</div>
      </div>
      <div class="metric-box">
        <div class="metric-label">Batas Aman Iklan (BE ROAS)</div>
        <div class="metric-val">${breakEvenRoas}</div>
      </div>
    </div>

    <div class="breakdown-title">Rincian Biaya &amp; Potongan:</div>
    <div class="row-item"><span>Modal (HPP) + Packing</span><strong>${formatRupiah(hpp + packing)}</strong></div>
    <div class="row-item"><span>Biaya Admin (${adminPct}%)</span><strong>${formatRupiah(potonganAdmin)}</strong></div>
    <div class="row-item"><span>Gratis Ongkir XTRA (${goPct}%${goCap > 0 ? ", maks " + formatRupiah(goCap) : ""})</span><strong>${formatRupiah(potonganGo)}</strong></div>
    <div class="row-item"><span>Cashback / Promo XTRA (${cashbackPct}%)</span><strong>${formatRupiah(potonganCashback)}</strong></div>
    <div class="row-item"><span>Biaya Layanan Bayar (${paymentPct}%)</span><strong>${formatRupiah(potonganPayment)}</strong></div>
    <div class="row-item"><span>Voucher Toko</span><strong>${formatRupiah(voucherRp)}</strong></div>
    <div class="row-item"><span>Budget Iklan (${adsPct}%) + Affiliate (${affiliatePct}%)</span><strong>${formatRupiah(potonganAds + potonganAffiliate)}</strong></div>
    <div class="row-item"><span>Estimasi Dana Cair ke Saldo</span><strong>${formatRupiah(danaCair)}</strong></div>

    <button type="button" class="btn-copy" id="copyBtn">Salin Ringkasan Hitungan</button>
  `;

  resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const copyBtn = document.getElementById("copyBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      salinKeClipboard(ringkasanTeks).then(function () {
        copyBtn.textContent = "Berhasil Disalin!";
        setTimeout(function () {
          copyBtn.textContent = "Salin Ringkasan Hitungan";
        }, 2000);
      });
    });
  }
}

if (form) {
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hitungHarga();
  });
}

if (resetBtn && form) {
  resetBtn.addEventListener("click", function () {
    form.reset();
    if (customAdminWrapper) customAdminWrapper.style.display = "none";
    if (resultBox) {
      resultBox.style.display = "none";
      resultBox.innerHTML = "";
    }
  });
}