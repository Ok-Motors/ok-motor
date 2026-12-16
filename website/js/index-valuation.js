(function () {
  const API_BASE =
    window.location.hostname === "localhost" ||
    window.location.hostname === "https://backend.okmotors.in";

  const vehicleModelsData = {
    bike: null,
    car: null,
  };

  const valuationBrands = {
    bike: [],
    car: [
      "Maruti",
      "Hyundai",
      "Tata",
      "Mahindra",
      "Toyota",
      "Honda",
      "Ford",
      "Volkswagen",
      "Renault",
      "Nissan",
      "Kia",
      "Skoda",
      "MG",
    ],
  };

  const CONDITION_FACTORS = {
    excellent: 1.05,
    good: 1.0,
    fair: 0.95,
    poor: 0.85,
  };

  // Bike prices come from our own DB (dashboard > Bike Prices), no third-party API.
  let bikePricesPromise;
  function fetchBikePrices() {
    bikePricesPromise =
      bikePricesPromise ||
      fetch("https://backend.okmotors.in/api/bike-prices")
        .then((r) => r.json())
        // one doc per bike with prices[] -> flat rows {make, model, variant, photoUrl, year, exShowroom, onRoad}
        .then((r) =>
          r.success
            ? r.data.flatMap((b) =>
                b.prices.map((p) => ({
                  id: b._id,
                  type: b.type,
                  make: b.make,
                  model: b.model,
                  variant: b.variant,
                  photoUrl: b.photoUrl,
                  ...p,
                })),
              )
            : [],
        )
        .catch(() => []);
    return bikePricesPromise;
  }

  // rows of one vehicle type; entries saved before `type` existed are bikes
  async function fetchRows(type = "bike") {
    return (await fetchBikePrices()).filter((r) => (r.type || "bike") === type);
  }

  // cars use dashboard prices once any are added, else data/cars-models.json
  const usesDb = async (type) =>
    type === "bike" || (await fetchRows(type)).length > 0;

  async function fetchBikeMakes(type) {
    const rows = await fetchRows(type);
    return [...new Set(rows.map((r) => r.make))];
  }

  const uniq = (arr) => [...new Set(arr)];

  // Brand -> Model (once) -> Year (only years we have) -> Variant (if more than one)
  async function fetchBikeModels(make, type) {
    const rows = await fetchRows(type);
    return uniq(rows.filter((r) => r.make === make).map((r) => r.model));
  }

  async function fetchBikeYears(make, model, type) {
    const rows = await fetchRows(type);
    return uniq(
      rows
        .filter((r) => r.make === make && r.model === model)
        .map((r) => r.year),
    ).sort((a, b) => b - a);
  }

  async function fetchBikeVariants(make, model, year, type) {
    const rows = await fetchRows(type);
    return rows.filter(
      (r) => r.make === make && r.model === model && r.year === parseInt(year),
    );
  }

  // exact price record (variant optional: first one if not chosen)
  async function fetchBikeDetails(make, model, year, variant, type) {
    const rows = await fetchBikeVariants(make, model, year, type);
    return rows.find((r) => r.variant === variant) || rows[0] || null;
  }

  // fills a variant <select>; hides its wrapper when there is nothing to choose
  function fillVariants(select, rows) {
    if (!select) return;
    select.innerHTML = '<option value="">Select Variant</option>';
    rows.forEach((r) => {
      const o = document.createElement("option");
      o.value = r.variant;
      o.textContent = r.variant || "Standard";
      select.appendChild(o);
    });
    const wrap = select.closest(".filter-card") || select.parentElement;
    const many = rows.length > 1;
    if (wrap) wrap.style.display = many ? "" : "none";
    select.required = many;
  }

  async function loadModelsData() {
    try {
      const carsResponse = await fetch("./data/cars-models.json");
      vehicleModelsData.car = await carsResponse.json();

      console.log("Models data loaded successfully");
      return true;
    } catch (error) {
      console.error("Error loading models data:", error);
      return false;
    }
  }

  // Bike values come only from the server (POST /api/valuation): one formula for
  // website and API. Never calculate a bike price here.
  const VALUATION_URL = "https://backend.okmotors.in/api/valuation";

  async function requestBikeValuation(input) {
    let res, body;
    try {
      res = await fetch(VALUATION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      body = await res.json();
    } catch (e) {
      throw new Error(
        "Could not reach the server. Please try again or call us.",
      );
    }
    if (!res.ok || !body.success)
      throw new Error(
        body.code === "PRICE_MISSING"
          ? "Price for this model and year is not available yet. Please call us for a quote."
          : body.message || "Valuation failed",
      );
    return body;
  }

  // Bihar is pre-selected in the form. A state with no saved factor counts as 1.00 on the server.
  const STATES = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Delhi",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Other",
  ];

  function initBikeFields() {
    const state = document.getElementById("stateFilter");
    if (state && !state.options.length)
      STATES.forEach((n) =>
        state.add(new Option(n, n, n === "Bihar", n === "Bihar")),
      );
    const date = document.getElementById("regDate");
    if (date)
      date.max = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  }

  // variants of a model (all years); the server checks the registration year
  async function fetchModelVariants(make, model) {
    const rows = (await fetchRows("bike")).filter(
      (r) => r.make === make && r.model === model,
    );
    return [...new Map(rows.map((r) => [r.id, r])).values()];
  }

  function fillBikeVariants(select, rows) {
    select.innerHTML = "";
    if (rows.length > 1) select.add(new Option("Select Variant", ""));
    rows.forEach((r) => select.add(new Option(r.variant || "Standard", r.id)));
    const wrap =
      select.closest(".filter-card") || document.getElementById("variantWrap");
    if (wrap) wrap.style.display = rows.length > 1 ? "" : "none";
    select.required = rows.length > 1;
  }

  function calculateCarBasePrice(vehicleType, make, model, year) {
    const data = vehicleModelsData[vehicleType];
    if (!data || !data.brands) return 100000;

    const brand = data.brands.find((b) => b.make === make);
    if (!brand || !brand.models) return 100000;

    const modelData = brand.models.find((m) => m.name === model);
    if (!modelData) return 100000;

    if (modelData.yearPrices && modelData.yearPrices[year]) {
      return modelData.yearPrices[year];
    }

    if (modelData.price) {
      return modelData.price;
    }

    if (modelData.yearPrices) {
      const availableYears = Object.keys(modelData.yearPrices)
        .map((y) => parseInt(y))
        .sort((a, b) => b - a);
      const nearestYear = availableYears.reduce((prev, curr) =>
        Math.abs(curr - year) < Math.abs(prev - year) ? curr : prev,
      );
      return modelData.yearPrices[nearestYear];
    }

    return 100000;
  }

  function calculateAgeDepreciation(vehicleType, age) {
    let depreciation = 0;

    if (vehicleType === "bike") {
      if (age === 0) {
        depreciation = 0;
      } else if (age <= 5) {
        depreciation = age * 0.12;
      } else if (age <= 10) {
        depreciation = 0.6 + (age - 5) * 0.06;
      } else {
        depreciation = 0.6 + 0.3 + (age - 10) * 0.04;
      }
    } else {
      if (age <= 5) {
        depreciation = age * 0.12;
      } else {
        depreciation = 0.6 + (age - 5) * 0.05;
      }
    }

    return Math.min(0.65, depreciation);
  }

  function calculateKmDepreciation(vehicleType, kms) {
    if (vehicleType === "bike") {
      if (kms <= 15000) return 0;
      if (kms <= 30000) return 0.03;
      if (kms <= 50000) return 0.06;
      return 0.1;
    } else {
      if (kms <= 30000) return 0;
      if (kms <= 60000) return 0.03;
      if (kms <= 100000) return 0.06;
      return 0.1;
    }
  }

  async function calculateValuation(formData, vehicleType, apiData = null) {
    const make = formData.make;
    const model = formData.model;
    const year = parseInt(formData.year) || new Date().getFullYear();
    const kms = parseInt(formData.kms) || 0;
    const owners = parseInt(formData.owners) || 1;
    const condition = formData.condition || "good";

    let basePrice = 100000;

    if (vehicleType === "car") {
      // dashboard price when we have it, else the static list
      basePrice = apiData
        ? apiData.exShowroom
        : calculateCarBasePrice(vehicleType, make, model, year);
    }

    const age = Math.max(0, new Date().getFullYear() - year);
    const ageDepreciation = calculateAgeDepreciation(vehicleType, age);
    let price = basePrice * (1 - ageDepreciation);

    const kmDepreciation = calculateKmDepreciation(vehicleType, kms);
    price = price * (1 - kmDepreciation);

    const ownerDepreciation = Math.min((owners - 1) * 0.03, 0.1);
    price = price * (1 - ownerDepreciation);

    price = price * (CONDITION_FACTORS[condition] || 1.0);

    return Math.round(price / 100) * 100;
  }

  async function valuationPopulateMakeDropdown(vehicleType) {
    const makeFilter = document.getElementById("makeFilter");
    if (!makeFilter) return;

    makeFilter.innerHTML = '<option value="">Select Brand</option>';

    let brands = valuationBrands[vehicleType] || [];

    if (await usesDb(vehicleType)) {
      brands = await fetchBikeMakes(vehicleType);
    }

    brands.forEach((brand) => {
      const option = document.createElement("option");
      option.value = brand;
      option.textContent = brand;
      makeFilter.appendChild(option);
    });
  }

  async function valuationPopulateModelDropdown(selectedMake, vehicleType) {
    const modelFilter = document.getElementById("modelFilter");
    const yearFilter = document.getElementById("yearFilter");

    if (!modelFilter) return;

    modelFilter.innerHTML = '<option value="">Select Model</option>';

    if (!selectedMake) {
      valuationPopulateYearDropdown();
      return;
    }

    let models = [];

    if (await usesDb(vehicleType)) {
      models = await fetchBikeModels(selectedMake, vehicleType);
    } else {
      const data = vehicleModelsData[vehicleType];
      if (data && data.brands) {
        const brand = data.brands.find((b) => b.make === selectedMake);
        if (brand && brand.models) {
          models = brand.models.map((modelData) =>
            typeof modelData === "string" ? modelData : modelData.name,
          );
        }
      }
    }

    models.forEach((modelName) => {
      const option = document.createElement("option");
      option.value = modelName;
      option.textContent = modelName;
      modelFilter.appendChild(option);
    });

    valuationPopulateYearDropdown();
  }

  async function valuationPopulateYearDropdown() {
    const yearFilter = document.getElementById("yearFilter");
    if (!yearFilter) return;

    yearFilter.innerHTML = '<option value="">Select Year</option>';
    const tab = document.querySelector(".tab-btn.active");
    const type = tab ? tab.getAttribute("data-tab") : "bike";
    if (await usesDb(type)) return; // DB prices: filled after model

    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1990; year--) {
      years.push(year);
    }

    years.forEach((year) => {
      const option = document.createElement("option");
      option.value = year;
      option.textContent = year;
      yearFilter.appendChild(option);
    });
  }

  function valuationToggleFields(vehicleType) {
    document.querySelectorAll("#valuationForm [data-only]").forEach((card) => {
      const on = card.dataset.only === vehicleType;
      card.style.display = on ? "" : "none";
      card
        .querySelectorAll("input, select")
        .forEach((el) => (el.disabled = !on));
    });
  }

  function valuationUpdateFilters(vehicleType) {
    valuationToggleFields(vehicleType);
    fillVariants(document.getElementById("variantFilter"), []);
    valuationPopulateMakeDropdown(vehicleType);
    const modelFilter = document.getElementById("modelFilter");

    if (modelFilter) {
      modelFilter.innerHTML = '<option value="">Select Model</option>';
    }

    valuationPopulateYearDropdown();
  }

  function valuationInitCategoryTabs() {
    const tabBtns = document.querySelectorAll(".tab-btn");
    const makeFilter = document.getElementById("makeFilter");
    const modelFilter = document.getElementById("modelFilter");

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", function () {
        tabBtns.forEach((b) => b.classList.remove("active"));
        this.classList.add("active");
        const tab = this.getAttribute("data-tab");
        valuationUpdateFilters(tab);
      });
    });

    if (makeFilter) {
      makeFilter.addEventListener("change", function () {
        const activeTab = document.querySelector(".tab-btn.active");
        const vehicleType = activeTab
          ? activeTab.getAttribute("data-tab")
          : "bike";
        valuationPopulateModelDropdown(this.value, vehicleType);
      });
    }

    const yearFilter = document.getElementById("yearFilter");
    const variantFilter = document.getElementById("variantFilter");
    const currentType = () => {
      const t = document.querySelector(".tab-btn.active");
      return t ? t.getAttribute("data-tab") : "bike";
    };
    if (modelFilter) {
      modelFilter.addEventListener("change", async function () {
        const type = currentType();
        if (type === "bike") {
          fillBikeVariants(
            variantFilter,
            await fetchModelVariants(makeFilter.value, this.value),
          );
          return;
        }
        if (!(await usesDb(type))) return;
        yearFilter.innerHTML = '<option value="">Select Year</option>';
        (await fetchBikeYears(makeFilter.value, this.value, type)).forEach(
          (y) => {
            const o = document.createElement("option");
            o.value = y;
            o.textContent = y;
            yearFilter.appendChild(o);
          },
        );
        fillVariants(variantFilter, []);
      });
    }
    if (yearFilter) {
      yearFilter.addEventListener("change", async function () {
        const type = currentType();
        if (type === "bike" || !(await usesDb(type))) return;
        fillVariants(
          variantFilter,
          await fetchBikeVariants(
            makeFilter.value,
            modelFilter.value,
            this.value,
            type,
          ),
        );
      });
    }

    const activeTab = document.querySelector(".tab-btn.active");
    if (activeTab) {
      const initialTab = activeTab.getAttribute("data-tab");
      valuationUpdateFilters(initialTab);
    }
  }

  async function submitHomeBike(formData) {
    const make = formData.get("make");
    const model = formData.get("model");
    const rows = await fetchModelVariants(make, model);
    const picked =
      rows.find((r) => r.id === formData.get("variant")) || rows[0];
    const input = {
      variant_id: picked && picked.id,
      registration_date: formData.get("registration_date"),
      km_run: formData.get("kms"),
      state: formData.get("state"),
      owner_count: Number(formData.get("owners")),
    };
    try {
      const result = await requestBikeValuation(input);
      sessionStorage.setItem(
        "valuationData",
        JSON.stringify({
          vehicleType: "bike",
          make,
          model,
          input,
          result,
          year: input.registration_date.slice(0, 4),
          photoUrl: (picked && picked.photoUrl) || "",
        }),
      );
      window.location.href = "/used-bike-valuation";
    } catch (e) {
      alert(e.message);
    }
  }

  function valuationInitValuationForm() {
    const form = document.getElementById("valuationForm");

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const activeTab = document.querySelector(".tab-btn.active");
        const vehicleType = activeTab
          ? activeTab.getAttribute("data-tab")
          : "bike";

        const formData = new FormData(form);
        if (vehicleType === "bike") {
          await submitHomeBike(formData);
          return;
        }
        const data = {
          make: formData.get("make"),
          model: formData.get("model"),
          year: formData.get("year"),
          kms: formData.get("kms"),
          variant: formData.get("variant") || "",
          owners: 1,
          condition: "good",
        };

        if (!data.make || !data.model || !data.year || !data.kms) {
          alert("Please fill in all required fields");
          return;
        }

        let apiData = null;
        if (await usesDb(vehicleType)) {
          apiData = await fetchBikeDetails(
            data.make,
            data.model,
            data.year,
            data.variant,
            vehicleType,
          );
          if (!apiData) {
            alert(
              "Price for this model is not available yet. Please call us for a quote.",
            );
            return;
          }
        }

        const estimatedValue = await calculateValuation(
          data,
          vehicleType,
          apiData,
        );

        if (!estimatedValue) {
          alert(
            "Price for this model is not available yet. Please call us for a quote.",
          );
          return;
        }

        sessionStorage.setItem(
          "valuationData",
          JSON.stringify({
            ...data,
            vehicleType: vehicleType,
            estimatedValue: estimatedValue,
            photoUrl: (apiData && apiData.photoUrl) || "",
          }),
        );

        const targetPage =
          vehicleType === "bike"
            ? "/used-bike-valuation"
            : "/used-car-valuation";

        window.location.href = targetPage;
      });
    }
  }

  function displayValuationResult() {
    const isValuationPage = window.location.pathname.includes("valuation");
    if (!isValuationPage) return;

    const valuationData = sessionStorage.getItem("valuationData");
    if (!valuationData) return;

    const data = JSON.parse(valuationData);

    if (data.vehicleType === "bike") {
      if (window.renderBikeResult) {
        window.renderBikeResult(data);
        sessionStorage.removeItem("valuationData");
      }
      return;
    }

    const form = document.querySelector("#bikeValForm, #carValForm");
    if (form) {
      const makeSelect = form.querySelector("#make");
      const modelInput = form.querySelector("#model");
      const yearInput = form.querySelector("#year");
      const kmsInput = form.querySelector("#kms");
      const conditionSelect = form.querySelector("#condition");

      if (makeSelect) makeSelect.value = data.make || "";
      if (modelInput) modelInput.value = data.model || "";
      if (yearInput) yearInput.value = data.year || "";
      if (kmsInput) kmsInput.value = data.kms || "";
      if (conditionSelect) conditionSelect.value = data.condition || "";
    }

    const resultEl = document.getElementById("valuationResult");
    if (resultEl && data.estimatedValue) {
      resultEl.style.display = "block";
      resultEl.innerHTML = `
        ${data.photoUrl ? `<img src="${data.photoUrl}" alt="${data.make} ${data.model}" style="display:block;max-width:320px;width:100%;margin:0 auto 12px;border-radius:8px" />` : ""}
        <strong>Estimated Valuation:</strong> ₹ ${data.estimatedValue.toLocaleString(
          "en-IN",
        )}
        <span style="display:block;color:#666;margin-top:6px;font-size:13px">
          Based on: ${data.make} ${data.model} (${data.year}) • ${parseInt(
            data.kms,
          ).toLocaleString("en-IN")} km • 
          ${data.owners}${
            data.owners == 1
              ? "st"
              : data.owners == 2
                ? "nd"
                : data.owners == 3
                  ? "rd"
                  : "th"
          } Owner • 
          ${
            data.condition.charAt(0).toUpperCase() + data.condition.slice(1)
          } Condition
        </span>
      `;

      sessionStorage.removeItem("valuationData");
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    initBikeFields();
    await loadModelsData();

    valuationInitCategoryTabs();
    valuationInitValuationForm();
    displayValuationResult();
  });

  window.calculateValuation = calculateValuation;
  window.requestBikeValuation = requestBikeValuation;
  window.fetchModelVariants = fetchModelVariants;
  window.fillBikeVariants = fillBikeVariants;
  window.usesDbPrices = usesDb;
  window.fetchBikeDetails = fetchBikeDetails;
  window.fetchBikeMakes = fetchBikeMakes;
  window.fetchBikeModels = fetchBikeModels;
  window.fetchBikeYears = fetchBikeYears;
  window.fetchBikeVariants = fetchBikeVariants;
  window.fillVariants = fillVariants;
  window.VALUATION_API_BASE = API_BASE;
})();
