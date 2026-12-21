(function () {
  "use strict";

  var BENCHMARKS = {
    usComboTruckVmtBillions: 192.52,
    usHouseholdsMillions: 132.7,
    atri2016InsCents: 7.5,
    atri2025InsCents: 10.6,
    atri2025TotalCostPerMi: 2.336,
    atri2025DriverWagePerMi: 0.818,
    atri2025FixedEquipPerMi: 0.404,
    ilr2025TortPerHousehold: 4939,
    cei2026FedRegPerHousehold: 15859,
    epaDec2026MaxSavings: 6000,
    ilrTortBillions: 655.6,
    ceiFedRegTrillions: 2.1
  };

  var PRESETS = {
    atri_mid: {
      trucks: "25",
      annualMiles: "85991",
      netMarginPct: "4.0",
      mpg: "7.43",
      truckLifeMiles: "633772",
      equipPriceHike: "10000",
      applyEpaDec2026Relief: false,
      defDosingPct: "3.0",
      defPricePerGal: "2.80",
      repairCost: "5000",
      repairEventsPerYr: "0.25",
      downtimeDaysPerEvent: "2.0",
      dailyLostContribution: "750",
      complianceAdminPerYr: "450",
      insuranceCentsPerMi: "10.6",
      retainedLossCentsPerMi: "1.5",
      customVerdictDollars: "1000000",
      markupMultiplier: "1.0"
    },
    mid_fleet: {
      trucks: "50",
      annualMiles: "95000",
      netMarginPct: "5.0",
      mpg: "7.2",
      truckLifeMiles: "650000",
      equipPriceHike: "12000",
      applyEpaDec2026Relief: false,
      defDosingPct: "4.0",
      defPricePerGal: "3.20",
      repairCost: "6500",
      repairEventsPerYr: "0.35",
      downtimeDaysPerEvent: "2.5",
      dailyLostContribution: "850",
      complianceAdminPerYr: "550",
      insuranceCentsPerMi: "11.5",
      retainedLossCentsPerMi: "2.5",
      customVerdictDollars: "2500000",
      markupMultiplier: "1.5"
    },
    owner_op: {
      trucks: "1",
      annualMiles: "100000",
      netMarginPct: "6.0",
      mpg: "6.8",
      truckLifeMiles: "650000",
      equipPriceHike: "10000",
      applyEpaDec2026Relief: false,
      defDosingPct: "4.0",
      defPricePerGal: "4.00",
      repairCost: "6000",
      repairEventsPerYr: "0.35",
      downtimeDaysPerEvent: "3.0",
      dailyLostContribution: "900",
      complianceAdminPerYr: "400",
      insuranceCentsPerMi: "12.5",
      retainedLossCentsPerMi: "1.0",
      customVerdictDollars: "250000",
      markupMultiplier: "1.0"
    },
    stress: {
      trucks: "50",
      annualMiles: "100000",
      netMarginPct: "2.0",
      mpg: "6.5",
      truckLifeMiles: "600000",
      equipPriceHike: "22000",
      applyEpaDec2026Relief: false,
      defDosingPct: "6.0",
      defPricePerGal: "4.75",
      repairCost: "9000",
      repairEventsPerYr: "0.50",
      downtimeDaysPerEvent: "3.5",
      dailyLostContribution: "1000",
      complianceAdminPerYr: "650",
      insuranceCentsPerMi: "14.0",
      retainedLossCentsPerMi: "5.4",
      customVerdictDollars: "5000000",
      markupMultiplier: "1.5"
    }
  };

  var PRESET_LABELS = {
    atri_mid: "ATRI 2026 Mid (25 trucks)",
    mid_fleet: "Mid-Size Fleet (50 trucks)",
    owner_op: "Owner-Operator (1 truck)",
    stress: "High-Stress / Heavy Reg",
    custom: "Custom scenario"
  };

  var PARAM_MAP = {
    trucks: "trucks",
    miles: "annualMiles",
    margin: "netMarginPct",
    mpg: "mpg",
    life: "truckLifeMiles",
    hike: "equipPriceHike",
    def: "defDosingPct",
    defp: "defPricePerGal",
    repair: "repairCost",
    events: "repairEventsPerYr",
    days: "downtimeDaysPerEvent",
    lost: "dailyLostContribution",
    admin: "complianceAdminPerYr",
    ins: "insuranceCentsPerMi",
    sir: "retainedLossCentsPerMi",
    verdict: "customVerdictDollars",
    markup: "markupMultiplier"
  };

  var FIELD_IDS = {
    trucks: "in-trucks",
    annualMiles: "in-miles",
    netMarginPct: "in-margin",
    mpg: "in-mpg",
    truckLifeMiles: "in-life",
    equipPriceHike: "in-hike",
    defDosingPct: "in-def",
    defPricePerGal: "in-defp",
    repairCost: "in-repair",
    repairEventsPerYr: "in-events",
    downtimeDaysPerEvent: "in-days",
    dailyLostContribution: "in-lost",
    complianceAdminPerYr: "in-admin",
    insuranceCentsPerMi: "in-ins",
    retainedLossCentsPerMi: "in-sir",
    customVerdictDollars: "in-verdict",
    markupMultiplier: "in-markup"
  };

  var currentPreset = "atri_mid";
  var lastPreset = "atri_mid";
  var syncingUrl = false;
  var STORAGE_KEY = "havemeyer-regulation-verdict-scenario-v1";
  var PUBLIC_CALC_URL =
    "https://mhavemeyer.github.io/havemeyer-insurance/tools/regulation-verdict-calculator.html";

  function isDesktopApp() {
    return window.HAVEMEYER_DESKTOP === true || window.location.protocol === "file:";
  }

  function num(raw, fallback, min) {
    if (min === undefined) min = 0;
    var parsed = Number.parseFloat(String(raw == null ? "" : raw).replace(/,/g, ""));
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(min, parsed);
  }

  function fmtUsd(value) {
    if (!Number.isFinite(value)) return "$0";
    var abs = Math.abs(value);
    if (abs >= 1e9) return (value < 0 ? "-" : "") + "$" + (abs / 1e9).toFixed(2) + "B";
    if (abs >= 1e7) return (value < 0 ? "-" : "") + "$" + (abs / 1e6).toFixed(1) + "M";
    if (abs >= 1e6) return (value < 0 ? "-" : "") + "$" + (abs / 1e6).toFixed(2) + "M";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(value);
  }

  function fmtExactUsd(value) {
    if (!Number.isFinite(value)) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(value);
  }

  function fmtCents(value) {
    return value.toFixed(1) + "¢/mi";
  }

  function clonePreset(id) {
    var src = PRESETS[id] || PRESETS.atri_mid;
    var out = {};
    Object.keys(src).forEach(function (k) {
      out[k] = src[k];
    });
    return out;
  }

  function readForm() {
    var state = clonePreset("atri_mid");
    Object.keys(FIELD_IDS).forEach(function (key) {
      var el = document.getElementById(FIELD_IDS[key]);
      if (el) state[key] = el.value;
    });
    var epa = document.getElementById("in-epa");
    state.applyEpaDec2026Relief = !!(epa && epa.checked);
    if (["1.0", "1.5", "2.0"].indexOf(state.markupMultiplier) === -1) {
      state.markupMultiplier = "1.0";
    }
    return state;
  }

  function writeForm(state) {
    Object.keys(FIELD_IDS).forEach(function (key) {
      var el = document.getElementById(FIELD_IDS[key]);
      if (el) el.value = state[key];
    });
    var epa = document.getElementById("in-epa");
    if (epa) epa.checked = !!state.applyEpaDec2026Relief;
  }

  function calculate(state) {
    var trucks = Math.max(1, Math.round(num(state.trucks, 25, 1)));
    var annualMiles = Math.max(1000, num(state.annualMiles, 85991, 1000));
    var netMarginPct = Math.max(0.1, num(state.netMarginPct, 4.0, 0.1));
    var netMargin = netMarginPct / 100;
    var mpg = Math.max(2.0, num(state.mpg, 7.43, 2.0));
    var lifeMiles = Math.max(50000, num(state.truckLifeMiles, 633772, 50000));

    var rawPriceHike = num(state.equipPriceHike, 10000, 0);
    var effectivePriceHike = state.applyEpaDec2026Relief
      ? Math.max(0, rawPriceHike - BENCHMARKS.epaDec2026MaxSavings)
      : rawPriceHike;
    var financedPriceHike = effectivePriceHike * 1.14;
    var equipAnnualPerTruck = (financedPriceHike / lifeMiles) * annualMiles;

    var dieselGalPerYr = annualMiles / mpg;
    var defDosingPct = num(state.defDosingPct, 3.0, 0);
    var defPricePerGal = num(state.defPricePerGal, 2.8, 0);
    var defGalPerYr = dieselGalPerYr * (defDosingPct / 100);
    var defAnnualPerTruck = defGalPerYr * defPricePerGal;

    var repairCost = num(state.repairCost, 5000, 0);
    var repairEvents = num(state.repairEventsPerYr, 0.25, 0);
    var downtimeDays = num(state.downtimeDaysPerEvent, 2.0, 0);
    var dailyLost = num(state.dailyLostContribution, 750, 0);
    var repairAnnualPerTruck = repairEvents * repairCost;
    var downtimeAnnualPerTruck = repairEvents * downtimeDays * dailyLost;
    var complianceAdmin = num(state.complianceAdminPerYr, 450, 0);

    var regTotalPerTruck =
      equipAnnualPerTruck +
      defAnnualPerTruck +
      repairAnnualPerTruck +
      downtimeAnnualPerTruck +
      complianceAdmin;
    var regFleetAnnual = regTotalPerTruck * trucks;
    var regCentsPerMi = (regTotalPerTruck / annualMiles) * 100;
    var regRevToOffset = regFleetAnnual / netMargin;

    var insCents = num(state.insuranceCentsPerMi, 10.6, 0);
    var retainedCents = num(state.retainedLossCentsPerMi, 1.5, 0);
    var insAnnualPerTruck = (insCents / 100) * annualMiles;
    var retainedAnnualPerTruck = (retainedCents / 100) * annualMiles;
    var riskTotalPerTruck = insAnnualPerTruck + retainedAnnualPerTruck;
    var riskFleetAnnual = riskTotalPerTruck * trucks;
    var riskCentsPerMi = insCents + retainedCents;
    var riskRevToOffset = riskFleetAnnual / netMargin;

    var insDeltaVs2016Cents = Math.max(0, insCents - BENCHMARKS.atri2016InsCents);

    var combinedPerTruck = regTotalPerTruck + riskTotalPerTruck;
    var combinedFleetAnnual = regFleetAnnual + riskFleetAnnual;
    var combinedCentsPerMi = regCentsPerMi + riskCentsPerMi;
    var combinedRevToOffset = combinedFleetAnnual / netMargin;

    var customVerdict = num(state.customVerdictDollars, 1000000, 0);
    var customVerdictRevNeeded = customVerdict / netMargin;

    var driverDailyPayAtRisk = BENCHMARKS.atri2025DriverWagePerMi * 500;
    var ooFixedDailyBurn =
      ((BENCHMARKS.atri2025FixedEquipPerMi + insCents / 100) * annualMiles) / 250;

    var markup = Number.parseFloat(state.markupMultiplier);
    if (!Number.isFinite(markup) || markup <= 0) markup = 1;
    var vmt = BENCHMARKS.usComboTruckVmtBillions * 1e9;
    var households = BENCHMARKS.usHouseholdsMillions * 1e6;

    var regIndustryBillions = ((regCentsPerMi / 100) * vmt) / 1e9;
    var regPerHouseholdDirect = ((regCentsPerMi / 100) * vmt) / households;
    var regPerHouseholdMarked = regPerHouseholdDirect * markup;

    var insDeltaIndustryBillions = ((insDeltaVs2016Cents / 100) * vmt) / 1e9;
    var insDeltaPerHousehold = ((insDeltaVs2016Cents / 100) * vmt) / households;

    var insAllIndustryBillions = ((insCents / 100) * vmt) / 1e9;
    var insAllPerHousehold = ((insCents / 100) * vmt) / households;

    return {
      trucks: trucks,
      annualMiles: annualMiles,
      netMarginPct: netMarginPct,
      netMargin: netMargin,
      mpg: mpg,
      lifeMiles: lifeMiles,
      rawPriceHike: rawPriceHike,
      effectivePriceHike: effectivePriceHike,
      financedPriceHike: financedPriceHike,
      defGalPerYr: defGalPerYr,
      equipAnnualPerTruck: equipAnnualPerTruck,
      defAnnualPerTruck: defAnnualPerTruck,
      repairAnnualPerTruck: repairAnnualPerTruck,
      downtimeAnnualPerTruck: downtimeAnnualPerTruck,
      complianceAdmin: complianceAdmin,
      regTotalPerTruck: regTotalPerTruck,
      regFleetAnnual: regFleetAnnual,
      regCentsPerMi: regCentsPerMi,
      regRevToOffset: regRevToOffset,
      insCents: insCents,
      retainedCents: retainedCents,
      insAnnualPerTruck: insAnnualPerTruck,
      retainedAnnualPerTruck: retainedAnnualPerTruck,
      riskTotalPerTruck: riskTotalPerTruck,
      riskFleetAnnual: riskFleetAnnual,
      riskCentsPerMi: riskCentsPerMi,
      riskRevToOffset: riskRevToOffset,
      insDeltaVs2016Cents: insDeltaVs2016Cents,
      combinedPerTruck: combinedPerTruck,
      combinedFleetAnnual: combinedFleetAnnual,
      combinedCentsPerMi: combinedCentsPerMi,
      combinedRevToOffset: combinedRevToOffset,
      customVerdict: customVerdict,
      customVerdictRevNeeded: customVerdictRevNeeded,
      driverDailyPayAtRisk: driverDailyPayAtRisk,
      ooFixedDailyBurn: ooFixedDailyBurn,
      markup: markup,
      applyEpaDec2026Relief: !!state.applyEpaDec2026Relief,
      regIndustryBillions: regIndustryBillions,
      regPerHouseholdDirect: regPerHouseholdDirect,
      regPerHouseholdMarked: regPerHouseholdMarked,
      insDeltaIndustryBillions: insDeltaIndustryBillions,
      insDeltaPerHousehold: insDeltaPerHousehold,
      insAllIndustryBillions: insAllIndustryBillions,
      insAllPerHousehold: insAllPerHousehold
    };
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function setHtml(id, value) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = value;
  }

  function centsOf(amount, miles) {
    return ((amount / miles) * 100).toFixed(2) + "¢";
  }

  function renderBars(containerId, items) {
    var root = document.getElementById(containerId);
    if (!root) return;
    var max = 0;
    items.forEach(function (item) {
      if (item.value > max) max = item.value;
    });
    if (max <= 0) max = 1;
    root.innerHTML = items
      .map(function (item) {
        var pct = Math.max(2, Math.round((item.value / max) * 100));
        return (
          '<div class="calc-bar">' +
          '<div class="calc-bar-top"><span>' +
          item.label +
          "</span><strong>" +
          item.display +
          "</strong></div>" +
          '<div class="calc-bar-track" aria-hidden="true"><span style="width:' +
          pct +
          '%"></span></div>' +
          '<p class="calc-bar-meta">' +
          item.meta +
          "</p></div>"
        );
      })
      .join("");
  }

  function render(calc) {
    setText(
      "summary-caption",
      "Modeled for " +
        calc.trucks.toLocaleString() +
        " truck" +
        (calc.trucks === 1 ? "" : "s") +
        " running " +
        calc.annualMiles.toLocaleString() +
        " mi/yr at a " +
        calc.netMarginPct.toFixed(1) +
        "% net margin."
    );
    setHtml(
      "summary-lead",
      "At " +
        calc.netMarginPct.toFixed(1) +
        "% net margin, every $1 absorbed in emissions compliance, insurance inflation, or retained losses requires <strong>$" +
        (1 / calc.netMargin).toFixed(2) +
        "</strong> in new freight revenue just to break even."
    );

    setText("metric-combined", fmtUsd(calc.combinedFleetAnnual));
    setText(
      "metric-combined-detail",
      fmtUsd(calc.combinedPerTruck) + "/truck · " + fmtCents(calc.combinedCentsPerMi)
    );
    setText("metric-revenue", fmtUsd(calc.combinedRevToOffset));
    setText("metric-revenue-detail", "At " + calc.netMarginPct.toFixed(1) + "% net margin");
    setText("metric-reg", fmtCents(calc.regCentsPerMi));
    setText(
      "metric-reg-detail",
      fmtUsd(calc.regTotalPerTruck) +
        "/truck · ~$" +
        Math.round(calc.regPerHouseholdMarked) +
        "/HH/yr"
    );
    setText("metric-verdict", fmtUsd(calc.customVerdictRevNeeded));
    setText(
      "metric-verdict-label",
      "Revenue to recover " + fmtUsd(calc.customVerdict) + " verdict"
    );
    setText(
      "metric-verdict-detail",
      "Uninsured/retained shock at " + calc.netMarginPct.toFixed(1) + "% margin"
    );

    renderBars("reg-bars", [
      {
        label: "Amortized equipment hike",
        value: calc.equipAnnualPerTruck,
        display: fmtExactUsd(calc.equipAnnualPerTruck) + "/yr",
        meta:
          centsOf(calc.equipAnnualPerTruck, calc.annualMiles) +
          "/mi · effective hike " +
          fmtExactUsd(calc.effectivePriceHike) +
          (calc.applyEpaDec2026Relief ? " after EPA Dec. 18, 2026 relief" : "")
      },
      {
        label: "DEF fluid consumables",
        value: calc.defAnnualPerTruck,
        display: fmtExactUsd(calc.defAnnualPerTruck) + "/yr",
        meta:
          Math.round(calc.defGalPerYr) +
          " gal/yr · " +
          centsOf(calc.defAnnualPerTruck, calc.annualMiles) +
          "/mi"
      },
      {
        label: "Aftertreatment repairs (expected)",
        value: calc.repairAnnualPerTruck,
        display: fmtExactUsd(calc.repairAnnualPerTruck) + "/yr",
        meta: centsOf(calc.repairAnnualPerTruck, calc.annualMiles) + "/mi"
      },
      {
        label: "Shop downtime lost margin",
        value: calc.downtimeAnnualPerTruck,
        display: fmtExactUsd(calc.downtimeAnnualPerTruck) + "/yr",
        meta: centsOf(calc.downtimeAnnualPerTruck, calc.annualMiles) + "/mi"
      },
      {
        label: "Compliance and admin",
        value: calc.complianceAdmin,
        display: fmtExactUsd(calc.complianceAdmin) + "/yr",
        meta: centsOf(calc.complianceAdmin, calc.annualMiles) + "/mi"
      }
    ]);

    var regRows = [
      ["Amortized equipment hike", calc.equipAnnualPerTruck],
      ["DEF fluid", calc.defAnnualPerTruck],
      ["Aftertreatment repairs", calc.repairAnnualPerTruck],
      ["Shop downtime", calc.downtimeAnnualPerTruck],
      ["Compliance admin", calc.complianceAdmin]
    ];
    setHtml(
      "reg-table-body",
      regRows
        .map(function (row) {
          return (
            "<tr><td data-label=\"Regulation cost layer\">" +
            row[0] +
            "</td><td data-label=\"Per truck / yr\">" +
            fmtExactUsd(row[1]) +
            "</td><td data-label=\"Fleet / yr\">" +
            fmtUsd(row[1] * calc.trucks) +
            "</td><td data-label=\"¢ / mile\">" +
            centsOf(row[1], calc.annualMiles) +
            "</td></tr>"
          );
        })
        .join("") +
        '<tr class="total-row"><td data-label="Regulation cost layer">Total regulation burden</td><td data-label="Per truck / yr">' +
        fmtExactUsd(calc.regTotalPerTruck) +
        "</td><td data-label=\"Fleet / yr\">" +
        fmtUsd(calc.regFleetAnnual) +
        "</td><td data-label=\"¢ / mile\">" +
        calc.regCentsPerMi.toFixed(2) +
        "¢</td></tr>"
    );

    setHtml(
      "shop-wait-copy",
      "A company driver sitting in the shop puts roughly <strong>" +
        fmtExactUsd(calc.driverDailyPayAtRisk) +
        "/day</strong> of mileage pay at risk (ATRI $0.818/mi × 500 mi/day, before minimal layover pay). An owner-operator absorbs the repair and tow bill while approximately <strong>" +
        fmtExactUsd(calc.ooFixedDailyBurn) +
        "/day</strong> in fixed truck/trailer payments and insurance keeps running."
    );

    renderBars("risk-bars", [
      {
        label: "Liability and cargo premiums",
        value: calc.insAnnualPerTruck,
        display: fmtExactUsd(calc.insAnnualPerTruck) + "/truck/yr",
        meta:
          calc.insCents.toFixed(1) +
          "¢/mi · Fleet: " +
          fmtUsd(calc.insAnnualPerTruck * calc.trucks) +
          "/yr"
      },
      {
        label: "Retained losses / deductibles (SIR)",
        value: calc.retainedAnnualPerTruck,
        display: fmtExactUsd(calc.retainedAnnualPerTruck) + "/truck/yr",
        meta:
          calc.retainedCents.toFixed(1) +
          "¢/mi · Fleet: " +
          fmtUsd(calc.retainedAnnualPerTruck * calc.trucks) +
          "/yr"
      },
      {
        label: "Emissions and regulation (Model 1)",
        value: calc.regTotalPerTruck,
        display: fmtExactUsd(calc.regTotalPerTruck) + "/truck/yr",
        meta:
          calc.regCentsPerMi.toFixed(1) +
          "¢/mi · Fleet: " +
          fmtUsd(calc.regFleetAnnual) +
          "/yr"
      }
    ]);

    setText("verdict-fleet-col", calc.netMarginPct.toFixed(1) + "% (your fleet)");

    var amounts = [50000, 250000, 1000000, 5000000];
    if (amounts.indexOf(calc.customVerdict) === -1) amounts.push(calc.customVerdict);
    amounts.sort(function (a, b) {
      return a - b;
    });
    setHtml(
      "verdict-table-body",
      amounts
        .map(function (amt) {
          var label =
            amt === calc.customVerdict
              ? fmtExactUsd(amt) + " (custom)"
              : fmtExactUsd(amt);
          return (
            "<tr" +
            (amt === calc.customVerdict ? ' class="highlight-row"' : "") +
            "><td data-label=\"Uninsured loss / verdict\">" +
            label +
            "</td><td data-label=\"0.4% (ATRI 2025 TL)\">" +
            fmtUsd(amt / 0.004) +
            "</td><td data-label=\"3.0% net margin\">" +
            fmtUsd(amt / 0.03) +
            "</td><td data-label=\"5.0% net margin\">" +
            fmtUsd(amt / 0.05) +
            "</td><td data-label=\"" +
            calc.netMarginPct.toFixed(1) +
            "% (your fleet)\">" +
            fmtUsd(amt / calc.netMargin) +
            "</td></tr>"
          );
        })
        .join("")
    );

    setHtml(
      "hh-table-body",
      "<tr><td data-label=\"Cost category\">Modeled truck emissions and regulation (" +
        calc.regCentsPerMi.toFixed(1) +
        "¢/mi)</td><td data-label=\"Annual U.S. total\">$" +
        calc.regIndustryBillions.toFixed(1) +
        "B</td><td data-label=\"Per household / yr\">" +
        fmtExactUsd(calc.regPerHouseholdDirect) +
        " direct (" +
        fmtExactUsd(calc.regPerHouseholdMarked) +
        " at " +
        calc.markup.toFixed(1) +
        "×)</td><td data-label=\"How to cite cleanly\">Direct freight pass-through. Keep this separate from economy-wide totals.</td></tr>" +
        "<tr><td data-label=\"Cost category\">Trucking insurance surge vs. 2016 (+" +
        calc.insDeltaVs2016Cents.toFixed(1) +
        "¢/mi)</td><td data-label=\"Annual U.S. total\">$" +
        calc.insDeltaIndustryBillions.toFixed(1) +
        "B</td><td data-label=\"Per household / yr\">" +
        fmtExactUsd(calc.insDeltaPerHousehold) +
        "</td><td data-label=\"How to cite cleanly\">Subset of U.S. tort cost. Do not add this on top of $4,939.</td></tr>" +
        "<tr><td data-label=\"Cost category\">All trucking insurance premiums (" +
        calc.insCents.toFixed(1) +
        "¢/mi)</td><td data-label=\"Annual U.S. total\">$" +
        calc.insAllIndustryBillions.toFixed(1) +
        "B</td><td data-label=\"Per household / yr\">" +
        fmtExactUsd(calc.insAllPerHousehold) +
        "</td><td data-label=\"How to cite cleanly\">Subset of U.S. tort cost. Do not add this on top of $4,939.</td></tr>" +
        "<tr><td data-label=\"Cost category\">Economy-wide U.S. tort system (ILR / Brattle, Nov. 2026)</td><td data-label=\"Annual U.S. total\">$" +
        BENCHMARKS.ilrTortBillions.toFixed(1) +
        "B</td><td data-label=\"Per household / yr\">" +
        fmtExactUsd(BENCHMARKS.ilr2025TortPerHousehold) +
        "</td><td data-label=\"How to cite cleanly\">Includes $291B personal and commercial auto. Trucking is inside this total.</td></tr>" +
        "<tr><td data-label=\"Cost category\">Economy-wide federal regulation (CEI, Apr. 2026)</td><td data-label=\"Annual U.S. total\">$" +
        BENCHMARKS.ceiFedRegTrillions.toFixed(1) +
        "T</td><td data-label=\"Per household / yr\">" +
        fmtExactUsd(BENCHMARKS.cei2026FedRegPerHousehold) +
        "</td><td data-label=\"How to cite cleanly\">All federal rules economy-wide, not trucking-specific.</td></tr>"
    );

    setText("print-preset", PRESET_LABELS[currentPreset] || "Custom scenario");
    setText(
      "print-profile",
      calc.trucks.toLocaleString() +
        " trucks · " +
        calc.annualMiles.toLocaleString() +
        " mi/truck · " +
        calc.netMarginPct.toFixed(1) +
        "% net margin · " +
        calc.mpg.toFixed(2) +
        " mpg"
    );
    setText("print-combined", fmtUsd(calc.combinedFleetAnnual));
    setText("print-reg", fmtCents(calc.regCentsPerMi) + " · " + fmtUsd(calc.regFleetAnnual) + "/fleet/yr");
    setText(
      "print-risk",
      fmtCents(calc.riskCentsPerMi) + " · " + fmtUsd(calc.riskFleetAnnual) + "/fleet/yr"
    );
    setText("print-hh", fmtExactUsd(calc.regPerHouseholdDirect) + " direct emissions pass-through");
  }

  function paramsFromState(state) {
    var params = new URLSearchParams();
    Object.keys(PARAM_MAP).forEach(function (short) {
      params.set(short, state[PARAM_MAP[short]]);
    });
    params.set("epa", state.applyEpaDec2026Relief ? "1" : "0");
    if (currentPreset && currentPreset !== "custom") params.set("preset", currentPreset);
    return params;
  }

  function shareUrl(state) {
    var query = paramsFromState(state).toString();
    if (isDesktopApp()) return PUBLIC_CALC_URL + "?" + query;
    var url = new URL(window.location.href);
    url.search = query;
    url.hash = "";
    return url.toString();
  }

  function saveLocal(state) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          preset: currentPreset,
          lastPreset: lastPreset,
          state: state
        })
      );
    } catch (err) {
      /* Private browsing can block storage. The calculator still runs. */
    }
  }

  function loadLocal() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.state) return null;
      currentPreset = data.preset || "custom";
      lastPreset = PRESETS[data.lastPreset] ? data.lastPreset : "atri_mid";
      return data.state;
    } catch (err) {
      return null;
    }
  }

  function writeUrl(state) {
    saveLocal(state);
    if (isDesktopApp()) return;
    if (!window.history || !window.history.replaceState) return;
    syncingUrl = true;
    var next = shareUrl(state);
    window.history.replaceState(null, "", next);
    syncingUrl = false;
  }

  function stateFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var hasAny = false;
    params.forEach(function () {
      hasAny = true;
    });
    if (!hasAny) return null;

    var presetName = params.get("preset");
    var base = clonePreset(PRESETS[presetName] ? presetName : "atri_mid");
    if (PRESETS[presetName]) {
      currentPreset = presetName;
      lastPreset = presetName;
    } else currentPreset = "custom";

    Object.keys(PARAM_MAP).forEach(function (short) {
      if (params.has(short)) base[PARAM_MAP[short]] = params.get(short);
    });
    if (params.has("epa")) {
      var epa = params.get("epa");
      base.applyEpaDec2026Relief = epa === "1" || epa === "true" || epa === "yes";
    }
    if (params.has("markup")) {
      var markup = params.get("markup");
      if (markup === "1" || markup === "1.0") base.markupMultiplier = "1.0";
      else if (markup === "1.5") base.markupMultiplier = "1.5";
      else if (markup === "2" || markup === "2.0") base.markupMultiplier = "2.0";
    }
    if (PRESETS[presetName] && statesMatch(base, PRESETS[presetName])) {
      currentPreset = presetName;
      lastPreset = presetName;
    } else if (params.has("trucks") || params.has("miles") || params.has("margin") || !PRESETS[presetName]) {
      currentPreset = "custom";
    }
    return base;
  }

  function statesMatch(a, b) {
    return Object.keys(b).every(function (key) {
      if (key === "applyEpaDec2026Relief") return !!a[key] === !!b[key];
      return String(a[key]) === String(b[key]);
    });
  }

  function markPresetButtons() {
    document.querySelectorAll("[data-preset]").forEach(function (btn) {
      var on = btn.getAttribute("data-preset") === currentPreset;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    setText("active-preset-label", PRESET_LABELS[currentPreset] || "Custom scenario");
  }

  function refresh(updateUrl) {
    var state = readForm();
    var calc = calculate(state);
    render(calc);
    markPresetButtons();
    if (updateUrl) writeUrl(state);
    return calc;
  }

  function applyPreset(id) {
    if (!PRESETS[id]) id = "atri_mid";
    currentPreset = id;
    lastPreset = id;
    writeForm(clonePreset(id));
    refresh(true);
  }

  function copyShareLink() {
    var url = shareUrl(readForm());
    var status = document.getElementById("share-status");
    function done(ok) {
      if (status) {
        status.textContent = ok
          ? isDesktopApp()
            ? "Shareable link copied. It opens this scenario in the online calculator."
            : "Shareable link copied."
          : "Copy this link: " + url;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        function () {
          done(true);
        },
        function () {
          fallbackCopy(url, done);
        }
      );
    } else {
      fallbackCopy(url, done);
    }
  }

  function fallbackCopy(url, done) {
    var area = document.createElement("textarea");
    area.value = url;
    area.setAttribute("readonly", "");
    area.style.position = "absolute";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    done(ok);
  }

  function bind() {
    document.querySelectorAll("[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyPreset(btn.getAttribute("data-preset"));
      });
    });

    var form = document.getElementById("calc-form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
      });
    }

    function onFieldEdit(event) {
      var target = event.target;
      if (!target) return;
      var id = target.id || "";
      if (id.indexOf("in-") !== 0) return;
      currentPreset = "custom";
      refresh(true);
    }
    document.addEventListener("input", onFieldEdit);
    document.addEventListener("change", onFieldEdit);

    var resetBtn = document.getElementById("btn-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        applyPreset(lastPreset || "atri_mid");
      });
    }

    var shareBtn = document.getElementById("btn-share");
    if (shareBtn) shareBtn.addEventListener("click", copyShareLink);

    var printBtn = document.getElementById("btn-print");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        window.print();
      });
    }

    var installBtn = document.getElementById("btn-install");
    var deferredInstall = null;
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredInstall = event;
      if (installBtn) installBtn.hidden = false;
    });
    if (installBtn) {
      installBtn.addEventListener("click", function () {
        if (!deferredInstall) return;
        deferredInstall.prompt();
        deferredInstall.userChoice.then(function () {
          deferredInstall = null;
          installBtn.hidden = true;
        });
      });
    }
    if ("serviceWorker" in navigator && !isDesktopApp() && window.location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }

    window.addEventListener("popstate", function () {
      if (syncingUrl) return;
      var fromUrl = stateFromUrl();
      if (fromUrl) writeForm(fromUrl);
      else {
        currentPreset = "atri_mid";
        lastPreset = "atri_mid";
        writeForm(clonePreset("atri_mid"));
      }
      refresh(false);
    });
  }

  function init() {
    var fromUrl = stateFromUrl();
    var fromSaved = null;
    if (fromUrl) writeForm(fromUrl);
    else {
      fromSaved = loadLocal();
      if (fromSaved) writeForm(fromSaved);
      else writeForm(clonePreset("atri_mid"));
    }
    bind();
    refresh(!!fromUrl);
    if (fromSaved) saveLocal(readForm());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.HavemeyerCalculator = {
    calculate: calculate,
    PRESETS: PRESETS,
    BENCHMARKS: BENCHMARKS
  };
})();
