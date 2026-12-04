document.addEventListener("DOMContentLoaded", function () {
  const calcForm = document.getElementById("calcForm");
  const resetBtn = document.getElementById("resetBtn");
  const resultBox = document.getElementById("resultBox");

  const storePreset = document.getElementById("storePreset");
  const customAdminWrapper = document.getElementById("customAdminWrapper");
  const customAdminInput = document.getElementById("customAdminInput");
  const adminPctInput = document.getElementById("adminPct");

  const btnCompareXtra = document.getElementById("btnCompareXtra");
  const compareResult = document.getElementById("compareResult");

  const actualPriceInput = document.getElementById("actualPrice");
  const btnReverseCalc = document.getElementById("btnReverseCalc");
  const reverseResult = document.getElementById("reverseResult");

  const PRESET_ADMIN = {
    nonstar_new: 0,
    nonstar: 6.5,
    star: 7.5,
    mall: 8.5
  };

  function getNum(id) {
    const el = document.getElementById(id);
    if (!el) return 0;
    const val = parseFloat(el.value);
    return Number.isFinite(val) ? val : 0;
  }

  function formatRp(amount) {
    const rounded = Math.round(amount);
    return "Rp " + rounded.toLocaleString("id-ID");
  }

  function hitungHargaIdeal(params) {
    const {
      hpp,
      packing,
      profit,
      voucherRp,
      adminPct,
      cashbackPct,
      goPct,
      goCap,
      paymentPct,
      adsPct,
      affiliatePct
    } = params;

    const totalBiayaTetap = hpp + packing + profit + voucherRp;
    const totalPctDenganGo = adminPct + cashbackPct + goPct + paymentPct + adsPct + affiliatePct;
    const totalPctTanpaGo = adminPct + cashbackPct + paymentPct + adsPct + affiliatePct;

    if (totalPctDenganGo >= 0.99 || totalPctTanpaGo >= 0.99) {
      return { error: "Total persentase potongan tidak boleh mencapai atau melebihi 99%." };
    }

    let hargaJual = totalBiayaTetap / (1 - totalPctDenganGo);
    if (goCap > 0 && hargaJual * goPct > goCap) {
      hargaJual = (totalBiayaTetap + goCap) / (1 - totalPctTanpaGo);
    }

    const biayaAdmin = hargaJual * adminPct;
    const biayaCashback = hargaJual * cashbackPct;
    const potonganGoRaw = hargaJual * goPct;
    const biayaGo = goCap > 0 ? Math.min(potonganGoRaw, goCap) : potonganGoRaw;
    const biayaPayment = hargaJual * paymentPct;
    const biayaAds = hargaJual * adsPct;
    const biayaAffiliate = hargaJual * affiliatePct;

    const totalPotonganShopee = biayaAdmin + biayaCashback + biayaGo + biayaPayment;
    const totalPemasaran = biayaAds + biayaAffiliate;
    const labaBersihAktual =
      hargaJual - hpp - packing - voucherRp - totalPotonganShopee - totalPemasaran;

    const marginPersen = hargaJual > 0 ? (labaBersihAktual / hargaJual) * 100 : 0;
    const kontribusiSebelumAds =
      hargaJual - hpp - packing - voucherRp - totalPotonganShopee - biayaAffiliate;
    const beRoas =
      kontribusiSebelumAds > 0 ? (hargaJual / kontribusiSebelumAds).toFixed(2) : null;

    return {
      hargaJual,
      biayaAdmin,
      biayaCashback,
      biayaGo,
      biayaPayment,
      biayaAds,
      biayaAffiliate,
      totalPotonganShopee,
      totalPemasaran,
      labaBersihAktual,
      marginPersen,
      beRoas
    };
  }

  function hitungUntungDariHarga(hargaJual, params) {
    const {
      hpp,
      packing,
      voucherRp,
      adminPct,
      cashbackPct,
      goPct,
      goCap,
      paymentPct,
      adsPct,
      affiliatePct
    } = params;

    const biayaAdmin = hargaJual * adminPct;
    const biayaCashback = hargaJual * cashbackPct;
    const potonganGoRaw = hargaJual * goPct;
    const biayaGo = goCap > 0 ? Math.min(potonganGoRaw, goCap) : potonganGoRaw;
    const biayaPayment = hargaJual * paymentPct;
    const biayaAds = hargaJual * adsPct;
    const biayaAffiliate = hargaJual * affiliatePct;

    const totalPotonganSemua =
      biayaAdmin + biayaCashback + biayaGo + biayaPayment + biayaAds + biayaAffiliate;

    const untungBersih = hargaJual - hpp - packing - voucherRp - totalPotonganSemua;
    const marginPersen = hargaJual > 0 ? (untungBersih / hargaJual) * 100 : 0;
    const kontribusiSebelumAds =
      hargaJual -
      hpp -
      packing -
      voucherRp -
      (biayaAdmin + biayaCashback + biayaGo + biayaPayment + biayaAffiliate);
    const beRoas =
      kontribusiSebelumAds > 0 ? (hargaJual / kontribusiSebelumAds).toFixed(2) : null;

    return {
      biayaAdmin,
      biayaCashback,
      biayaGo,
      biayaPayment,
      biayaAds,
      biayaAffiliate,
      untungBersih,
      marginPersen,
      beRoas
    };
  }

  function ambilInputSaatIni() {
    return {
      hpp: getNum("hpp"),
      packing: getNum("packing"),
      profit: getNum("profit"),
      voucherRp: getNum("voucherRp"),
      adminPct: getNum("adminPct") / 100,
      cashbackPct: getNum("cashbackPct") / 100,
      goPct: getNum("goPct") / 100,
      goCap: getNum("goCap"),
      paymentPct: getNum("paymentPct") / 100,
      adsPct: getNum("adsPct") / 100,
      affiliatePct: getNum("affiliatePct") / 100,
      discountPct: getNum("discountPct") / 100
    };
  }

  function renderPerbandinganXtra(params) {
    if (!compareResult) return;

    if (params.hpp <= 0) {
      compareResult.style.display = "block";
      compareResult.classList.add("error");
      compareResult.innerHTML = `<div class="hint">Masukkan Modal Produk / HPP terlebih dahulu (lebih dari Rp 0).</div>`;
      return;
    }

    const skenarioIkut = hitungHargaIdeal(params);
    if (skenarioIkut.error) {
      compareResult.style.display = "block";
      compareResult.classList.add("error");
      compareResult.innerHTML = `<div class="hint">${skenarioIkut.error}</div>`;
      return;
    }

    const paramsTanpaXtra = {
      ...params,
      cashbackPct: 0,
      goPct: 0,
      goCap: 0
    };
    const skenarioTanpa = hitungHargaIdeal(paramsTanpaXtra);

    const selisihHarga = skenarioIkut.hargaJual - skenarioTanpa.hargaJual;

    // Simulasi jika harga jual disamakan memakai harga ideal "Ikut XTRA"
    const untungJikaSamakanHargaIkut = hitungUntungDariHarga(skenarioIkut.hargaJual, paramsTanpaXtra);
    const ekstraUntungJikaHargaDisamakan =
      untungJikaSamakanHargaIkut.untungBersih - skenarioIkut.labaBersihAktual;

    compareResult.style.display = "block";
    compareResult.classList.remove("error");

    compareResult.innerHTML = `
      <div class="metrics-grid" style="margin-bottom: 12px;">
        <div class="price-highlight" style="margin-bottom: 0; padding: 12px;">
          <div class="hint" style="margin-top: 0;">Harga Ideal (Ikut XTRA)</div>
          <div style="font-size: 1.2rem; font-weight: 900; color: var(--accent-dark); font-variant-numeric: tabular-nums;">
            ${formatRp(skenarioIkut.hargaJual)}
          </div>
          <div class="hint">Biaya XTRA: ${formatRp(skenarioIkut.biayaCashback + skenarioIkut.biayaGo)}</div>
        </div>

        <div class="price-highlight" style="margin-bottom: 0; padding: 12px;">
          <div class="hint" style="margin-top: 0;">Harga Ideal (Tanpa XTRA)</div>
          <div style="font-size: 1.2rem; font-weight: 900; color: var(--text); font-variant-numeric: tabular-nums;">
            ${formatRp(skenarioTanpa.hargaJual)}
          </div>
          <div class="hint">Biaya XTRA: Rp 0</div>
        </div>
      </div>

      <div class="breakdown-title">Ringkasan Selisih Skenario</div>
      <div class="row-item">
        <span>Selisih Harga Jual (Ikut vs Tanpa XTRA)</span>
        <strong>${selisihHarga >= 0 ? "+" : ""}${formatRp(selisihHarga)}</strong>
      </div>
      <div class="row-item">
        <span>Untung Jika Pakai Harga ${formatRp(skenarioIkut.hargaJual)} (Ikut XTRA)</span>
        <strong>${formatRp(skenarioIkut.labaBersihAktual)}</strong>
      </div>
      <div class="row-item">
        <span>Untung Jika Pakai Harga ${formatRp(skenarioIkut.hargaJual)} (Tanpa XTRA)</span>
        <strong>${formatRp(untungJikaSamakanHargaIkut.untungBersih)}</strong>
      </div>
      <div class="row-item">
        <span>Tambahan Untung Jika Tidak Ikut XTRA (Harga Sama)</span>
        <strong>${ekstraUntungJikaHargaDisamakan >= 0 ? "+" : ""}${formatRp(ekstraUntungJikaHargaDisamakan)}</strong>
      </div>
    `;
  }

  // Atur preset tarif admin toko
  storePreset.addEventListener("change", function () {
    const selected = storePreset.value;
    if (selected === "custom") {
      customAdminWrapper.style.display = "block";
      adminPctInput.value = customAdminInput.value || 6.5;
    } else {
      customAdminWrapper.style.display = "none";
      if (Object.prototype.hasOwnProperty.call(PRESET_ADMIN, selected)) {
        adminPctInput.value = PRESET_ADMIN[selected];
      }
    }
  });

  customAdminInput.addEventListener("input", function () {
    if (storePreset.value === "custom") {
      adminPctInput.value = customAdminInput.value;
    }
  });

  // 1. Perhitungan Harga Jual Ideal
  calcForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const params = ambilInputSaatIni();
    const {
      hpp,
      packing,
      voucherRp,
      adminPct,
      cashbackPct,
      goPct,
      paymentPct,
      adsPct,
      affiliatePct,
      discountPct
    } = params;

    if (hpp <= 0) {
      resultBox.style.display = "block";
      resultBox.classList.add("error");
      resultBox.innerHTML = `<div class="hint">Masukkan Modal Produk / HPP terlebih dahulu (lebih dari Rp 0).</div>`;
      return;
    }

    const hasil = hitungHargaIdeal(params);
    if (hasil.error) {
      resultBox.style.display = "block";
      resultBox.classList.add("error");
      resultBox.innerHTML = `<div class="hint">${hasil.error}</div>`;
      return;
    }

    const {
      hargaJual,
      biayaAdmin,
      biayaCashback,
      biayaGo,
      biayaPayment,
      biayaAds,
      biayaAffiliate,
      totalPotonganShopee,
      totalPemasaran,
      labaBersihAktual,
      marginPersen,
      beRoas
    } = hasil;

    let strikeHtml = "";
    let hargaCoretText = "";
    if (discountPct > 0 && discountPct < 0.96) {
      const hargaCoret = hargaJual / (1 - discountPct);
      hargaCoretText = `Harga Coret (Diskon ${Math.round(discountPct * 100)}%): ${formatRp(hargaCoret)}`;
      strikeHtml = `
        <div class="strike-info">
          Pasang Harga Coret: <del>${formatRp(hargaCoret)}</del> (Diskon ${Math.round(discountPct * 100)}%)
        </div>
      `;
    }

    resultBox.style.display = "block";
    resultBox.classList.remove("error");

    resultBox.innerHTML = `
      <div class="price-highlight">
        <div>Rekomendasi Harga Jual Ideal</div>
        <div class="price-big">${formatRp(hargaJual)}</div>
        ${strikeHtml}
      </div>

      <div class="metrics-grid">
        <div class="price-highlight" style="margin-bottom: 0; padding: 11px;">
          <div class="hint" style="margin-top: 0;">Margin Bersih</div>
          <div style="font-size: 1.15rem; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums;">
            ${marginPersen.toFixed(1)}%
          </div>
        </div>
        <div class="price-highlight" style="margin-bottom: 0; padding: 11px;">
          <div class="hint" style="margin-top: 0;">Batas Aman (BE ROAS)</div>
          <div style="font-size: 1.15rem; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums;">
            ${beRoas ? beRoas + "x" : "-"}
          </div>
        </div>
      </div>

      <div class="breakdown-title">Rincian Biaya &amp; Potongan</div>
      <div class="row-item"><span>Modal Produk (HPP)</span><strong>${formatRp(hpp)}</strong></div>
      <div class="row-item"><span>Biaya Packing / Ops</span><strong>${formatRp(packing)}</strong></div>
      <div class="row-item"><span>Voucher Toko</span><strong>${formatRp(voucherRp)}</strong></div>
      <div class="row-item"><span>Biaya Admin (${(adminPct * 100).toFixed(1)}%)</span><strong>${formatRp(biayaAdmin)}</strong></div>
      <div class="row-item"><span>Cashback / Promo XTRA (${(cashbackPct * 100).toFixed(1)}%)</span><strong>${formatRp(biayaCashback)}</strong></div>
      <div class="row-item"><span>Gratis Ongkir XTRA (${(goPct * 100).toFixed(1)}%)</span><strong>${formatRp(biayaGo)}</strong></div>
      <div class="row-item"><span>Biaya Layanan Pembayaran (${(paymentPct * 100).toFixed(1)}%)</span><strong>${formatRp(biayaPayment)}</strong></div>
      <div class="row-item"><span>Budget Iklan (${(adsPct * 100).toFixed(1)}%)</span><strong>${formatRp(biayaAds)}</strong></div>
      <div class="row-item"><span>Komisi Affiliate (${(affiliatePct * 100).toFixed(1)}%)</span><strong>${formatRp(biayaAffiliate)}</strong></div>
      <div class="row-item"><span>Target Untung Bersih</span><strong>${formatRp(labaBersihAktual)}</strong></div>

      <button type="button" id="copySummaryBtn" class="btn-copy">Salin Ringkasan Hitungan</button>
    `;

    if (actualPriceInput && !actualPriceInput.value) {
      actualPriceInput.value = Math.round(hargaJual);
    }

    // Perbarui perbandingan skenario XTRA otomatis bila sebelumnya sudah dibuka
    if (compareResult && compareResult.style.display === "block") {
      renderPerbandinganXtra(params);
    }

    const copyBtn = document.getElementById("copySummaryBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        const summaryLines = [
          "Rincian Harga Jual Shopee",
          `Harga Jual Ideal: ${formatRp(hargaJual)}`,
          hargaCoretText,
          `HPP: ${formatRp(hpp)} | Packing: ${formatRp(packing)}`,
          `Potongan Platform: ${formatRp(totalPotonganShopee)}`,
          `Iklan & Affiliate: ${formatRp(totalPemasaran)}`,
          `Untung Bersih: ${formatRp(labaBersihAktual)} (${marginPersen.toFixed(1)}%)`,
          `BE ROAS: ${beRoas ? beRoas + "x" : "-"}`
        ].filter(Boolean);

        navigator.clipboard.writeText(summaryLines.join("\n")).then(function () {
          copyBtn.textContent = "Ringkasan Tersalin!";
          setTimeout(function () {
            copyBtn.textContent = "Salin Ringkasan Hitungan";
          }, 2000);
        });
      });
    }
  });

  // 2. Perbandingan Skenario Ikut XTRA vs Tidak Ikut XTRA
  if (btnCompareXtra) {
    btnCompareXtra.addEventListener("click", function () {
      renderPerbandinganXtra(ambilInputSaatIni());
    });
  }

  // 3. Mode Kalkulator Balik: Cek Untung dari Harga Jual di Toko
  btnReverseCalc.addEventListener("click", function () {
    const hargaJual = getNum("actualPrice");
    const params = ambilInputSaatIni();

    if (hargaJual <= 0) {
      reverseResult.style.display = "block";
      reverseResult.classList.add("error");
      reverseResult.innerHTML = `<div class="hint">Masukkan harga jual di toko terlebih dahulu (lebih dari Rp 0).</div>`;
      return;
    }

    const balik = hitungUntungDariHarga(hargaJual, params);

    reverseResult.style.display = "block";
    reverseResult.classList.toggle("error", balik.untungBersih < 0);

    reverseResult.innerHTML = `
      <div class="price-highlight">
        <div>Estimasi Untung Bersih</div>
        <div class="price-big">${formatRp(balik.untungBersih)}</div>
        <div class="strike-info">
          Margin: <strong>${balik.marginPersen.toFixed(1)}%</strong> ·
          BE ROAS: <strong>${balik.beRoas ? balik.beRoas + "x" : "Tidak tercapai"}</strong>
        </div>
      </div>

      <div class="breakdown-title">Ringkasan Potongan dari Harga ${formatRp(hargaJual)}</div>
      <div class="row-item"><span>HPP &amp; Packing</span><strong>${formatRp(params.hpp + params.packing)}</strong></div>
      <div class="row-item"><span>Voucher Toko</span><strong>${formatRp(params.voucherRp)}</strong></div>
      <div class="row-item"><span>Biaya Admin &amp; Pembayaran</span><strong>${formatRp(balik.biayaAdmin + balik.biayaPayment)}</strong></div>
      <div class="row-item"><span>Cashback &amp; Gratis Ongkir XTRA</span><strong>${formatRp(balik.biayaCashback + balik.biayaGo)}</strong></div>
      <div class="row-item"><span>Iklan &amp; Affiliate</span><strong>${formatRp(balik.biayaAds + balik.biayaAffiliate)}</strong></div>
      <div class="row-item"><span>Laba Bersih Akhir</span><strong>${formatRp(balik.untungBersih)}</strong></div>
    `;
  });

  // Tombol Reset
  resetBtn.addEventListener("click", function () {
    calcForm.reset();
    customAdminWrapper.style.display = "none";
    resultBox.style.display = "none";
    resultBox.innerHTML = "";
    if (compareResult) {
      compareResult.style.display = "none";
      compareResult.innerHTML = "";
    }
    if (actualPriceInput) actualPriceInput.value = "";
    reverseResult.style.display = "none";
    reverseResult.innerHTML = "";
  });
});
