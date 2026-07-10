const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// =======================
// Default input data
// =======================
const defaultOfferData = {
  offerFor: "-",
  taxId: "-",
  leasingSubject: "-",
  netPrice: 200000,
  leasingPeriodMonths: 59,

  showTotalPercentSummary: false,
  showGrossAmountColumn: true,

  calculation: [
    {
      name: "Opłata wstępna",
      numberOfPayments: 1,
      netAmount: 20000,
    },
    {
      name: "Pozostałe raty",
      numberOfPayments: 48,
      netAmount: 3712.24,
    },
    {
      name: "Wartość wykupu",
      numberOfPayments: 1,
      netAmount: 2000,
    },
  ],

  preparedBy: {
    name: "Multilease",
    phone: "785 501 468",
    email: "biuro@emultilease.pl",
  },

  outputFile: "oferta-leasingowa.pdf",
};

// =======================
// Paths configuration
// =======================
const fontsPath = path.join(__dirname, "fonts", "Roboto", "static");

const fontRegular = path.join(fontsPath, "Roboto-Regular.ttf");
const fontMedium = path.join(fontsPath, "Roboto-Medium.ttf");
const fontBold = path.join(fontsPath, "Roboto-Bold.ttf");

const logoPath = path.join(__dirname, "assets", "images", "logo.png");

// =======================
// Helper functions
// =======================
function mergeOfferData(input = {}) {
  return {
    ...defaultOfferData,
    ...input,
    preparedBy: {
      ...defaultOfferData.preparedBy,
      ...(input.preparedBy || {}),
    },
    calculation: input.calculation || defaultOfferData.calculation,
  };
}

function checkFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${label}: ${filePath}`);
  }
}

function formatPLN(value) {
  return new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency: "PLN",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value) {
  return (
    new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    }).format(value) + "%"
  );
}

function calculatePercentOfPrice(amount, fullPrice) {
  if (!fullPrice || fullPrice === 0) return 0;
  return (amount / fullPrice) * 100;
}

function calculateTotalPercent(calculation, netPrice) {
  return calculation.reduce((sum, row) => {
    const percent = calculatePercentOfPrice(row.netAmount, netPrice);
    return sum + percent * row.numberOfPayments;
  }, 0);
}

function calculateGrossAmount(netAmount, vatRate = 0.23) {
  const gross = netAmount * (1 + vatRate);

  // Truncate to 3 decimal places without rounding up.
  return Math.floor(gross * 1000) / 1000;
}

function drawRect(doc, x, y, width, height, fillColor) {
  doc.rect(x, y, width, height).fill(fillColor);
}

function strokeRect(doc, x, y, width, height, strokeColor, lineWidth = 0.8) {
  doc
    .rect(x, y, width, height)
    .strokeColor(strokeColor)
    .lineWidth(lineWidth)
    .stroke();
}

function drawLabelValueWrapped(doc, label, value, x, y, width, valueHeight = 24) {
  doc
    .fontSize(7.5)
    .fillColor("#64748B")
    .font("RobotoRegular")
    .text(label, x, y, { width });

  doc
    .fontSize(9.5)
    .fillColor("#0F172A")
    .font("RobotoBold")
    .text(value || "-", x, y + 11, {
      width,
      height: valueHeight,
      ellipsis: false,
      lineGap: 1,
    });
}

function drawLabelValueCompact(doc, label, value, x, y, width) {
  doc
    .fontSize(7.5)
    .fillColor("#64748B")
    .font("RobotoRegular")
    .text(label, x, y, { width });

  doc
    .fontSize(9.5)
    .fillColor("#0F172A")
    .font("RobotoBold")
    .text(value || "-", x, y + 11, {
      width,
      align: "left",
    });
}

function validateAssets() {
  checkFileExists(fontRegular, "Roboto-Regular.ttf");
  checkFileExists(fontMedium, "Roboto-Medium.ttf");
  checkFileExists(fontBold, "Roboto-Bold.ttf");
  checkFileExists(logoPath, "logo.png");
}

// =======================
// Main PDF generation method
// Accepts one full JSON-compatible input object.
// =======================
function main(input = {}) {
  const offer = mergeOfferData(input);

  validateAssets();

  const doc = new PDFDocument({
    size: "A4",
    margin: 34,
    autoFirstPage: true,
    info: {
      Title: "Oferta leasingowa",
      Author: "Generator ofert leasingowych",
      Subject: "Kalkulacja leasingu",
    },
  });

  const outputFile = offer.outputFile || "oferta-leasingowa.pdf";
  doc.pipe(fs.createWriteStream(outputFile));

  doc.registerFont("RobotoRegular", fontRegular);
  doc.registerFont("RobotoMedium", fontMedium);
  doc.registerFont("RobotoBold", fontBold);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  const blue = "#1E88E5";
  const darkBlue = "#1565C0";
  const lightBlue = "#EAF5FF";
  const veryLightBlue = "#F7FBFF";
  const borderBlue = "#CFE8FF";

  const darkText = "#0F172A";
  const mutedText = "#64748B";
  const softText = "#94A3B8";

  // =======================
  // Page background
  // =======================
  doc.rect(0, 0, pageWidth, pageHeight).fill("#FFFFFF");

  // =======================
  // Header
  // =======================
  doc.rect(0, 0, pageWidth, 76).fill("#FFFFFF");

  doc
    .moveTo(34, 76)
    .lineTo(pageWidth - 34, 76)
    .strokeColor("#E2E8F0")
    .lineWidth(0.8)
    .stroke();

  doc.image(logoPath, 34, 22, {
    width: 72,
  });

  doc
    .fillColor(darkBlue)
    .font("RobotoBold")
    .fontSize(21)
    .text("Oferta leasingowa", 125, 20);

  doc
    .fillColor(mutedText)
    .font("RobotoRegular")
    .fontSize(8.5)
    .text("Indywidualna kalkulacja finansowania", 125, 48);

  doc
    .fillColor(mutedText)
    .font("RobotoMedium")
    .fontSize(7.5)
    .text("Data przygotowania", pageWidth - 165, 23, {
      width: 130,
      align: "right",
    });

  doc
    .fillColor(darkBlue)
    .font("RobotoBold")
    .fontSize(9.5)
    .text(new Date().toLocaleDateString("pl-PL"), pageWidth - 165, 38, {
      width: 130,
      align: "right",
    });

  // =======================
  // Offer details card
  // =======================
  let y = 92;

  drawRect(doc, 34, y, pageWidth - 68, 105, veryLightBlue);
  strokeRect(doc, 34, y, pageWidth - 68, 105, borderBlue, 0.8);

  doc
    .fillColor(blue)
    .font("RobotoBold")
    .fontSize(11.5)
    .text("Dane oferty", 50, y + 13);

  const leftX = 50;
  const rightX = 385;
  const leftWidth = 305;
  const rightWidth = pageWidth - rightX - 50;

  drawLabelValueWrapped(
    doc,
    "Oferta dla",
    offer.offerFor,
    leftX,
    y + 37,
    leftWidth,
    24
  );

  drawLabelValueWrapped(
    doc,
    "Przedmiot leasingu",
    offer.leasingSubject,
    leftX,
    y + 71,
    leftWidth,
    24
  );

  drawLabelValueCompact(doc, "NIP", offer.taxId, rightX, y + 37, rightWidth);

  drawLabelValueCompact(
    doc,
    "Okres leasingu",
    `${offer.leasingPeriodMonths} miesięcy`,
    rightX,
    y + 71,
    rightWidth
  );

  // =======================
  // Net price card
  // =======================
  y = 211;

  drawRect(doc, 34, y, pageWidth - 68, 54, lightBlue);
  strokeRect(doc, 34, y, pageWidth - 68, 54, borderBlue, 0.8);

  doc
    .fillColor(mutedText)
    .font("RobotoRegular")
    .fontSize(8)
    .text("Cena przedmiotu leasingu netto", 50, y + 11);

  doc
    .fillColor(darkBlue)
    .font("RobotoBold")
    .fontSize(18)
    .text(formatPLN(offer.netPrice), 50, y + 26);

  doc
    .fillColor(softText)
    .font("RobotoRegular")
    .fontSize(7.5)
    .text("Wartość bazowa do kalkulacji leasingu", pageWidth - 245, y + 29, {
      width: 195,
      align: "right",
    });

  // =======================
  // Leasing calculation table
  // =======================
  y = 284;

  doc
    .fillColor(darkText)
    .font("RobotoBold")
    .fontSize(12)
    .text("Kalkulacja leasingu", 34, y);

  y += 22;

  const tableX = 34;
  const tableWidth = pageWidth - 68;
  const rowHeight = 28;

  const tableColumns = [
    {
      key: "name",
      label: "Rodzaj opłaty",
      align: "left",
      font: "RobotoMedium",
      color: darkText,
      getValue: (row) => row.name,
    },
    {
      key: "numberOfPayments",
      label: "Liczba opłat",
      align: "center",
      font: "RobotoRegular",
      color: darkText,
      getValue: (row) => String(row.numberOfPayments),
    },
    {
      key: "percent",
      label: "% ceny netto",
      align: "center",
      font: "RobotoMedium",
      color: darkText,
      getValue: (row) =>
        formatPercent(calculatePercentOfPrice(row.netAmount, offer.netPrice)),
    },
    {
      key: "netAmount",
      label: "Kwota netto",
      align: "right",
      font: "RobotoBold",
      color: darkBlue,
      getValue: (row) => formatPLN(row.netAmount),
    },
  ];

  if (offer.showGrossAmountColumn) {
    tableColumns.push({
      key: "grossAmount",
      label: "Kwota brutto",
      align: "right",
      font: "RobotoBold",
      color: darkBlue,
      getValue: (row) => formatPLN(calculateGrossAmount(row.netAmount)),
    });
  }

  const columnCount = tableColumns.length;
  const columnWidth = tableWidth / columnCount;

  doc.rect(tableX, y, tableWidth, rowHeight).fill(blue);

  tableColumns.forEach((column, index) => {
    const x = tableX + index * columnWidth;

    doc
      .fillColor("#FFFFFF")
      .font("RobotoBold")
      .fontSize(7.6)
      .text(column.label, x + 8, y + 10, {
        width: columnWidth - 16,
        align: column.align,
      });

    if (index > 0) {
      doc
        .moveTo(x, y)
        .lineTo(x, y + rowHeight)
        .strokeColor("#FFFFFF")
        .lineWidth(0.35)
        .stroke();
    }
  });

  y += rowHeight;

  offer.calculation.forEach((row, rowIndex) => {
    const fill = rowIndex % 2 === 0 ? "#FFFFFF" : "#F4FAFF";

    doc.rect(tableX, y, tableWidth, rowHeight).fill(fill);

    doc
      .rect(tableX, y, tableWidth, rowHeight)
      .strokeColor("#E2E8F0")
      .lineWidth(0.4)
      .stroke();

    tableColumns.forEach((column, colIndex) => {
      const x = tableX + colIndex * columnWidth;

      if (colIndex > 0) {
        doc
          .moveTo(x, y)
          .lineTo(x, y + rowHeight)
          .strokeColor("#E2E8F0")
          .lineWidth(0.35)
          .stroke();
      }

      doc
        .fillColor(column.color)
        .font(column.font)
        .fontSize(7.8)
        .text(column.getValue(row), x + 8, y + 9, {
          width: columnWidth - 16,
          align: column.align,
        });
    });

    y += rowHeight;
  });

  doc
    .moveTo(tableX, y)
    .lineTo(tableX + tableWidth, y)
    .strokeColor(borderBlue)
    .lineWidth(0.8)
    .stroke();

  // =======================
  // Optional percentage summary
  // =======================
  const totalPercent = calculateTotalPercent(offer.calculation, offer.netPrice);

  if (offer.showTotalPercentSummary) {
    y += 12;

    drawRect(doc, 34, y, pageWidth - 68, 42, "#F0F8FF");
    strokeRect(doc, 34, y, pageWidth - 68, 42, borderBlue, 0.8);

    doc
      .fillColor(mutedText)
      .font("RobotoRegular")
      .fontSize(7.8)
      .text("Suma procentowa opłat względem ceny netto", 50, y + 9);

    doc
      .fillColor(darkBlue)
      .font("RobotoBold")
      .fontSize(14)
      .text(formatPercent(totalPercent), 50, y + 23);

    doc
      .fillColor(softText)
      .font("RobotoRegular")
      .fontSize(7)
      .text("% pozycji × liczba opłat", pageWidth - 235, y + 22, {
        width: 185,
        align: "right",
      });

    y += 54;
  } else {
    y += 16;
  }

  // =======================
  // Optional additional products
  // =======================
  doc
    .fillColor(darkText)
    .font("RobotoBold")
    .fontSize(10.5)
    .text("OPCJONALNE PRODUKTY DODATKOWE:", 34, y);

  y += 17;

  const gapBoxHeight = 100;

  drawRect(doc, 34, y, pageWidth - 68, gapBoxHeight, "#FFFFFF");
  strokeRect(doc, 34, y, pageWidth - 68, gapBoxHeight, "#E2E8F0", 0.7);

  const productTitleWidth = 112;
  const productTextX = 34 + productTitleWidth + 18;
  const productTextWidth = pageWidth - productTextX - 44;

  doc
    .fillColor(darkBlue)
    .font("RobotoBold")
    .fontSize(11)
    .text("UBEZPIECZENIE\nGAP", 44, y + 25, {
      width: productTitleWidth,
      align: "center",
      lineGap: 2,
    });

  const gapText =
    "Ubezpieczenie GAP to zabezpieczenie straty finansowej, która powstaje na skutek utraty wartości pojazdu w czasie. W przypadku szkody całkowitej lub kradzieży, ubezpieczenie GAP:\n" +
    "• dla samochodów nowych – osobowych (do 3,5 tony DMC oraz do max 7 miejsc) oraz motocykli pokrywa różnicę pomiędzy wartością fakturową pojazdu, a jego wartością w dniu zdarzenia (GAP RTI), zgodnie z postanowieniami warunków ubezpieczenia,\n" +
    "• dla samochodów używanych osobowych oraz samochodów użytkowych nowych i używanych (do 3,5 tony DMC w tym powyżej 7 miejsc) – przez pierwsze 3 lata okresu ochrony pokrywa różnicę pomiędzy wartością fakturową pojazdu a jego wartością w dniu zdarzenia (GAP RTI), a po upływie 3 lat wypłacane jest 30% wartości pojazdu z dnia zdarzenia (GAP MTE), zgodnie z postanowieniami warunków ubezpieczenia.\n" +
    "Dodatkowo Klient może otrzymać premię i bonus lojalnościowy, czyli kwotę stanowiącą zwrot poniesionych kosztów: składki za Ubezpieczenie OC/AC pojazdu, opłaty rejestracyjnej pojazdu, pierwszego tankowania, opłaty manipulacyjnej za zawarcie Umowy leasingu na zasadach określonych w warunkach ubezpieczenia.";

  doc
    .fillColor("#334155")
    .font("RobotoRegular")
    .fontSize(6.9)
    .text(gapText, productTextX, y + 11, {
      width: productTextWidth,
      lineGap: 0.35,
      height: gapBoxHeight - 20,
      ellipsis: false,
      align: "justify",
    });

  y += gapBoxHeight + 12;

  // =======================
  // Legal note
  // =======================
  doc
    .fillColor("#7B8794")
    .font("RobotoRegular")
    .fontSize(6.2)
    .text(
      "Kalkulacja ma charakter informacyjny i nie stanowi oferty w rozumieniu Kodeksu cywilnego. Warunki finansowania zależą od decyzji finansującego.",
      34,
      y,
      {
        width: pageWidth - 68,
        align: "left",
        lineGap: 0,
      }
    );

  y += 14;

  // =======================
  // Prepared by section
  // =======================
  doc
    .fillColor(darkText)
    .font("RobotoBold")
    .fontSize(10.5)
    .text("PROPOZYCJA PRZYGOTOWANA PRZEZ:", 34, y);

  y += 18;

  drawRect(doc, 34, y, pageWidth - 68, 43, veryLightBlue);
  strokeRect(doc, 34, y, pageWidth - 68, 43, borderBlue, 0.7);

  const prepColWidth = (pageWidth - 104) / 3;

  drawLabelValueCompact(
    doc,
    "Nazwa",
    offer.preparedBy.name,
    50,
    y + 10,
    prepColWidth
  );

  drawLabelValueCompact(
    doc,
    "Telefon",
    offer.preparedBy.phone,
    50 + prepColWidth + 10,
    y + 10,
    prepColWidth
  );

  drawLabelValueCompact(
    doc,
    "Email",
    offer.preparedBy.email,
    50 + prepColWidth * 2 + 20,
    y + 10,
    prepColWidth
  );

  doc.end();

  console.log(`PDF generated: ${outputFile}`);
  console.log(`Total payment percentage: ${formatPercent(totalPercent)}`);

  return {
    outputFile,
    totalPercent,
  };
}

// =======================
// Alternative call method
// Accepts separate parameters and internally builds the JSON for main().
// =======================
function mainFromParams(
  offerFor,
  taxId,
  leasingSubject,
  netPrice,
  leasingPeriodMonths,
  initialPaymentNetAmount,
  installmentCount,
  installmentNetAmount,
  buyoutNetAmount,
  preparedBy = defaultOfferData.preparedBy,
  outputFile = "oferta-leasingowa.pdf",
  options = {}
) {
  return main({
    offerFor,
    taxId,
    leasingSubject,
    netPrice,
    leasingPeriodMonths,

    showTotalPercentSummary: options.showTotalPercentSummary ?? false,
    showGrossAmountColumn: options.showGrossAmountColumn ?? true,

    calculation: [
      {
        name: "Opłata wstępna",
        numberOfPayments: 1,
        netAmount: initialPaymentNetAmount,
      },
      {
        name: "Pozostałe raty",
        numberOfPayments: installmentCount,
        netAmount: installmentNetAmount,
      },
      {
        name: "Wartość wykupu",
        numberOfPayments: 1,
        netAmount: buyoutNetAmount,
      },
    ],

    preparedBy,
    outputFile,
  });
}

// =======================
// CLI usage
// node oferta.js input.json
// =======================
if (require.main === module) {
  const inputJsonPath = process.argv[2] || "input.json";
  const resolvedInputPath = path.resolve(process.cwd(), inputJsonPath);

  if (!fs.existsSync(resolvedInputPath)) {
    console.error(`Input JSON file not found: ${resolvedInputPath}`);
    console.error("");
    console.error("Usage:");
    console.error("  node oferta.js input.json");
    process.exit(1);
  }

  try {
    const rawInput = fs.readFileSync(resolvedInputPath, "utf-8");
    const input = JSON.parse(rawInput);

    main(input);
  } catch (error) {
    console.error("Failed to read or parse input JSON.");
    console.error(error.message);
    process.exit(1);
  }
}

// =======================
// Exports
// =======================
module.exports = {
  main,
  mainFromParams,
};