/* =========================================================
   FORTITUDE ROOFING — MAKE SAFE REPORT BUILDER
   script.js
   -----------------------------------------------------------
   Plain JavaScript, no frameworks, no backend.
   Same approach as the Roof Report builder:
     - photos are read as base64 data URLs and kept in memory
     - "Generate PDF" builds a print-only version of the report
       (#printView) mirroring the reference template, then
       calls window.print() for a text-selectable PDF.
========================================================= */

/* ---------------------------------------------------------
   1. STATE
--------------------------------------------------------- */
const photos = {
  damagePhotos: [],
  completionPhotos: []
};

let signatureDataUrl = "";
let supplierRowCount = 0;

/* ---------------------------------------------------------
   2. SUPPLIERS — repeatable rows
--------------------------------------------------------- */
function addSupplierRow(values) {
  const id = supplierRowCount++;
  const wrap = document.createElement("div");
  wrap.className = "repeat-row";
  wrap.dataset.rowId = id;
  wrap.innerHTML = `
    <label>Supplier Name
      <input type="text" class="supplier-name" value="${values ? esc(values.name) : ""}">
    </label>
    <label>Trade / Service
      <input type="text" class="supplier-trade" value="${values ? esc(values.trade) : ""}">
    </label>
    <label>Contact Number
      <input type="text" class="supplier-contact" value="${values ? esc(values.contact) : ""}">
    </label>
    <button type="button" class="repeat-row__remove" title="Remove supplier">×</button>
  `;
  wrap.querySelector(".repeat-row__remove").addEventListener("click", () => wrap.remove());
  document.getElementById("suppliersList").appendChild(wrap);
}

document.getElementById("btnAddSupplier").addEventListener("click", () => addSupplierRow());

function getSuppliers() {
  return Array.from(document.querySelectorAll("#suppliersList .repeat-row")).map(row => ({
    name: row.querySelector(".supplier-name").value,
    trade: row.querySelector(".supplier-trade").value,
    contact: row.querySelector(".supplier-contact").value
  })).filter(s => s.name || s.trade || s.contact);
}

/* ---------------------------------------------------------
   3. PHOTO UPLOAD HANDLING
--------------------------------------------------------- */
document.querySelectorAll(".photo-input").forEach(input => {
  input.addEventListener("change", (e) => {
    const field = input.dataset.target;
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        photos[field].push({ dataUrl: ev.target.result, name: file.name });
        renderPreview(field);
      };
      reader.readAsDataURL(file);
    });
    input.value = "";
  });
});

function renderPreview(field) {
  const container = document.getElementById(`preview-${field}`);
  if (!container) return;
  container.innerHTML = "";

  photos[field].forEach((photo, index) => {
    const thumb = document.createElement("div");
    thumb.className = "photo-thumb";

    const img = document.createElement("img");
    img.src = photo.dataUrl;
    img.alt = photo.name;
    thumb.appendChild(img);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "photo-thumb__remove";
    removeBtn.textContent = "×";
    removeBtn.title = "Remove photo";
    removeBtn.addEventListener("click", () => {
      photos[field].splice(index, 1);
      renderPreview(field);
    });
    thumb.appendChild(removeBtn);

    container.appendChild(thumb);
  });
}

/* ---------------------------------------------------------
   4. SIGNATURE PAD
--------------------------------------------------------- */
const sigCanvas = document.getElementById("signaturePad");
const sigCtx = sigCanvas.getContext("2d");
let drawing = false;

function getPos(evt) {
  const rect = sigCanvas.getBoundingClientRect();
  const scaleX = sigCanvas.width / rect.width;
  const scaleY = sigCanvas.height / rect.height;
  const point = evt.touches ? evt.touches[0] : evt;
  return {
    x: (point.clientX - rect.left) * scaleX,
    y: (point.clientY - rect.top) * scaleY
  };
}
function startDraw(evt) {
  drawing = true;
  const { x, y } = getPos(evt);
  sigCtx.beginPath();
  sigCtx.moveTo(x, y);
  evt.preventDefault();
}
function moveDraw(evt) {
  if (!drawing) return;
  const { x, y } = getPos(evt);
  sigCtx.lineWidth = 2;
  sigCtx.lineCap = "round";
  sigCtx.strokeStyle = "#2b2b2b";
  sigCtx.lineTo(x, y);
  sigCtx.stroke();
  evt.preventDefault();
}
function endDraw() {
  if (!drawing) return;
  drawing = false;
  signatureDataUrl = sigCanvas.toDataURL("image/png");
}
sigCanvas.addEventListener("mousedown", startDraw);
sigCanvas.addEventListener("mousemove", moveDraw);
window.addEventListener("mouseup", endDraw);
sigCanvas.addEventListener("touchstart", startDraw, { passive: false });
sigCanvas.addEventListener("touchmove", moveDraw, { passive: false });
sigCanvas.addEventListener("touchend", endDraw);

document.getElementById("btnClearSignature").addEventListener("click", () => {
  sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
  signatureDataUrl = "";
});

/* ---------------------------------------------------------
   5. FORM DATA COLLECTION
--------------------------------------------------------- */
function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value : "";
}
function getChecked(name) {
  return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map(i => i.value);
}
function getRadio(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : "";
}

function collectFormData() {
  return {
    propertyAddress: getValue("propertyAddress"),
    brand: getValue("brand"),
    claimNo: getValue("claimNo"),

    builder: getValue("builder"),
    jobNo: getValue("jobNo"),
    supervisorName: getValue("supervisorName"),
    supervisorPhone: getValue("supervisorPhone"),
    supervisorEmail: getValue("supervisorEmail"),

    metOnSite: getValue("metOnSite"),
    attendedByName: getValue("attendedByName"),
    attendedDate: getValue("attendedDate"),
    designType: getValue("designType"),
    propertyType: getValue("propertyType"),
    numFloors: getValue("numFloors"),
    propertyAge: getValue("propertyAge"),
    claddingType: getValue("claddingType"),
    floorArea: getValue("floorArea"),
    propertyCondition: getRadio("propertyCondition"),

    asbestos: getRadio("asbestos"),
    structuralDamage: getRadio("structuralDamage"),
    exposedWires: getRadio("exposedWires"),
    mould: getRadio("mould"),
    safetyOther: getValue("safetyOther"),

    causation: getValue("causation"),
    resultantDamage: getValue("resultantDamage"),
    rectification: getValue("rectification"),

    trades: getChecked("trades"),
    materialsUsed: getValue("materialsUsed"),

    inspectorName: getValue("inspectorName"),
    signatureDate: getValue("signatureDate")
  };
}

/* ---------------------------------------------------------
   6. HELPERS FOR BUILDING THE PRINT VIEW
--------------------------------------------------------- */
function esc(str) {
  if (str === undefined || str === null) return "";
  const div = document.createElement("div");
  div.textContent = String(str);
  return div.innerHTML;
}
function row(label, value) {
  return `<tr><td class="rpt-label">${esc(label)}</td><td>${esc(value) || "&nbsp;"}</td></tr>`;
}
function checklistRow(label, options, selected) {
  const items = options.map(opt => {
    const isChecked = selected.includes(opt);
    return `<div class="rpt-check-item"><span class="box ${isChecked ? "checked" : ""}">${isChecked ? "✓" : ""}</span><span>${esc(opt)}</span></div>`;
  }).join("");
  return `<tr><td class="rpt-label">${esc(label)}</td><td><div class="rpt-check-list">${items}</div></td></tr>`;
}
function radioRow(label, options, selectedValue) {
  return checklistRow(label, options, selectedValue ? [selectedValue] : []);
}
function photoBlock(label, list) {
  if (!list || list.length === 0) {
    return `<div class="rpt-photo-block"><p class="rpt-photo-block__label">${esc(label)}</p><p class="rpt-no-photos">No images uploaded</p></div>`;
  }
  const imgs = list.map(p => `<img src="${p.dataUrl}" alt="${esc(p.name)}">`).join("");
  return `<div class="rpt-photo-block"><p class="rpt-photo-block__label">${esc(label)}</p><div class="rpt-photo-grid">${imgs}</div></div>`;
}
function sectionHeader(text) {
  return `<div class="rpt-section">${esc(text)}</div>`;
}
function reportHeader() {
  return `
    <div class="rpt-header">
      <img src="assets/fortitude-logo.png" alt="Fortitude Roofing">
      <div class="rpt-header__company">
        Fortitude Roofing
        <span>Unit 3/9 Exeter Way, Caloundra West QLD 4551</span>
        <span>accounts@fortituderoofing.com.au</span>
        <span>ABN: 86 691 783 5</span>
      </div>
    </div>`;
}
function reportFooter(pageNum, totalPages) {
  return `<div class="rpt-footer"><span>Commercial-in-confidence</span><span>Page ${pageNum} of ${totalPages}</span></div>`;
}

/* ---------------------------------------------------------
   7. BUILD THE FULL PRINT VIEW HTML
--------------------------------------------------------- */
function buildPrintView() {
  const d = collectFormData();
  const suppliers = getSuppliers();
  const totalPages = 3;

  let html = "";

  /* ---- PAGE 1 : overview + suppliers + site details + safety start ---- */
  html += `<section class="rpt-page">`;
  html += reportHeader();
  html += `<h1 class="rpt-title">Make Safe Report</h1>`;

  html += sectionHeader("Report For");
  html += `<table class="rpt-table">`;
  html += row("Property Address", d.propertyAddress);
  html += row("Insurance Brand", d.brand);
  html += row("Claim No.", d.claimNo);
  html += `</table>`;

  html += sectionHeader("Prepared By");
  html += `<table class="rpt-table">`;
  html += row("Builder", d.builder);
  html += row("Job / PO No.", d.jobNo);
  html += row("Supervisor Name", d.supervisorName);
  html += row("Supervisor Phone", d.supervisorPhone);
  html += row("Supervisor Email", d.supervisorEmail);
  html += `</table>`;

  html += sectionHeader("Suppliers");
  if (suppliers.length === 0) {
    html += `<p class="rpt-no-photos">No suppliers listed</p>`;
  } else {
    html += `<table class="rpt-table">`;
    html += `<tr><td class="rpt-label">Supplier Name</td><td class="rpt-label">Trade / Service</td><td class="rpt-label">Contact</td></tr>`;
    suppliers.forEach(s => {
      html += `<tr><td>${esc(s.name) || "&nbsp;"}</td><td>${esc(s.trade) || "&nbsp;"}</td><td>${esc(s.contact) || "&nbsp;"}</td></tr>`;
    });
    html += `</table>`;
  }

  html += sectionHeader("Site Details");
  html += `<table class="rpt-table">`;
  html += row("Met on Site With", d.metOnSite);
  html += row("Attended By - Name", d.attendedByName);
  html += row("Date Attended", d.attendedDate);
  html += row("Design Type", d.designType);
  html += row("Property Type", d.propertyType);
  html += row("Number of Floors", d.numFloors);
  html += row("Approximate Age of Property (years)", d.propertyAge);
  html += radioRow("Property Condition", ["Excellent", "Good", "Average", "Poor"], d.propertyCondition);
  html += row("Cladding Type", d.claddingType);
  html += row("Approximate Floor Area (m²)", d.floorArea);
  html += `</table>`;

  html += reportFooter(1, totalPages);
  html += `</section>`;

  /* ---- PAGE 2 : safety/hazard + point of entry/causation + damage photos ---- */
  html += `<section class="rpt-page">`;
  html += reportHeader();

  html += sectionHeader("Safety / Hazard Advice");
  html += `<table class="rpt-table">`;
  html += radioRow("Potential Asbestos Exposure", ["Yes", "No"], d.asbestos);
  html += radioRow("Structural Damage", ["Yes", "No"], d.structuralDamage);
  html += radioRow("Exposed Electrical Wires", ["Yes", "No"], d.exposedWires);
  html += radioRow("Mould", ["Yes", "No"], d.mould);
  html += row("Other", d.safetyOther);
  html += `</table>`;

  html += sectionHeader("Point of Entry and Causation");
  html += `<table class="rpt-table">`;
  html += row("Causation", d.causation);
  html += row("Resultant Damage", d.resultantDamage);
  html += `</table>`;
  html += `<p class="rpt-disclaimer">This report has been produced to facilitate claim resolution, is unbiased and objective, and is based on the information available at the time of writing.</p>`;
  html += photoBlock("Add Photos of Damage", photos.damagePhotos);
  html += `<table class="rpt-table">`;
  html += row("Rectification", d.rectification);
  html += `</table>`;

  html += reportFooter(2, totalPages);
  html += `</section>`;

  /* ---- PAGE 3 : completion photos + trades required + materials + sign-off ---- */
  html += `<section class="rpt-page">`;
  html += reportHeader();

  html += sectionHeader("Make Safe Completion");
  html += photoBlock("Add Photos of Make Safe Completion", photos.completionPhotos);

  html += sectionHeader("Trades Required to Complete Make Safe");
  html += `<table class="rpt-table">`;
  html += checklistRow("Please tick/select trades required to complete make safe", [
    "Asbestos Specialist", "Arborist", "Builders Labourer", "Carpenters", "Electrician",
    "Glazier", "Hire Company", "Locksmith", "Restoration", "Roofers", "Plumber", "Cabinet Maker"
  ], d.trades);
  html += row("List Materials Used from Stock", d.materialsUsed);
  html += `</table>`;

  html += sectionHeader("Inspector Sign-Off");
  html += `<table class="rpt-table">`;
  html += row("Inspector Name", d.inspectorName);
  html += row("Date", d.signatureDate);
  html += `</table>`;
  if (signatureDataUrl) {
    html += `<div class="rpt-signature"><img src="${signatureDataUrl}" alt="Signature"></div>`;
  } else {
    html += `<p class="rpt-no-photos">No signature captured</p>`;
  }

  html += reportFooter(3, totalPages);
  html += `</section>`;

  document.getElementById("printView").innerHTML = html;
}

/* ---------------------------------------------------------
   8. GENERATE PDF
--------------------------------------------------------- */
document.getElementById("btnGeneratePdf").addEventListener("click", () => {
  buildPrintView();
  setTimeout(() => window.print(), 150);
});

/* ---------------------------------------------------------
   9. DRAFT SAVE / LOAD (localStorage)
--------------------------------------------------------- */
const DRAFT_KEY = "fortitude_make_safe_report_draft";

document.getElementById("btnSaveDraft").addEventListener("click", () => {
  const data = collectFormData();
  const draft = {
    fields: data,
    suppliers: getSuppliers(),
    photos: photos,
    signature: signatureDataUrl
  };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    alert("Draft saved to this browser.");
  } catch (err) {
    alert("Could not save draft (storage may be full). Try removing some photos.");
  }
});

document.getElementById("btnLoadDraft").addEventListener("click", () => {
  const raw = localStorage.getItem(DRAFT_KEY);
  if (!raw) {
    alert("No saved draft found on this browser.");
    return;
  }
  const draft = JSON.parse(raw);

  Object.keys(draft.fields).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = draft.fields[id];
  });

  restoreRadioGroup("propertyCondition", draft.fields.propertyCondition);
  restoreRadioGroup("asbestos", draft.fields.asbestos);
  restoreRadioGroup("structuralDamage", draft.fields.structuralDamage);
  restoreRadioGroup("exposedWires", draft.fields.exposedWires);
  restoreRadioGroup("mould", draft.fields.mould);
  restoreCheckedGroup("trades", draft.fields.trades);

  // restore suppliers
  document.getElementById("suppliersList").innerHTML = "";
  (draft.suppliers || []).forEach(s => addSupplierRow(s));

  // restore photos
  Object.keys(photos).forEach(field => {
    photos[field] = (draft.photos && draft.photos[field]) || [];
    renderPreview(field);
  });

  // restore signature
  if (draft.signature) {
    signatureDataUrl = draft.signature;
    const img = new Image();
    img.onload = () => {
      sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      sigCtx.drawImage(img, 0, 0, sigCanvas.width, sigCanvas.height);
    };
    img.src = draft.signature;
  }

  alert("Draft loaded.");
});

function restoreCheckedGroup(name, values) {
  if (!values) return;
  document.querySelectorAll(`input[name="${name}"]`).forEach(input => {
    input.checked = values.includes(input.value);
  });
}
function restoreRadioGroup(name, value) {
  if (!value) return;
  document.querySelectorAll(`input[name="${name}"]`).forEach(input => {
    input.checked = input.value === value;
  });
}

/* ---------------------------------------------------------
   10. CLEAR FORM
--------------------------------------------------------- */
document.getElementById("btnClearForm").addEventListener("click", () => {
  if (!confirm("Clear all fields, suppliers, photos and the signature? This cannot be undone.")) return;

  document.getElementById("reportForm").reset();
  document.getElementById("builder").value = "Fortitude Roofing";
  document.getElementById("suppliersList").innerHTML = "";

  Object.keys(photos).forEach(field => {
    photos[field] = [];
    renderPreview(field);
  });

  sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
  signatureDataUrl = "";
});

/* ---------------------------------------------------------
   11. INITIAL STATE — start with one empty supplier row
--------------------------------------------------------- */
addSupplierRow();
