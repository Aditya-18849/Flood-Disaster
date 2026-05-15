// ═══════════════════════════════════════════════════════════
//  India Flood Disaster Risk — Choropleth Map (D3.js v7)
//  Uses district-level GeoJSON merged into state boundaries
// ═══════════════════════════════════════════════════════════

(function () {
  "use strict";

  // ── Configuration ──────────────────────────────────────
  const WIDTH = 800;
  const HEIGHT = 700;
  // Updated GeoJSON with correct J&K + Ladakh boundaries
  const GEOJSON_URL =
    "https://cdn.jsdelivr.net/gh/udit-001/india-maps-data@ef25ebc/geojson/india.geojson";

  // ── Flood-risk tier assignments ────────────────────────
  const TIER_DATA = {
    extreme: {
      color: "#e03e3e",
      states: ["Assam", "Bihar", "Uttar Pradesh", "West Bengal", "Odisha"],
    },
    high: {
      color: "#e8873d",
      states: [
        "Kerala",
        "Maharashtra",
        "Gujarat",
        "Uttarakhand",
        "Himachal Pradesh",
      ],
    },
    moderate: {
      color: "#e8d44d",
      states: [
        "Rajasthan",
        "Madhya Pradesh",
        "Chhattisgarh",
        "Jharkhand",
        "Telangana",
      ],
    },
    low: {
      color: "#3dba6f",
      states: [], // everything else
    },
  };

  // ── Per-state metadata ─────────────────────────────────
  const STATE_META = {
    "Assam":              { rivers: "Brahmaputra, Barak",               lastFlood: 2023 },
    "Bihar":              { rivers: "Ganga, Kosi, Gandak",              lastFlood: 2024 },
    "Uttar Pradesh":      { rivers: "Ganga, Yamuna, Ghaghra",           lastFlood: 2023 },
    "West Bengal":        { rivers: "Ganga, Damodar, Teesta",           lastFlood: 2024 },
    "Odisha":             { rivers: "Mahanadi, Brahmani, Baitarani",    lastFlood: 2023 },
    "Kerala":             { rivers: "Periyar, Pamba, Bharathapuzha",    lastFlood: 2024 },
    "Maharashtra":        { rivers: "Godavari, Krishna, Tapi",          lastFlood: 2023 },
    "Gujarat":            { rivers: "Narmada, Tapi, Sabarmati",         lastFlood: 2023 },
    "Uttarakhand":        { rivers: "Ganga, Yamuna, Alaknanda",         lastFlood: 2023 },
    "Himachal Pradesh":   { rivers: "Beas, Sutlej, Ravi",              lastFlood: 2023 },
    "Rajasthan":          { rivers: "Chambal, Luni, Banas",            lastFlood: 2022 },
    "Madhya Pradesh":     { rivers: "Narmada, Chambal, Betwa",         lastFlood: 2021 },
    "Chhattisgarh":       { rivers: "Mahanadi, Indravati, Godavari",   lastFlood: 2021 },
    "Jharkhand":          { rivers: "Damodar, Subarnarekha",           lastFlood: 2022 },
    "Telangana":          { rivers: "Godavari, Krishna, Musi",         lastFlood: 2022 },
    "Andhra Pradesh":     { rivers: "Krishna, Godavari, Pennar",       lastFlood: 2020 },
    "Tamil Nadu":         { rivers: "Cauvery, Vaigai, Palar",          lastFlood: 2021 },
    "Karnataka":          { rivers: "Krishna, Cauvery, Tungabhadra",   lastFlood: 2020 },
    "Goa":                { rivers: "Mandovi, Zuari",                  lastFlood: 2019 },
    "Punjab":             { rivers: "Sutlej, Beas, Ravi",              lastFlood: 2023 },
    "Haryana":            { rivers: "Yamuna, Ghaggar",                 lastFlood: 2023 },
    "Meghalaya":          { rivers: "Umiam, Simsang",                  lastFlood: 2022 },
    "Tripura":            { rivers: "Gomati, Manu",                    lastFlood: 2022 },
    "Mizoram":            { rivers: "Tlawng, Tuirial",                 lastFlood: 2020 },
    "Manipur":            { rivers: "Barak, Imphal",                   lastFlood: 2022 },
    "Nagaland":           { rivers: "Doyang, Dhansiri",                lastFlood: 2019 },
    "Arunachal Pradesh":  { rivers: "Brahmaputra, Kameng, Subansiri",  lastFlood: 2023 },
    "Sikkim":             { rivers: "Teesta, Rangit",                  lastFlood: 2023 },
    "Jammu & Kashmir":    { rivers: "Jhelum, Chenab, Indus",           lastFlood: 2022 },
    "Ladakh":             { rivers: "Indus, Zanskar, Shyok",           lastFlood: 2023 },
    "Delhi":              { rivers: "Yamuna",                          lastFlood: 2023 },
    "Chandigarh":         { rivers: "Ghaggar",                         lastFlood: 2023 },
    "Puducherry":         { rivers: "Gingee, Pennaiyar",               lastFlood: 2021 },
    "Andaman & Nicobar":  { rivers: "Coastal",                         lastFlood: 2018 },
    "Lakshadweep":        { rivers: "Coastal",                         lastFlood: 2017 },
    "DNH & DD":           { rivers: "Damanganga",                      lastFlood: 2019 },
  };

  // ── Alternate name mappings for GeoJSON property values ─
  const NAME_ALIASES = {
    "Orissa": "Odisha",
    "Uttaranchal": "Uttarakhand",
    "Pondicherry": "Puducherry",
    "Chattisgarh": "Chhattisgarh",
    "NCT of Delhi": "Delhi",
    "Jammu and Kashmir": "Jammu & Kashmir",
    "Jammu And Kashmir": "Jammu & Kashmir",
    "Andaman and Nicobar Islands": "Andaman & Nicobar",
    "Andaman And Nicobar Islands": "Andaman & Nicobar",
    "Andaman & Nicobar Island": "Andaman & Nicobar",
    "Dadra and Nagar Haveli and Daman and Diu": "DNH & DD",
    "The Dadra And Nagar Haveli And Daman And Diu": "DNH & DD",
  };

  // Build a lowercase lookup for robust matching
  const NAME_ALIASES_LOWER = {};
  for (const [k, v] of Object.entries(NAME_ALIASES)) {
    NAME_ALIASES_LOWER[k.toLowerCase()] = v;
  }

  function normalizeName(name) {
    if (NAME_ALIASES[name]) return NAME_ALIASES[name];
    const lower = name.toLowerCase();
    if (NAME_ALIASES_LOWER[lower]) return NAME_ALIASES_LOWER[lower];
    return name;
  }

  // ── Extract state name from feature properties ─────────
  // The new GeoJSON uses "st_nm" for state name
  function getStateName(props) {
    return props.st_nm || props.NAME_1 || props.name || props.state || "";
  }

  // ── Helper: resolve tier for a state name ──────────────
  function getTier(rawName) {
    const name = normalizeName(rawName);
    for (const [tier, data] of Object.entries(TIER_DATA)) {
      if (tier === "low") continue;
      if (data.states.some((s) => name.includes(s) || s.includes(name)))
        return tier;
    }
    return "low";
  }

  function getTierColor(tier) {
    return TIER_DATA[tier]?.color ?? TIER_DATA.low.color;
  }

  function getMeta(rawName) {
    const name = normalizeName(rawName);
    if (STATE_META[name]) return STATE_META[name];
    for (const [key, val] of Object.entries(STATE_META)) {
      if (name.includes(key) || key.includes(name)) return val;
    }
    return { rivers: "Data unavailable", lastFlood: "N/A" };
  }

  // ── Tooltip tier badge colors ──────────────────────────
  const TIER_BADGE = {
    extreme:  { bg: "rgba(224,62,62,0.25)", border: "#e03e3e", color: "#ff8a8a" },
    high:     { bg: "rgba(232,135,61,0.25)", border: "#e8873d", color: "#ffb87a" },
    moderate: { bg: "rgba(232,212,77,0.25)", border: "#e8d44d", color: "#f5e880" },
    low:      { bg: "rgba(61,186,111,0.25)", border: "#3dba6f", color: "#7aeaa5" },
  };

  // ── DOM references ─────────────────────────────────────
  const mapContainer = document.getElementById("mapContainer");
  const loadingEl = document.getElementById("loadingIndicator");
  const tooltipEl = document.getElementById("tooltip");
  const tipName = document.getElementById("tipName");
  const tipTier = document.getElementById("tipTier");
  const tipRivers = document.getElementById("tipRivers");
  const tipYear = document.getElementById("tipYear");

  // ── Projection & path ─────────────────────────────────
  const projection = d3
    .geoMercator()
    .center([82, 22])
    .scale(1000)
    .translate([WIDTH / 2, HEIGHT / 2]);

  const pathGen = d3.geoPath().projection(projection);

  // ── Merge district features into state features ────────
  function mergeDistrictsToStates(geoData) {
    // Group features by state name
    const stateGroups = new Map();
    geoData.features.forEach((f) => {
      const stateName = getStateName(f.properties);
      if (!stateGroups.has(stateName)) {
        stateGroups.set(stateName, []);
      }
      stateGroups.get(stateName).push(f);
    });

    // Create merged state features
    const stateFeatures = [];
    stateGroups.forEach((districts, stateName) => {
      // Collect all coordinates from all districts for this state
      const allCoords = [];
      districts.forEach((d) => {
        if (d.geometry.type === "Polygon") {
          allCoords.push(d.geometry.coordinates);
        } else if (d.geometry.type === "MultiPolygon") {
          d.geometry.coordinates.forEach((poly) => allCoords.push(poly));
        }
      });

      stateFeatures.push({
        type: "Feature",
        properties: { st_nm: stateName },
        geometry: {
          type: "MultiPolygon",
          coordinates: allCoords,
        },
      });
    });

    return {
      type: "FeatureCollection",
      features: stateFeatures,
    };
  }

  // ── Build legend ───────────────────────────────────────
  function buildLegend(tierCounts) {
    const container = document.getElementById("legendSection");
    const tiers = ["extreme", "high", "moderate", "low"];
    tiers.forEach((tier) => {
      const item = document.createElement("div");
      item.className = "legend-item";
      item.innerHTML = `
        <div class="legend-swatch" style="background:${getTierColor(tier)}"></div>
        <div>
          <div class="legend-label-title">${tier} Risk</div>
          <div class="legend-label-count">${tierCounts[tier] || 0} state${(tierCounts[tier] || 0) !== 1 ? "s" : ""}</div>
        </div>`;
      container.appendChild(item);
    });
  }

  // ── Update stats ───────────────────────────────────────
  function updateStats(tierCounts, total) {
    document.getElementById("statTotal").textContent = total;
    document.getElementById("statExtreme").textContent = tierCounts.extreme || 0;
    document.getElementById("statHigh").textContent = tierCounts.high || 0;
    document.getElementById("statModerate").textContent = tierCounts.moderate || 0;
    document.getElementById("statLow").textContent = tierCounts.low || 0;
  }

  // ── Fetch GeoJSON & render ─────────────────────────────
  d3.json(GEOJSON_URL)
    .then((rawGeoData) => {
      loadingEl.remove();

      // Merge districts into state-level polygons
      const geoData = mergeDistrictsToStates(rawGeoData);

      // Create SVG
      const svg = d3
        .select("#mapContainer")
        .append("svg")
        .attr("width", WIDTH)
        .attr("height", HEIGHT)
        .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
        .attr("aria-label", "India flood risk choropleth map");

      // Defs for drop shadow
      const defs = svg.append("defs");
      const filter = defs.append("filter").attr("id", "dropShadow");
      filter.append("feDropShadow")
        .attr("dx", 0).attr("dy", 4)
        .attr("stdDeviation", 6)
        .attr("flood-color", "rgba(0,0,0,0.6)");

      // Count tiers
      const tierCounts = { extreme: 0, high: 0, moderate: 0, low: 0 };
      geoData.features.forEach((f) => {
        const name = getStateName(f.properties);
        tierCounts[getTier(name)]++;
      });

      buildLegend(tierCounts);
      updateStats(tierCounts, geoData.features.length);

      // Draw states
      const stateGroup = svg.append("g").attr("class", "states-group");

      const states = stateGroup
        .selectAll("path")
        .data(geoData.features)
        .join("path")
        .attr("d", pathGen)
        .attr("class", (d) => {
          const name = getStateName(d.properties);
          const tier = getTier(name);
          return `state-path ${tier === "extreme" ? "extreme-pulse" : ""}`;
        })
        .attr("fill", (d) => {
          const name = getStateName(d.properties);
          return getTierColor(getTier(name));
        })
        .attr("data-tier", (d) => {
          const name = getStateName(d.properties);
          return getTier(name);
        })
        .attr("data-name", (d) => getStateName(d.properties))
        .on("mouseenter", handleMouseEnter)
        .on("mousemove", handleMouseMove)
        .on("mouseleave", handleMouseLeave);

      // ── Hover handlers ─────────────────────────────────
      function handleMouseEnter(event, d) {
        const rawName = getStateName(d.properties);
        const name = normalizeName(rawName);
        const tier = getTier(rawName);
        const meta = getMeta(rawName);
        const badge = TIER_BADGE[tier];

        // Lift state
        d3.select(this)
          .raise()
          .transition()
          .duration(200)
          .attr("filter", "url(#dropShadow)")
          .attr("transform", function () {
            const centroid = pathGen.centroid(d);
            if (centroid && !isNaN(centroid[0])) {
              const [cx, cy] = centroid;
              return `translate(${cx * 0.02}, ${cy * 0.02 - 3}) scale(1.02)`;
            }
            return "scale(1.02)";
          });

        // Tooltip content
        tipName.textContent = name;
        tipTier.textContent = tier.toUpperCase() + " RISK";
        tipTier.style.background = badge.bg;
        tipTier.style.border = `1px solid ${badge.border}`;
        tipTier.style.color = badge.color;
        tipRivers.textContent = meta.rivers;
        tipYear.textContent = meta.lastFlood;

        tooltipEl.classList.add("visible");
      }

      function handleMouseMove(event) {
        const mapRect = mapContainer.getBoundingClientRect();
        let x = event.clientX - mapRect.left + 18;
        let y = event.clientY - mapRect.top - 10;

        // Keep tooltip inside viewport
        const tipRect = tooltipEl.getBoundingClientRect();
        if (x + tipRect.width > mapRect.width) x -= tipRect.width + 36;
        if (y + tipRect.height > mapRect.height) y -= tipRect.height + 20;

        tooltipEl.style.left = x + "px";
        tooltipEl.style.top = y + "px";
      }

      function handleMouseLeave() {
        d3.select(this)
          .transition()
          .duration(300)
          .attr("filter", null)
          .attr("transform", null);

        tooltipEl.classList.remove("visible");
      }

      // ── Filter buttons ─────────────────────────────────
      const filterBtns = document.querySelectorAll(".filter-btn");

      filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          // Toggle active
          filterBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");

          const tier = btn.dataset.tier;

          if (tier === "all") {
            states
              .classed("dimmed", false)
              .classed("highlighted", false)
              .classed("extreme-pulse", (d) => {
                const n = getStateName(d.properties);
                return getTier(n) === "extreme";
              });
          } else {
            states.each(function (d) {
              const n = getStateName(d.properties);
              const t = getTier(n);
              const el = d3.select(this);
              if (t === tier) {
                el.classed("dimmed", false).classed("highlighted", true);
                el.classed("extreme-pulse", tier === "extreme");
              } else {
                el.classed("dimmed", true).classed("highlighted", false);
                el.classed("extreme-pulse", false);
              }
            });
          }
        });
      });
    })
    .catch((err) => {
      loadingEl.remove();
      const errDiv = document.createElement("div");
      errDiv.className = "error-msg";
      errDiv.textContent = "Failed to load map data. " + err.message;
      mapContainer.appendChild(errDiv);
      console.error("GeoJSON fetch error:", err);
    });
})();
