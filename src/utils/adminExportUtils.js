import { Alert, Platform } from "react-native";

// ============================================================
// HELPERS
// ============================================================
const escapeHtml = (val) => {
    if (val === null || val === undefined) return "";
    return String(val)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

const escapeXml = (val) => {
    if (val === null || val === undefined) return "";
    return String(val)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
};

export const formatRupiah = (amount) => {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
};

export const formatTanggalIndo = (dateStr, withTime = false) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    const opts = { day: "numeric", month: "long", year: "numeric" };
    if (withTime) {
        opts.hour = "2-digit";
        opts.minute = "2-digit";
    }
    return d.toLocaleDateString("id-ID", opts);
};

const formatNowTimestamp = () => {
    return new Date().toLocaleString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }) + " WIB";
};

// ============================================================
// PURE-JS OOXML (.XLSX) GENERATOR (ZERO DEPENDENCIES)
// Produces genuine Microsoft Excel .xlsx files with multiple sheets,
// styled headers, column widths, and Rupiah number formatting.
// ============================================================
const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[n] = c >>> 0;
    }
    return table;
})();

const crc32 = (bytes) => {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
};

const encodeUtf8 = (str) => {
    if (typeof TextEncoder !== "undefined") {
        return new TextEncoder().encode(str);
    }
    const utf8 = unescape(encodeURIComponent(str));
    const arr = new Uint8Array(utf8.length);
    for (let i = 0; i < utf8.length; i++) arr[i] = utf8.charCodeAt(i);
    return arr;
};

const buildZipBytes = (files) => {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
        const nameBytes = encodeUtf8(file.name);
        const dataBytes = typeof file.content === "string" ? encodeUtf8(file.content) : file.content;
        const crc = crc32(dataBytes);
        const size = dataBytes.length;

        // Local file header (30 bytes + name)
        const localHeader = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true); // UTF-8 flag
        lv.setUint16(8, 0, true); // Store (no compression)
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, size, true);
        lv.setUint32(22, size, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        localHeader.set(nameBytes, 30);

        localParts.push(localHeader, dataBytes);

        // Central directory header (46 bytes + name)
        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, size, true);
        cv.setUint32(24, size, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(nameBytes, 46);

        centralParts.push(centralHeader);
        offset += localHeader.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const part of localParts) {
        out.set(part, pos);
        pos += part.length;
    }
    for (const part of centralParts) {
        out.set(part, pos);
        pos += part.length;
    }
    out.set(eocd, pos);
    return out;
};

const colIndexToLetter = (idx) => {
    let n = idx + 1;
    let letters = "";
    while (n > 0) {
        const rem = (n - 1) % 26;
        letters = String.fromCharCode(65 + rem) + letters;
        n = Math.floor((n - 1) / 26);
    }
    return letters;
};

const buildWorksheetXml = (sheet) => {
    const colsXml = (sheet.columns || [])
        .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
        .join("");

    const rowsXml = (sheet.rows || [])
        .map((row, rIdx) => {
            const rowNum = rIdx + 1;
            const cells = (row || [])
                .map((cell, cIdx) => {
                    if (cell === null || cell === undefined) return "";
                    const ref = `${colIndexToLetter(cIdx)}${rowNum}`;
                    const obj =
                        typeof cell === "object" && cell !== null && "v" in cell
                            ? cell
                            : { v: cell, s: 0 };
                    const styleAttr = obj.s !== undefined ? ` s="${obj.s}"` : "";
                    if (typeof obj.v === "number" && !Number.isNaN(obj.v)) {
                        return `<c r="${ref}"${styleAttr}><v>${obj.v}</v></c>`;
                    }
                    return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(
                        obj.v
                    )}</t></is></c>`;
                })
                .join("");
            return `<row r="${rowNum}">${cells}</row>`;
        })
        .join("");

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
${colsXml ? `<cols>${colsXml}</cols>` : ""}
<sheetData>${rowsXml}</sheetData>
</worksheet>`;
};

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0"/>
  </numFmts>
  <fonts count="5">
    <font><sz val="10"/><color rgb="FF111827"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFC8102E"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF4B5563"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF111827"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFC8102E"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF3F4F6"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD1D5DB"/></left>
      <right style="thin"><color rgb="FFD1D5DB"/></right>
      <top style="thin"><color rgb="FFD1D5DB"/></top>
      <bottom style="thin"><color rgb="FFD1D5DB"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="164" fontId="4" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
  </cellXfs>
</styleSheet>`;

export const downloadXlsxWorkbook = (filename, sheets) => {
    if (Platform.OS !== "web" || typeof document === "undefined") {
        Alert.alert(
            "Informasi Ekspor",
            "Fitur unduh file Excel (.xlsx) tersedia pada versi Panel Admin Web."
        );
        return false;
    }

    const sanitizedSheets = sheets.map((s, idx) => ({
        ...s,
        safeName: String(s.name || `Sheet${idx + 1}`)
            .replace(/[\\/?*[\]:]/g, "")
            .slice(0, 31),
    }));

    const contentTypeOverrides = sanitizedSheets
        .map(
            (_, idx) =>
                `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
        )
        .join("");

    const workbookSheetsXml = sanitizedSheets
        .map(
            (s, idx) =>
                `<sheet name="${escapeXml(s.safeName)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
        )
        .join("");

    const workbookRelsXml = sanitizedSheets
        .map(
            (_, idx) =>
                `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
        )
        .join("");

    const files = [
        {
            name: "[Content_Types].xml",
            content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${contentTypeOverrides}
</Types>`,
        },
        {
            name: "_rels/.rels",
            content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
        },
        {
            name: "xl/workbook.xml",
            content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${workbookSheetsXml}</sheets>
</workbook>`,
        },
        {
            name: "xl/_rels/workbook.xml.rels",
            content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${workbookRelsXml}
  <Relationship Id="rId${sanitizedSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
        },
        {
            name: "xl/styles.xml",
            content: STYLES_XML,
        },
    ];

    sanitizedSheets.forEach((sheet, idx) => {
        files.push({
            name: `xl/worksheets/sheet${idx + 1}.xml`,
            content: buildWorksheetXml(sheet),
        });
    });

    const zipBytes = buildZipBytes(files);
    const blob = new Blob([zipBytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
};

// ============================================================
// PRINT / SAVE-AS-PDF ENGINE (HIDDEN IFRAME, POPUP-BLOCKER SAFE)
// ============================================================
export const printHtmlDocument = (html, documentTitle = "Dokumen-AutoCare") => {
    if (Platform.OS !== "web" || typeof document === "undefined") {
        Alert.alert(
            "Informasi Cetak / PDF",
            "Fitur cetak faktur dan ekspor PDF tersedia pada versi Panel Admin Web."
        );
        return false;
    }

    const prevTitle = document.title;
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!iframeDoc) {
        document.body.removeChild(iframe);
        return false;
    }

    iframeDoc.open();
    iframeDoc.write(html);
    iframeDoc.close();

    setTimeout(() => {
        try {
            document.title = documentTitle;
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        } finally {
            setTimeout(() => {
                document.title = prevTitle;
                if (iframe.parentNode) {
                    iframe.parentNode.removeChild(iframe);
                }
            }, 1000);
        }
    }, 250);

    return true;
};

// ============================================================
// 1. PRINT SERVICE INVOICE / FAKTUR SERVIS
// ============================================================
export const printServiceInvoice = (invoiceData) => {
    const workshop = invoiceData?.workshop || {};
    const booking = invoiceData?.booking || {};
    const items = Array.isArray(invoiceData?.items) ? invoiceData.items : [];
    const payment = invoiceData?.payment || null;

    const workshopName = workshop.nama_autocare || booking.nama_bengkel || "AutoCare Service Center";
    const workshopAddress = workshop.alamat_autocare || booking.alamat_bengkel || "Alamat Bengkel AutoCare";
    const workshopPhone = workshop.kontak_admin || booking.telepon_bengkel || "-";
    const picName = workshop.nama_admin || booking.processed_by_name || "Administrator AutoCare";
    const kodeBooking = booking.kode_booking || `BOOK-${booking.id || ""}`;
    const invoiceNumber = `INV-${kodeBooking}`;

    const paymentStatusRaw = String(
        payment?.status_verifikasi || payment?.transaction_status || ""
    ).toLowerCase();
    const isPaid =
        paymentStatusRaw === "terverifikasi" ||
        paymentStatusRaw === "diterima" ||
        paymentStatusRaw === "settlement" ||
        String(booking.status || "").toLowerCase() === "selesai";

    const paymentMethodLabel = (() => {
        const m = String(payment?.metode_pembayaran || payment?.payment_type || "").toLowerCase();
        if (m === "qris") return "QRIS";
        if (m === "cod" || m === "tunai") return "COD / Tunai di Bengkel";
        if (m === "midtrans") return "Midtrans Online";
        if (m) return m.toUpperCase();
        return "Tunai / Konfirmasi Bengkel";
    })();

    const finalTotal = Number(booking.total_harga || payment?.gross_amount || 0);

    const renderedItems =
        items.length > 0
            ? items
            : [
                  {
                      nama_layanan: booking.keluhan || "Paket Servis Kendaraan AutoCare",
                      deskripsi: "Pengerjaan servis sesuai pemesanan",
                      harga: finalTotal,
                      qty: 1,
                      subtotal: finalTotal,
                  },
              ];

    const rowsHtml = renderedItems
        .map(
            (item, idx) => `
            <tr>
                <td style="text-align:center;color:#6B7280;">${idx + 1}</td>
                <td>
                    <div style="font-weight:600;color:#111827;">${escapeHtml(item.nama_layanan)}</div>
                    ${
                        item.deskripsi
                            ? `<div style="font-size:11px;color:#6B7280;margin-top:2px;">${escapeHtml(item.deskripsi)}</div>`
                            : ""
                    }
                </td>
                <td style="text-align:right;">${formatRupiah(item.harga)}</td>
                <td style="text-align:center;">${Number(item.qty || 1)}</td>
                <td style="text-align:right;font-weight:600;color:#111827;">${formatRupiah(
                    item.subtotal !== undefined ? item.subtotal : Number(item.harga || 0) * Number(item.qty || 1)
                )}</td>
            </tr>`
        )
        .join("");

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<title>Faktur-${escapeHtml(kodeBooking)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', Roboto, Arial, sans-serif;
    color: #111827;
    margin: 0;
    padding: 0;
    background: #FFFFFF;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .invoice-wrapper {
    max-width: 800px;
    margin: 0 auto;
    padding: 8px 4px;
  }
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 3px solid #C8102E;
    padding-bottom: 16px;
    margin-bottom: 20px;
  }
  .brand-name {
    font-size: 22px;
    font-weight: 800;
    color: #C8102E;
    margin: 0 0 4px 0;
    letter-spacing: 0.3px;
  }
  .brand-sub {
    font-size: 12px;
    color: #4B5563;
    line-height: 1.5;
    max-width: 380px;
  }
  .invoice-meta {
    text-align: right;
  }
  .invoice-title {
    font-size: 20px;
    font-weight: 800;
    color: #111827;
    letter-spacing: 1px;
    margin: 0 0 6px 0;
  }
  .meta-line {
    font-size: 12px;
    color: #4B5563;
    margin: 2px 0;
  }
  .meta-line strong { color: #111827; }
  .paid-badge {
    display: inline-block;
    margin-top: 8px;
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.8px;
    border: 1.5px solid ${isPaid ? "#059669" : "#D97706"};
    color: ${isPaid ? "#059669" : "#B45309"};
    background: ${isPaid ? "#ECFDF5" : "#FEF3C7"};
  }
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 20px;
  }
  .info-box {
    border: 1px solid #E5E7EB;
    border-radius: 8px;
    padding: 12px 14px;
    background: #F9FAFB;
  }
  .info-box-title {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #C8102E;
    margin: 0 0 8px 0;
    border-bottom: 1px solid #E5E7EB;
    padding-bottom: 5px;
  }
  .info-row {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    margin: 4px 0;
    gap: 8px;
  }
  .info-label { color: #6B7280; }
  .info-value { font-weight: 600; color: #111827; text-align: right; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 18px;
  }
  th {
    background: #C8102E;
    color: #FFFFFF;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 10px 12px;
    text-align: left;
  }
  td {
    font-size: 12.5px;
    padding: 10px 12px;
    border-bottom: 1px solid #E5E7EB;
    vertical-align: top;
  }
  .summary-section {
    display: flex;
    justify-content: space-between;
    gap: 20px;
    align-items: flex-start;
    margin-bottom: 28px;
  }
  .notes-box {
    flex: 1;
    border: 1px solid #E5E7EB;
    border-radius: 8px;
    padding: 12px 14px;
    font-size: 12px;
    color: #374151;
    background: #FFFFFF;
  }
  .notes-title {
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
    color: #6B7280;
    margin-bottom: 6px;
  }
  .totals-box {
    width: 290px;
    border: 1px solid #E5E7EB;
    border-radius: 8px;
    overflow: hidden;
  }
  .total-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 14px;
    font-size: 12.5px;
    border-bottom: 1px solid #F3F4F6;
  }
  .grand-total-row {
    display: flex;
    justify-content: space-between;
    padding: 12px 14px;
    background: #FEF2F2;
    font-size: 15px;
    font-weight: 800;
    color: #C8102E;
  }
  .signature-row {
    display: flex;
    justify-content: space-between;
    margin-top: 32px;
    padding-top: 12px;
  }
  .sig-box {
    width: 220px;
    text-align: center;
    font-size: 12px;
    color: #4B5563;
  }
  .sig-line {
    margin-top: 56px;
    border-top: 1px solid #9CA3AF;
    padding-top: 6px;
    font-weight: 700;
    color: #111827;
  }
  .footer-note {
    margin-top: 28px;
    padding-top: 10px;
    border-top: 1px dashed #D1D5DB;
    font-size: 10.5px;
    color: #6B7280;
    text-align: center;
  }
</style>
</head>
<body>
<div class="invoice-wrapper">
  <div class="top-bar">
    <div>
      <div class="brand-name">${escapeHtml(workshopName)}</div>
      <div class="brand-sub">
        ${escapeHtml(workshopAddress)}<br/>
        Kontak Layanan: <strong>${escapeHtml(workshopPhone)}</strong>
        ${booking.nama_bengkel ? `<br/>Cabang Pelaksana: <strong>${escapeHtml(booking.nama_bengkel)}</strong>` : ""}
      </div>
    </div>
    <div class="invoice-meta">
      <div class="invoice-title">FAKTUR SERVIS</div>
      <div class="meta-line">No. Faktur: <strong>${escapeHtml(invoiceNumber)}</strong></div>
      <div class="meta-line">Kode Booking: <strong>#${escapeHtml(kodeBooking)}</strong></div>
      <div class="meta-line">Tanggal Servis: <strong>${escapeHtml(formatTanggalIndo(booking.tanggal_booking))}</strong></div>
      <div class="paid-badge">${isPaid ? "LUNAS / TERVERIFIKASI" : "MENUNGGU PEMBAYARAN"}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <div class="info-box-title">Data Pelanggan</div>
      <div class="info-row"><span class="info-label">Nama Pelanggan</span><span class="info-value">${escapeHtml(booking.nama_pelanggan || "-")}</span></div>
      <div class="info-row"><span class="info-label">No. HP / WhatsApp</span><span class="info-value">${escapeHtml(booking.no_hp_pelanggan || "-")}</span></div>
      <div class="info-row"><span class="info-label">Email</span><span class="info-value">${escapeHtml(booking.email_pelanggan || "-")}</span></div>
    </div>
    <div class="info-box">
      <div class="info-box-title">Data Kendaraan & Jadwal</div>
      <div class="info-row"><span class="info-label">Kendaraan</span><span class="info-value">${escapeHtml(`${booking.merek || ""} ${booking.model || ""}`.trim() || "-")}${booking.tahun ? ` (${escapeHtml(booking.tahun)})` : ""}</span></div>
      <div class="info-row"><span class="info-label">Nomor Polisi</span><span class="info-value">${escapeHtml(booking.nomor_polisi || "-")}</span></div>
      <div class="info-row"><span class="info-label">Jadwal Servis</span><span class="info-value">${escapeHtml(formatTanggalIndo(booking.tanggal_booking))}${booking.jam_booking ? `, ${escapeHtml(String(booking.jam_booking).slice(0, 5))} WIB` : ""}</span></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:42px;text-align:center;">No</th>
        <th>Rincian Layanan / Pekerjaan</th>
        <th style="width:130px;text-align:right;">Harga Satuan</th>
        <th style="width:60px;text-align:center;">Qty</th>
        <th style="width:140px;text-align:right;">Subtotal</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="summary-section">
    <div class="notes-box">
      <div class="notes-title">Informasi Tambahan & Catatan</div>
      <div><strong>Keluhan Awal:</strong> ${escapeHtml(booking.keluhan || "Servis berkala / rutin")}</div>
      ${booking.catatan_admin ? `<div style="margin-top:6px;"><strong>Catatan Teknisi/Admin:</strong> ${escapeHtml(booking.catatan_admin)}</div>` : ""}
      <div style="margin-top:6px;"><strong>Metode Pembayaran:</strong> ${escapeHtml(paymentMethodLabel)}</div>
      ${booking.processed_by_name ? `<div style="margin-top:6px;"><strong>Diproses Oleh:</strong> ${escapeHtml(booking.processed_by_name)}</div>` : ""}
    </div>

    <div class="totals-box">
      <div class="total-row">
        <span>Subtotal Layanan</span>
        <strong>${formatRupiah(finalTotal)}</strong>
      </div>
      <div class="total-row">
        <span>Biaya Tambahan / Pajak</span>
        <span>Rp 0</span>
      </div>
      <div class="grand-total-row">
        <span>TOTAL AKHIR</span>
        <span>${formatRupiah(finalTotal)}</span>
      </div>
    </div>
  </div>

  <div class="signature-row">
    <div class="sig-box">
      <div>Pelanggan / Pemilik Kendaraan</div>
      <div class="sig-line">${escapeHtml(booking.nama_pelanggan || "Pelanggan")}</div>
    </div>
    <div class="sig-box">
      <div>Hormat Kami, ${escapeHtml(workshopName)}</div>
      <div class="sig-line">${escapeHtml(picName)}</div>
    </div>
  </div>

  <div class="footer-note">
    Faktur ini diterbitkan secara resmi oleh sistem ${escapeHtml(workshopName)} pada ${escapeHtml(formatNowTimestamp())}. Simpan faktur ini sebagai bukti transaksi dan garansi servis.
  </div>
</div>
</body>
</html>`;

    return printHtmlDocument(html, `Faktur-${kodeBooking}`);
};

// ============================================================
// 2. EXPORT LAPORAN & ANALITIK (EXCEL & PDF)
// ============================================================
const MONTH_NAMES = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export const exportAnalyticsReportExcel = (reportData, workshop = {}) => {
    const year = reportData?.year || new Date().getFullYear();
    const overall = reportData?.overall || {};
    const monthly = reportData?.monthly || [];
    const servicesSummary = reportData?.servicesSummary || [];
    const workshopName = workshop.nama_autocare || "AutoCare Service Center";

    const totalMonthlyBookings = monthly.reduce((s, m) => s + Number(m.total_booking || 0), 0);
    const totalMonthlyDone = monthly.reduce((s, m) => s + Number(m.booking_selesai || 0), 0);
    const totalMonthlyCancel = monthly.reduce((s, m) => s + Number(m.booking_batal || 0), 0);
    const totalMonthlyRev = monthly.reduce((s, m) => s + Number(m.total_pendapatan || 0), 0);

    const sheet1Rows = [
        [{ v: `LAPORAN & ANALITIK SERVIS - ${workshopName.toUpperCase()}`, s: 1 }],
        [{ v: `Filter Aktif: Periode Tahun ${year} | Dicetak: ${formatNowTimestamp()}`, s: 2 }],
        [],
        [{ v: "RINGKASAN KINERJA KESELURUHAN", s: 3 }, { v: "NILAI", s: 3 }],
        [{ v: "Grand Total Pendapatan (Servis Selesai)", s: 4 }, { v: Number(overall.grand_total_pendapatan || 0), s: 6 }],
        [{ v: "Rata-rata Nilai Transaksi per Servis", s: 4 }, { v: Number(overall.rata_rata_booking || 0), s: 6 }],
        [{ v: "Total Servis Selesai (Unit)", s: 4 }, { v: Number(overall.grand_total_selesai || 0), s: 5 }],
        [{ v: "Total Booking Dibatalkan (Unit)", s: 4 }, { v: Number(overall.grand_total_batal || 0), s: 5 }],
        [],
        [
            { v: "BULAN", s: 3 },
            { v: "TOTAL BOOKING", s: 3 },
            { v: "SELESAI", s: 3 },
            { v: "BATAL", s: 3 },
            { v: "TOTAL PENDAPATAN", s: 3 },
        ],
        ...monthly.map((m) => [
            { v: MONTH_NAMES[(m.bulan || 1) - 1] || `Bulan ${m.bulan}`, s: 4 },
            { v: Number(m.total_booking || 0), s: 5 },
            { v: Number(m.booking_selesai || 0), s: 5 },
            { v: Number(m.booking_batal || 0), s: 5 },
            { v: Number(m.total_pendapatan || 0), s: 6 },
        ]),
        [
            { v: `TOTAL TAHUN ${year}`, s: 7 },
            { v: totalMonthlyBookings, s: 7 },
            { v: totalMonthlyDone, s: 7 },
            { v: totalMonthlyCancel, s: 7 },
            { v: totalMonthlyRev, s: 8 },
        ],
    ];

    const totalSvcOrder = servicesSummary.reduce((s, x) => s + Number(x.total_order || 0), 0);
    const totalSvcOmset = servicesSummary.reduce((s, x) => s + Number(x.total_omset || 0), 0);

    const sheet2Rows = [
        [{ v: `PERFORMA FINANSIAL TIAP LAYANAN - ${workshopName.toUpperCase()}`, s: 1 }],
        [{ v: `Periode Laporan: Tahun ${year} | Dicetak: ${formatNowTimestamp()}`, s: 2 }],
        [],
        [
            { v: "NO", s: 3 },
            { v: "NAMA LAYANAN", s: 3 },
            { v: "FREKUENSI ORDER", s: 3 },
            { v: "TOTAL KONTRIBUSI OMSET", s: 3 },
        ],
        ...servicesSummary.map((s, idx) => [
            { v: idx + 1, s: 5 },
            { v: s.nama_layanan || "-", s: 4 },
            { v: Number(s.total_order || 0), s: 5 },
            { v: Number(s.total_omset || 0), s: 6 },
        ]),
        [
            { v: "", s: 7 },
            { v: "TOTAL KESELURUHAN LAYANAN", s: 7 },
            { v: totalSvcOrder, s: 7 },
            { v: totalSvcOmset, s: 8 },
        ],
    ];

    return downloadXlsxWorkbook(`Laporan-Analitik-AutoCare-${year}.xlsx`, [
        { name: `Ringkasan & Bulanan ${year}`, columns: [36, 22, 14, 14, 24], rows: sheet1Rows },
        { name: "Performa Layanan", columns: [8, 36, 20, 26], rows: sheet2Rows },
    ]);
};

export const exportAnalyticsReportPdf = (reportData, workshop = {}) => {
    const year = reportData?.year || new Date().getFullYear();
    const overall = reportData?.overall || {};
    const monthly = reportData?.monthly || [];
    const servicesSummary = reportData?.servicesSummary || [];
    const workshopName = workshop.nama_autocare || "AutoCare Service Center";
    const workshopAddress = workshop.alamat_autocare || "";
    const workshopPhone = workshop.kontak_admin || "";

    const totalMonthlyBookings = monthly.reduce((s, m) => s + Number(m.total_booking || 0), 0);
    const totalMonthlyDone = monthly.reduce((s, m) => s + Number(m.booking_selesai || 0), 0);
    const totalMonthlyCancel = monthly.reduce((s, m) => s + Number(m.booking_batal || 0), 0);
    const totalMonthlyRev = monthly.reduce((s, m) => s + Number(m.total_pendapatan || 0), 0);

    const monthlyRowsHtml =
        monthly.length === 0
            ? `<tr><td colspan="5" style="text-align:center;color:#9CA3AF;padding:18px;">Belum ada catatan transaksi pada tahun ${year}.</td></tr>`
            : monthly
                  .map(
                      (m) => `
                  <tr>
                    <td><strong>${escapeHtml(MONTH_NAMES[(m.bulan || 1) - 1] || `Bulan ${m.bulan}`)}</strong></td>
                    <td style="text-align:center;">${Number(m.total_booking || 0)} order</td>
                    <td style="text-align:center;color:#059669;font-weight:700;">${Number(m.booking_selesai || 0)}</td>
                    <td style="text-align:center;color:#DC2626;font-weight:700;">${Number(m.booking_batal || 0)}</td>
                    <td style="text-align:right;font-weight:700;color:#C8102E;">${formatRupiah(m.total_pendapatan)}</td>
                  </tr>`
                  )
                  .join("") +
              `<tr style="background:#F3F4F6;font-weight:800;">
                <td>TOTAL TAHUN ${year}</td>
                <td style="text-align:center;">${totalMonthlyBookings} order</td>
                <td style="text-align:center;color:#059669;">${totalMonthlyDone}</td>
                <td style="text-align:center;color:#DC2626;">${totalMonthlyCancel}</td>
                <td style="text-align:right;color:#C8102E;">${formatRupiah(totalMonthlyRev)}</td>
              </tr>`;

    const servicesRowsHtml =
        servicesSummary.length === 0
            ? `<tr><td colspan="3" style="text-align:center;color:#9CA3AF;padding:18px;">Belum ada data layanan.</td></tr>`
            : servicesSummary
                  .map(
                      (s) => `
                  <tr>
                    <td><strong>${escapeHtml(s.nama_layanan)}</strong></td>
                    <td style="text-align:center;">${Number(s.total_order || 0)} kali dipesan</td>
                    <td style="text-align:right;font-weight:700;color:#059669;">${formatRupiah(s.total_omset)}</td>
                  </tr>`
                  )
                  .join("");

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<title>Laporan-Analitik-AutoCare-${year}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Roboto, Arial, sans-serif; color: #111827; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .header { display: flex; justify-content: space-between; border-bottom: 3px solid #C8102E; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { font-size: 20px; font-weight: 800; color: #C8102E; }
  .brand-meta { font-size: 11.5px; color: #4B5563; margin-top: 3px; }
  .report-title { font-size: 16px; font-weight: 800; text-align: right; }
  .filter-pill { display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 99px; background: #FEF2F2; color: #C8102E; font-size: 11px; font-weight: 700; border: 1px solid #FECACA; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
  .kpi-card { border: 1px solid #E5E7EB; border-radius: 8px; padding: 10px 12px; background: #F9FAFB; }
  .kpi-label { font-size: 10px; color: #6B7280; text-transform: uppercase; font-weight: 700; }
  .kpi-val { font-size: 15px; font-weight: 800; color: #111827; margin-top: 4px; }
  h3 { font-size: 13.5px; font-weight: 700; color: #111827; margin: 18px 0 8px 0; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  th { background: #C8102E; color: #FFFFFF; font-size: 10.5px; text-transform: uppercase; padding: 9px 10px; text-align: left; }
  td { font-size: 12px; padding: 8px 10px; border-bottom: 1px solid #E5E7EB; }
  .footer { margin-top: 24px; padding-top: 10px; border-top: 1px dashed #D1D5DB; font-size: 10.5px; color: #6B7280; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(workshopName)}</div>
      <div class="brand-meta">${escapeHtml(workshopAddress)}${workshopPhone ? ` • Telp: ${escapeHtml(workshopPhone)}` : ""}</div>
    </div>
    <div style="text-align:right;">
      <div class="report-title">LAPORAN & ANALITIK SERVIS</div>
      <div class="filter-pill">Filter Aktif: Tahun ${year}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Grand Total Pendapatan</div>
      <div class="kpi-val" style="color:#059669;">${formatRupiah(overall.grand_total_pendapatan)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Rata-rata Servis</div>
      <div class="kpi-val" style="color:#2563EB;">${formatRupiah(overall.rata_rata_booking)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Servis Selesai</div>
      <div class="kpi-val">${Number(overall.grand_total_selesai || 0)} Unit</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Dibatalkan</div>
      <div class="kpi-val" style="color:#DC2626;">${Number(overall.grand_total_batal || 0)} Unit</div>
    </div>
  </div>

  <h3>Rincian Pendapatan Bulanan Tahun ${year}</h3>
  <table>
    <thead>
      <tr>
        <th>Bulan</th>
        <th style="text-align:center;">Total Booking</th>
        <th style="text-align:center;">Selesai</th>
        <th style="text-align:center;">Batal</th>
        <th style="text-align:right;">Total Pendapatan</th>
      </tr>
    </thead>
    <tbody>${monthlyRowsHtml}</tbody>
  </table>

  <h3>Performa Finansial Tiap Layanan</h3>
  <table>
    <thead>
      <tr>
        <th>Nama Layanan</th>
        <th style="text-align:center;">Frekuensi Order</th>
        <th style="text-align:right;">Total Kontribusi Omset</th>
      </tr>
    </thead>
    <tbody>${servicesRowsHtml}</tbody>
  </table>

  <div class="footer">
    <span>${escapeHtml(workshopName)} — Panel Admin AutoCare</span>
    <span>Dicetak pada: ${escapeHtml(formatNowTimestamp())}</span>
  </div>
</body>
</html>`;

    return printHtmlDocument(html, `Laporan-Analitik-AutoCare-${year}`);
};

// ============================================================
// 3. EXPORT RIWAYAT SERVIS SELESAI (EXCEL & PDF)
// ============================================================
export const exportServiceHistoryExcel = (historyList, filters = {}, workshop = {}) => {
    const workshopName = workshop.nama_autocare || "AutoCare Service Center";
    const totalRevenue = (historyList || []).reduce((sum, h) => sum + Number(h.total_harga || 0), 0);

    const activeFiltersDesc = [
        filters.date ? `Tanggal Servis: ${formatTanggalIndo(filters.date)}` : "Tanggal Servis: Semua Tanggal",
        filters.q ? `Pencarian: "${filters.q}"` : null,
        "Status: Selesai",
    ]
        .filter(Boolean)
        .join(" | ");

    const fileSuffix = filters.date ? filters.date : new Date().toISOString().slice(0, 10);

    const rows = [
        [{ v: `LAPORAN RIWAYAT SERVIS SELESAI - ${workshopName.toUpperCase()}`, s: 1 }],
        [{ v: `Filter Aktif: ${activeFiltersDesc} | Dicetak: ${formatNowTimestamp()}`, s: 2 }],
        [],
        [
            { v: "TOTAL SERVIS SELESAI", s: 3 },
            { v: "TOTAL PENDAPATAN", s: 3 },
        ],
        [
            { v: (historyList || []).length, s: 5 },
            { v: totalRevenue, s: 6 },
        ],
        [],
        [
            { v: "NO", s: 3 },
            { v: "KODE BOOKING", s: 3 },
            { v: "PELANGGAN", s: 3 },
            { v: "KONTAK", s: 3 },
            { v: "KENDARAAN", s: 3 },
            { v: "PLAT NOMOR", s: 3 },
            { v: "BENGKEL", s: 3 },
            { v: "TANGGAL SERVIS", s: 3 },
            { v: "BIAYA AKHIR", s: 3 },
            { v: "DIPROSES OLEH", s: 3 },
        ],
        ...(historyList || []).map((h, idx) => [
            { v: idx + 1, s: 5 },
            { v: `#${h.kode_booking || "-"}`, s: 4 },
            { v: h.nama_pelanggan || "-", s: 4 },
            { v: h.no_hp_pelanggan || h.email_pelanggan || "-", s: 4 },
            { v: `${h.merek || ""} ${h.model || ""}`.trim() || "-", s: 4 },
            { v: h.nomor_polisi || "-", s: 4 },
            { v: h.nama_bengkel || "AutoCare", s: 4 },
            { v: formatTanggalIndo(h.tanggal_booking), s: 4 },
            { v: Number(h.total_harga || 0), s: 6 },
            { v: h.processed_by_name || "-", s: 4 },
        ]),
        [
            { v: "", s: 7 },
            { v: "TOTAL", s: 7 },
            { v: `${(historyList || []).length} Transaksi Selesai`, s: 7 },
            { v: "", s: 7 },
            { v: "", s: 7 },
            { v: "", s: 7 },
            { v: "", s: 7 },
            { v: "", s: 7 },
            { v: totalRevenue, s: 8 },
            { v: "", s: 7 },
        ],
    ];

    return downloadXlsxWorkbook(`Riwayat-Servis-AutoCare-${fileSuffix}.xlsx`, [
        {
            name: "Riwayat Servis Selesai",
            columns: [6, 20, 22, 18, 22, 14, 20, 18, 18, 20],
            rows,
        },
    ]);
};

export const exportServiceHistoryPdf = (historyList, filters = {}, workshop = {}) => {
    const workshopName = workshop.nama_autocare || "AutoCare Service Center";
    const workshopAddress = workshop.alamat_autocare || "";
    const workshopPhone = workshop.kontak_admin || "";
    const totalRevenue = (historyList || []).reduce((sum, h) => sum + Number(h.total_harga || 0), 0);

    const activeFiltersDesc = [
        filters.date ? `Tanggal: ${formatTanggalIndo(filters.date)}` : "Tanggal: Semua",
        filters.q ? `Kata Kunci: "${filters.q}"` : null,
        "Status: Selesai",
    ]
        .filter(Boolean)
        .join(" • ");

    const fileSuffix = filters.date ? filters.date : new Date().toISOString().slice(0, 10);

    const rowsHtml =
        (historyList || []).length === 0
            ? `<tr><td colspan="7" style="text-align:center;color:#9CA3AF;padding:20px;">Tidak ada data riwayat servis selesai sesuai filter aktif.</td></tr>`
            : (historyList || [])
                  .map(
                      (h, idx) => `
                  <tr>
                    <td style="text-align:center;">${idx + 1}</td>
                    <td><strong>#${escapeHtml(h.kode_booking)}</strong></td>
                    <td>
                      <div><strong>${escapeHtml(h.nama_pelanggan || "-")}</strong></div>
                      <div style="font-size:10.5px;color:#6B7280;">${escapeHtml(h.no_hp_pelanggan || h.email_pelanggan || "-")}</div>
                    </td>
                    <td>
                      <div>${escapeHtml(`${h.merek || ""} ${h.model || ""}`.trim() || "-")}</div>
                      <div style="font-size:10.5px;color:#6B7280;">${escapeHtml(h.nomor_polisi || "-")}</div>
                    </td>
                    <td>${escapeHtml(h.nama_bengkel || "AutoCare")}</td>
                    <td>${escapeHtml(formatTanggalIndo(h.tanggal_booking))}</td>
                    <td style="text-align:right;font-weight:700;color:#059669;">${formatRupiah(h.total_harga)}</td>
                  </tr>`
                  )
                  .join("");

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<title>Riwayat-Servis-AutoCare-${fileSuffix}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Roboto, Arial, sans-serif; color: #111827; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .header { display: flex; justify-content: space-between; border-bottom: 3px solid #C8102E; padding-bottom: 12px; margin-bottom: 16px; }
  .brand { font-size: 19px; font-weight: 800; color: #C8102E; }
  .brand-meta { font-size: 11px; color: #4B5563; margin-top: 3px; }
  .report-title { font-size: 16px; font-weight: 800; text-align: right; }
  .filter-pill { display: inline-block; margin-top: 5px; padding: 3px 10px; border-radius: 99px; background: #FEF2F2; color: #C8102E; font-size: 10.5px; font-weight: 700; border: 1px solid #FECACA; }
  .summary-bar { display: flex; gap: 14px; margin-bottom: 16px; }
  .summary-item { border: 1px solid #E5E7EB; border-radius: 8px; padding: 10px 14px; background: #F9FAFB; min-width: 210px; }
  .summary-label { font-size: 10px; color: #6B7280; font-weight: 700; text-transform: uppercase; }
  .summary-val { font-size: 15px; font-weight: 800; color: #111827; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #C8102E; color: #FFFFFF; font-size: 10.5px; text-transform: uppercase; padding: 9px 10px; text-align: left; }
  td { font-size: 11.5px; padding: 8px 10px; border-bottom: 1px solid #E5E7EB; vertical-align: top; }
  .footer { margin-top: 20px; padding-top: 8px; border-top: 1px dashed #D1D5DB; font-size: 10.5px; color: #6B7280; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(workshopName)}</div>
      <div class="brand-meta">${escapeHtml(workshopAddress)}${workshopPhone ? ` • Telp: ${escapeHtml(workshopPhone)}` : ""}</div>
    </div>
    <div style="text-align:right;">
      <div class="report-title">LAPORAN RIWAYAT SERVIS SELESAI</div>
      <div class="filter-pill">${escapeHtml(activeFiltersDesc)}</div>
    </div>
  </div>

  <div class="summary-bar">
    <div class="summary-item">
      <div class="summary-label">Total Servis Selesai</div>
      <div class="summary-val">${(historyList || []).length} Transaksi</div>
    </div>
    <div class="summary-item">
      <div class="summary-label">Total Pendapatan (Sesuai Filter)</div>
      <div class="summary-val" style="color:#059669;">${formatRupiah(totalRevenue)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:40px;text-align:center;">No</th>
        <th>Kode Booking</th>
        <th>Pelanggan</th>
        <th>Kendaraan</th>
        <th>Bengkel</th>
        <th>Tanggal Servis</th>
        <th style="text-align:right;">Biaya Akhir</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr style="background:#F3F4F6;font-weight:800;">
        <td colspan="6" style="text-align:right;">TOTAL BIAYA AKHIR</td>
        <td style="text-align:right;color:#059669;">${formatRupiah(totalRevenue)}</td>
      </tr>
    </tbody>
  </table>

  <div class="footer">
    <span>${escapeHtml(workshopName)} — Panel Admin AutoCare</span>
    <span>Dicetak pada: ${escapeHtml(formatNowTimestamp())}</span>
  </div>
</body>
</html>`;

    return printHtmlDocument(html, `Riwayat-Servis-AutoCare-${fileSuffix}`);
};
