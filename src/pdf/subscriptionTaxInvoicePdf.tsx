import React from "react"

/* eslint-disable @typescript-eslint/no-explicit-any */

let fontsRegistered = false

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
]
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]

function convertChunk(num: number): string {
  let n = num
  let str = ""
  if (n >= 100) {
    str += `${ONES[Math.floor(n / 100)]} Hundred `
    n %= 100
  }
  if (n >= 20) {
    str += `${TENS[Math.floor(n / 10)]} `
    n %= 10
  }
  if (n > 0) str += `${ONES[n]} `
  return str.trim()
}

function numberToIndianWords(amount: number): string {
  const raw = Math.abs(Number(amount) || 0)
  const intPart = Math.floor(raw)
  if (intPart === 0 && raw === 0) return "Zero Rupees Only"
  const crore = Math.floor(intPart / 10000000)
  const lakh = Math.floor((intPart % 10000000) / 100000)
  const thousand = Math.floor((intPart % 100000) / 1000)
  const hundred = intPart % 1000
  let res = ""
  if (crore > 0) res += `${convertChunk(crore)} Crore `
  if (lakh > 0) res += `${convertChunk(lakh)} Lakh `
  if (thousand > 0) res += `${convertChunk(thousand)} Thousand `
  if (hundred > 0) res += `${convertChunk(hundred)} `
  const paise = Math.round((raw - intPart) * 100)
  let words = res.trim() ? `${res.trim()} Rupees` : "Zero Rupees"
  if (paise > 0) words += ` and ${convertChunk(paise)} Paise`
  return `${words} Only`
}

const formatInr = (val: any) =>
  `₹${(parseFloat(val) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const formatNum = (val: any) =>
  (parseFloat(val) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatDate = (val: any) => {
  if (!val) return "-"
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return String(val)
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
}

export function openPdfLoadingTab(title = "Tax Invoice PDF"): Window | null {
  const tab = window.open("about:blank", "_blank")
  if (tab) {
    try {
      tab.document.title = title
      tab.document.body.style.margin = "0"
      tab.document.body.innerHTML = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #f8fafc;">
          <div style="text-align: center; padding: 28px 36px; border-radius: 10px; background: #ffffff; box-shadow: 0 6px 24px rgba(15,23,42,0.08);">
            <div style="border: 3.5px solid #e2e8f0; border-top: 3.5px solid #0c2340; border-radius: 50%; width: 38px; height: 38px; animation: spin 0.9s linear infinite; margin: 0 auto 14px;"></div>
            <div style="font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">${title}</div>
            <div style="font-size: 13px; color: #64748b;">Generating official GST Tax Invoice PDF...</div>
          </div>
          <style>@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
        </div>
      `
    } catch {
      // Ignore document write errors
    }
  }
  return tab
}

export async function openSubscriptionTaxInvoiceInTab(
  payload: Record<string, any>,
  viewerTab: Window | null = null
): Promise<void> {
  const targetTab = viewerTab || openPdfLoadingTab("Official Tax Invoice PDF")
  try {
    const { Document, Page, View, Text, Image, StyleSheet, Font, pdf } = await import(
      "@react-pdf/renderer"
    )

    if (!fontsRegistered) {
      const base = (import.meta.env?.BASE_URL || "/").replace(/\/+$/, "")
      Font.register({
        family: "NotoSans",
        fonts: [
          { src: `${base}/fonts/NotoSans-Regular.ttf`, fontWeight: 400 },
          { src: `${base}/fonts/NotoSans-SemiBold.ttf`, fontWeight: 600 },
          { src: `${base}/fonts/NotoSans-Bold.ttf`, fontWeight: 700 },
          { src: `${base}/fonts/NotoSans-Italic.ttf`, fontWeight: 400, fontStyle: "italic" },
        ],
      })
      Font.registerHyphenationCallback((word: string) => [word])
      fontsRegistered = true
    }

    const styles = StyleSheet.create({
      page: {
        fontFamily: "NotoSans",
        fontSize: 8.5,
        color: "#0f172a",
        backgroundColor: "#ffffff",
        paddingVertical: 26,
        paddingHorizontal: 30,
        flexDirection: "column",
        justifyContent: "space-between",
      },
      headerRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        borderBottomWidth: 1.5,
        borderBottomColor: "#0c2340",
        paddingBottom: 10,
        marginBottom: 12,
      },
      logo: { height: 28, width: 110, objectFit: "contain", marginBottom: 5 },
      companyName: { fontSize: 13, fontWeight: 700, color: "#0c2340", marginBottom: 2 },
      muted: { fontSize: 8, color: "#475569", lineHeight: 1.4 },
      bold: { fontWeight: 700, color: "#0f172a" },
      docTitle: { fontSize: 16, fontWeight: 700, color: "#0c2340", marginBottom: 4 },
      twoCol: { flexDirection: "row", gap: 12, marginBottom: 12 },
      card: {
        flex: 1,
        backgroundColor: "#f8fafc",
        borderWidth: 0.75,
        borderColor: "#cbd5e1",
        borderRadius: 4,
        padding: 9,
      },
      cardLabel: { fontSize: 7.5, fontWeight: 700, color: "#0c2340", textTransform: "uppercase", marginBottom: 4 },
      table: { width: "100%", borderWidth: 0.75, borderColor: "#cbd5e1", marginBottom: 10 },
      trHead: { flexDirection: "row", backgroundColor: "#0c2340" },
      th: { color: "#ffffff", fontSize: 7.2, fontWeight: 700, paddingVertical: 5.5, paddingHorizontal: 5 },
      tr: { flexDirection: "row", borderTopWidth: 0.6, borderTopColor: "#cbd5e1" },
      td: { fontSize: 8, color: "#1e293b", paddingVertical: 5.5, paddingHorizontal: 5 },
      bottomGrid: { flexDirection: "row", gap: 14, marginBottom: 10 },
      totalsBox: {
        width: 225,
        borderWidth: 0.75,
        borderColor: "#cbd5e1",
        borderRadius: 4,
        backgroundColor: "#f8fafc",
        padding: 8,
      },
      totRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3.5 },
      grandRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        borderTopWidth: 1,
        borderTopColor: "#0c2340",
        paddingTop: 5,
        marginTop: 3,
      },
      wordsBox: {
        backgroundColor: "#f8fafc",
        borderWidth: 0.75,
        borderColor: "#cbd5e1",
        borderLeftWidth: 3,
        borderLeftColor: "#0c2340",
        padding: 7,
        marginBottom: 8,
      },
      footer: {
        borderTopWidth: 0.75,
        borderTopColor: "#e2e8f0",
        paddingTop: 7,
        flexDirection: "row",
        justifyContent: "space-between",
      },
    })

    const order = payload.order || payload || {}
    const gstSettings = payload.gstSettings || {}
    const footerSetting = payload.footerSetting || {}
    const logoUri = payload.companyLogoDataUri || ""
    const hsnSac = gstSettings.hsn_sac_code || "998314"

    const school = order.school || {}
    const schoolName = school.name || order.school_name || "Registered Institution"
    const schoolState = order.billing_state_name || school.state || order.school_state || ""
    const taxType = order.tax_type || "none"
    const isIntra = taxType === "intra_state"
    const isInter = taxType === "inter_state"

    const cgstRate = parseFloat(order.cgst_percentage) || 0
    const sgstRate = parseFloat(order.sgst_percentage) || 0
    const igstRate = parseFloat(order.igst_percentage) || 0
    const subtotalAmount = parseFloat(order.subtotal_amount ?? order.grand_total) || 0
    const discountAmount = parseFloat(order.discount_amount) || 0
    const taxableAmount =
      order.taxable_amount !== undefined && order.taxable_amount !== null
        ? parseFloat(order.taxable_amount) || 0
        : Math.max(0, Math.round((subtotalAmount - discountAmount) * 100) / 100)
    const cgstAmount = parseFloat(order.cgst_amount) || 0
    const sgstAmount = parseFloat(order.sgst_amount) || 0
    const igstAmount = parseFloat(order.igst_amount) || 0
    const grandTotal =
      parseFloat(order.grand_total) ||
      Math.round((taxableAmount + cgstAmount + sgstAmount + igstAmount) * 100) / 100

    const rawItems: any[] =
      Array.isArray(order.line_items) && order.line_items.length > 0
        ? order.line_items
        : [
            {
              title: order.plan_name || "Institutional Subscription License",
              quantity: 1,
              unit_price: subtotalAmount,
              total_price: subtotalAmount,
            },
          ]

    const totalGross = rawItems.reduce((s, it) => s + (parseFloat(it.total_price ?? it.total) || 0), 0)
    const invNo = order.invoice_no || order.order_no || "TAX-INVOICE"

    const docElement = React.createElement(
      Document,
      { title: `Tax Invoice - ${invNo}`, creator: "Growvidya SaaS Billing" },
      React.createElement(
        Page,
        { size: "A4", style: styles.page },
        React.createElement(
          View,
          null,
          React.createElement(
            View,
            { style: styles.headerRow },
            React.createElement(
              View,
              { style: { flex: 1, paddingRight: 16 } },
              logoUri ? React.createElement(Image, { src: logoUri, style: styles.logo }) : null,
              React.createElement(Text, { style: styles.companyName }, gstSettings.company_legal_name || "Growvidya Technologies"),
              gstSettings.company_address ? React.createElement(Text, { style: styles.muted }, gstSettings.company_address) : null,
              gstSettings.company_gstin ? React.createElement(Text, { style: styles.muted }, `GSTIN: ${gstSettings.company_gstin}`) : null
            ),
            React.createElement(
              View,
              { style: { width: 190, alignItems: "flex-end" } },
              React.createElement(Text, { style: styles.docTitle }, "TAX INVOICE"),
              React.createElement(Text, { style: styles.muted }, `Invoice No: ${invNo}`),
              React.createElement(Text, { style: styles.muted }, `Order Ref: ${order.order_no || "—"}`),
              React.createElement(Text, { style: styles.muted }, `Date: ${formatDate(order.paid_at || order.created_at)}`),
              React.createElement(Text, { style: styles.muted }, `Place of Supply: ${(schoolState || gstSettings.home_state_name || "—").toUpperCase()}`)
            )
          ),
          React.createElement(
            View,
            { style: styles.twoCol },
            React.createElement(
              View,
              { style: styles.card },
              React.createElement(Text, { style: styles.cardLabel }, "Billed To Institution"),
              React.createElement(Text, { style: [styles.bold, { fontSize: 10 }] }, schoolName),
              school.address || order.school_address
                ? React.createElement(Text, { style: styles.muted }, school.address || order.school_address)
                : null,
              school.email || order.school_email
                ? React.createElement(Text, { style: styles.muted }, `Email: ${school.email || order.school_email}`)
                : null
            ),
            React.createElement(
              View,
              { style: styles.card },
              React.createElement(Text, { style: styles.cardLabel }, "Payment Details"),
              React.createElement(Text, { style: styles.muted }, `Status: PAID & VERIFIED`),
              React.createElement(Text, { style: styles.muted }, `Ref: ${order.razorpay_payment_id || order.utr_number || order.order_no || "—"}`),
              order.start_date && order.end_date
                ? React.createElement(Text, { style: styles.muted }, `Validity: ${formatDate(order.start_date)} to ${formatDate(order.end_date)}`)
                : null
            )
          ),
          React.createElement(
            View,
            { style: styles.table },
            React.createElement(
              View,
              { style: styles.trHead },
              React.createElement(Text, { style: [styles.th, { width: "6%", textAlign: "center" }] }, "#"),
              React.createElement(Text, { style: [styles.th, { width: "36%" }] }, "Description"),
              React.createElement(Text, { style: [styles.th, { width: "12%", textAlign: "center" }] }, "HSN/SAC"),
              React.createElement(Text, { style: [styles.th, { width: "12%", textAlign: "right" }] }, "Rate"),
              React.createElement(Text, { style: [styles.th, { width: "8%", textAlign: "center" }] }, "Qty"),
              React.createElement(Text, { style: [styles.th, { width: "13%", textAlign: "right" }] }, "Taxable"),
              React.createElement(Text, { style: [styles.th, { width: "13%", textAlign: "right" }] }, "Total (₹)")
            ),
            ...rawItems.map((it, idx) => {
              const qty = Number(it.quantity || 1)
              const unit = parseFloat(it.unit_price) || 0
              const gross = parseFloat(it.total_price ?? it.total) || 0
              const share = totalGross > 0 ? gross / totalGross : 0
              const lineTaxable = discountAmount > 0 ? Math.round(taxableAmount * share * 100) / 100 : gross
              const lineTax = isIntra
                ? Math.round(lineTaxable * ((cgstRate + sgstRate) / 100) * 100) / 100
                : isInter
                ? Math.round(lineTaxable * (igstRate / 100) * 100) / 100
                : 0
              const lineFinal = Math.round((lineTaxable + lineTax) * 100) / 100
              return React.createElement(
                View,
                { key: `it-${idx}`, style: styles.tr },
                React.createElement(Text, { style: [styles.td, { width: "6%", textAlign: "center" }] }, String(idx + 1)),
                React.createElement(Text, { style: [styles.td, { width: "36%", fontWeight: 600 }] }, it.title || "Subscription"),
                React.createElement(Text, { style: [styles.td, { width: "12%", textAlign: "center" }] }, hsnSac),
                React.createElement(Text, { style: [styles.td, { width: "12%", textAlign: "right" }] }, formatNum(unit)),
                React.createElement(Text, { style: [styles.td, { width: "8%", textAlign: "center" }] }, String(qty)),
                React.createElement(Text, { style: [styles.td, { width: "13%", textAlign: "right" }] }, formatNum(lineTaxable)),
                React.createElement(Text, { style: [styles.td, { width: "13%", textAlign: "right", fontWeight: 700 }] }, formatNum(lineFinal))
              )
            })
          ),
          React.createElement(
            View,
            { style: styles.bottomGrid },
            React.createElement(
              View,
              { style: { flex: 1 } },
              React.createElement(
                View,
                { style: styles.wordsBox },
                React.createElement(Text, { style: [styles.bold, { fontSize: 7.5 }] }, "AMOUNT IN WORDS"),
                React.createElement(Text, { style: { fontSize: 8.5, fontStyle: "italic" } }, numberToIndianWords(grandTotal))
              )
            ),
            React.createElement(
              View,
              { style: styles.totalsBox },
              discountAmount > 0
                ? React.createElement(
                    View,
                    { style: styles.totRow },
                    React.createElement(Text, { style: styles.muted }, "Coupon Discount"),
                    React.createElement(Text, { style: styles.bold }, `- ${formatInr(discountAmount)}`)
                  )
                : null,
              React.createElement(
                View,
                { style: styles.totRow },
                React.createElement(Text, { style: styles.muted }, "Taxable Amount"),
                React.createElement(Text, { style: styles.bold }, formatInr(taxableAmount))
              ),
              isIntra
                ? React.createElement(
                    View,
                    { style: styles.totRow },
                    React.createElement(Text, { style: styles.muted }, `CGST (${cgstRate}%) + SGST (${sgstRate}%)`),
                    React.createElement(Text, { style: styles.bold }, formatInr(cgstAmount + sgstAmount))
                  )
                : null,
              isInter
                ? React.createElement(
                    View,
                    { style: styles.totRow },
                    React.createElement(Text, { style: styles.muted }, `IGST (${igstRate}%)`),
                    React.createElement(Text, { style: styles.bold }, formatInr(igstAmount))
                  )
                : null,
              React.createElement(
                View,
                { style: styles.grandRow },
                React.createElement(Text, { style: [styles.bold, { fontSize: 10 }] }, "Grand Total"),
                React.createElement(Text, { style: [styles.bold, { fontSize: 10.5, color: "#166534" }] }, formatInr(grandTotal))
              )
            )
          )
        ),
        React.createElement(
          View,
          { style: styles.footer },
          React.createElement(
            Text,
            { style: styles.muted },
            footerSetting.footer_text || "Computer-generated Tax Invoice from Growvidya SaaS Billing Engine."
          ),
          React.createElement(Text, { style: styles.muted }, `Currency: ${order.currency || "INR"}`)
        )
      )
    )

    const blob = await pdf(docElement).toBlob()
    const blobUrl = URL.createObjectURL(blob)
    if (targetTab && !targetTab.closed) {
      targetTab.location.href = blobUrl
    } else {
      window.open(blobUrl, "_blank", "noopener,noreferrer")
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10 * 60 * 1000)
  } catch (err) {
    if (targetTab && !targetTab.closed) targetTab.close()
    throw err
  }
}
