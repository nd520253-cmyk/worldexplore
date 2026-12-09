const countryGrid = document.querySelector("#country-grid");
const countryCard = document.querySelector("#country-template");
const skeletonCard = document.querySelector("#skeleton-template");
const apiURL = "https://countries.dev/countries?full=true";

let countries = [];
let savedCountries = [];
let currentView = "all";
let darkMode = true;
let isLoading = false;

function loadSavedCountries() {
  try {
    savedCountries =
      JSON.parse(localStorage.getItem("worldExplorerFavorites")) || [];
  } catch (error) {
    savedCountries = [];
  }

  if (!Array.isArray(savedCountries)) {
    savedCountries = [];
  }
}

function saveSavedCountries() {
  try {
    localStorage.setItem(
      "worldExplorerFavorites",
      JSON.stringify(savedCountries),
    );
  } catch (error) {
    console.log("Could not save countries.");
  }
}

function formatNumber(number) {
  if (number === null || number === undefined || number === "") {
    return "N/A";
  }

  return Number(number).toLocaleString();
}

function showSkeletonCards() {
  isLoading = true;
  countryGrid.innerHTML = "";

  for (let i = 0; i < 8; i++) {
    let newSkeleton = skeletonCard.content.cloneNode(true);
    countryGrid.appendChild(newSkeleton);
  }

  document.querySelector("#country-grid").setAttribute("aria-busy", "true");
  document.querySelector("#results-summary").textContent =
    "Loading countries...";
  document.querySelector("#refresh-button").disabled = true;
  document.querySelector("#refresh-label").textContent = "Loading...";
  document.querySelector("#refresh-icon").classList.add("animate-spin");
}

function loadCountries() {
  showSkeletonCards();

  fetch(apiURL)
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Country data could not load.");
      }
      return response.json();
    })
    .then(function (data) {
      if (!Array.isArray(data)) {
        throw new Error("Country data has the wrong format.");
      }

      countries = [];

      for (let i = 0; i < data.length; i++) {
        let country = data[i];

        if (typeof country.name !== "string") {
          country.name = country.name.common;
        }

        if (Array.isArray(country.capital)) {
          country.capital = country.capital.join(", ");
        }

        if (!country.capital) {
          country.capital = "N/A";
        }

        if (!country.region) {
          country.region = "Other";
        }

        country.code = country.alpha3Code || country.cca3;

        if (country.code) {
          countries.push(country);
        }
      }

      isLoading = false;
      document.querySelector("#refresh-button").disabled = false;
      document.querySelector("#refresh-label").textContent = "Refresh";
      document.querySelector("#refresh-icon").classList.remove("animate-spin");
      cleanSavedCountries();
      makeRegionList();
      updateCounts();
      showCountries();
    })
    .catch(function (error) {
      isLoading = false;
      showError();
    });
}

function cleanSavedCountries() {
  let newSavedList = [];

  for (let i = 0; i < savedCountries.length; i++) {
    if (findCountry(savedCountries[i])) {
      newSavedList.push(savedCountries[i]);
    }
  }

  savedCountries = newSavedList;
  saveSavedCountries();
}

function findCountry(countryCode) {
  for (let i = 0; i < countries.length; i++) {
    if (countries[i].code === countryCode) {
      return countries[i];
    }
  }

  return null;
}

function makeRegionList() {
  let regionMenu = document.querySelector("#region-filter");
  let regionNames = [];

  for (let i = 0; i < countries.length; i++) {
    let region = countries[i].region || "Other";

    if (regionNames.indexOf(region) === -1) {
      regionNames.push(region);
    }
  }

  regionNames.sort();
  regionMenu.innerHTML = '<option value="all">All Regions</option>';

  for (let i = 0; i < regionNames.length; i++) {
    let option = document.createElement("option");
    option.value = regionNames[i];
    option.textContent = regionNames[i];
    regionMenu.appendChild(option);
  }
}

function updateCounts() {
  document.querySelector("#total-countries").textContent = countries.length;
  document.querySelector("#total-regions").textContent =
    document.querySelector("#region-filter").options.length - 1;
  document.querySelector("#favorite-count").textContent = savedCountries.length;
  document.querySelector("#mobile-favorite-count").textContent =
    savedCountries.length;
  document.querySelector("#hero-saved-count").textContent =
    savedCountries.length;

  let compareButton = document.querySelector("#compare-open");
  compareButton.disabled = savedCountries.length < 2;
  document.querySelector("#mobile-compare-open").disabled =
    savedCountries.length < 2;

  if (savedCountries.length < 2) {
    document.querySelector("#compare-hint").textContent =
      "Save two countries to compare.";
  } else {
    document.querySelector("#compare-hint").textContent =
      "Your saved countries are ready to compare.";
  }
}

function getMatchingCountries() {
  let searchText = document
    .querySelector("#country-search")
    .value.toLowerCase();
  let chosenRegion = document.querySelector("#region-filter").value;
  let sortChoice = document.querySelector("#sort-select").value;
  let matchingCountries = [];

  for (let i = 0; i < countries.length; i++) {
    let country = countries[i];
    let countryWords =
      country.name + " " + country.capital + " " + country.region;
    let matchesSearch = countryWords.toLowerCase().indexOf(searchText) !== -1;
    let matchesRegion =
      chosenRegion === "all" || country.region === chosenRegion;
    let isSaved = savedCountries.indexOf(country.code) !== -1;

    if (currentView === "all" && matchesSearch && matchesRegion) {
      matchingCountries.push(country);
    }

    if (currentView === "saved" && isSaved && matchesSearch && matchesRegion) {
      matchingCountries.push(country);
    }
  }

  if (sortChoice === "name") {
    matchingCountries.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  }

  if (sortChoice === "population-high") {
    matchingCountries.sort(function (a, b) {
      return (b.population || 0) - (a.population || 0);
    });
  }

  if (sortChoice === "population-low") {
    matchingCountries.sort(function (a, b) {
      return (a.population || 0) - (b.population || 0);
    });
  }

  if (sortChoice === "area-high") {
    matchingCountries.sort(function (a, b) {
      return (b.area || 0) - (a.area || 0);
    });
  }

  if (sortChoice === "area-low") {
    matchingCountries.sort(function (a, b) {
      return (a.area || 0) - (b.area || 0);
    });
  }

  return matchingCountries;
}

function makeCountryCard(country) {
  let card = countryCard.content.cloneNode(true);
  let flagImage = card.querySelector(".country-flag");
  let countryName = card.querySelector(".country-name");
  let countryCode = card.querySelector(".country-code");
  let saveButton = card.querySelector(".save-button");
  let saveIcon = card.querySelector(".save-icon");

  if (country.flags) {
    flagImage.src = country.flags.svg || country.flags.png || "";
  }

  flagImage.alt = "Flag of " + country.name;
  countryName.textContent = country.name;
  countryCode.textContent = country.code;
  card.querySelector(".country-capital").textContent = country.capital;
  card.querySelector(".country-region").textContent = country.region || "Other";
  card.querySelector(".country-population").textContent = formatNumber(
    country.population,
  );

  if (country.area === null || country.area === undefined) {
    card.querySelector(".country-area").textContent = "N/A";
  } else {
    card.querySelector(".country-area").textContent =
      formatNumber(country.area) + " km²";
  }

  saveButton.setAttribute("aria-label", "Save " + country.name);
  saveButton.setAttribute("aria-pressed", "false");

  if (savedCountries.indexOf(country.code) !== -1) {
    saveIcon.className =
      "save-icon fa-solid fa-bookmark text-xs text-yellow-300 sm:text-lg";
    saveButton.setAttribute(
      "aria-label",
      "Remove " + country.name + " from saved",
    );
    saveButton.setAttribute("aria-pressed", "true");
  }

  saveButton.addEventListener("click", function () {
    saveCountry(country.code);
  });

  card.querySelector(".details-button").addEventListener("click", function () {
    showCountryDetails(country.code);
  });

  return card;
}

function showCountries() {
  if (isLoading) {
    return;
  }

  let matchingCountries = getMatchingCountries();
  countryGrid.innerHTML = "";

  if (matchingCountries.length === 0) {
    countryGrid.innerHTML =
      '<div class="col-span-full rounded-3xl border border-white/20 bg-white/5 p-12 text-center text-slate-500 dark:text-slate-300">No countries found. Try another search.</div>';
  }

  for (let i = 0; i < matchingCountries.length; i++) {
    countryGrid.appendChild(makeCountryCard(matchingCountries[i]));
  }

  document.querySelector("#results-summary").textContent =
    "Showing " +
    matchingCountries.length +
    " of " +
    countries.length +
    " countries";
  document
    .querySelector("#clear-search")
    .classList.toggle(
      "hidden",
      document.querySelector("#country-search").value === "",
    );
  countryGrid.setAttribute("aria-busy", "false");
}

function saveCountry(countryCode) {
  let savedPosition = savedCountries.indexOf(countryCode);

  if (savedPosition === -1) {
    savedCountries.push(countryCode);
  } else {
    savedCountries.splice(savedPosition, 1);
  }

  saveSavedCountries();
  updateCounts();
  showCountries();
}

function showAllCountries() {
  currentView = "all";
  document.querySelector("#country-search").value = "";
  document.querySelector("#region-filter").value = "all";
  document.querySelector("#sort-select").value = "name";
  document.querySelector("#view-description").textContent =
    "Find, compare and explore countries around the globe.";
  showCountries();
}

function showSavedCountries() {
  currentView = "saved";
  document.querySelector("#view-description").textContent =
    "Explore your personal collection of saved countries.";
  showCountries();
  document.querySelector("#countries").scrollIntoView({ behavior: "smooth" });
}

function showError() {
  countryGrid.innerHTML = "";
  let errorBox = document.createElement("div");
  errorBox.className =
    "col-span-full rounded-3xl border border-yellow-300/30 bg-yellow-400/10 p-10 text-center";
  errorBox.textContent =
    "Unable to load countries. Check your internet connection and try again.";

  let retryButton = document.createElement("button");
  retryButton.className =
    "mt-5 rounded-full bg-yellow-400 px-6 py-3 font-bold text-slate-950";
  retryButton.textContent = "Try Again";
  retryButton.addEventListener("click", loadCountries);

  errorBox.appendChild(retryButton);
  countryGrid.appendChild(errorBox);
  document.querySelector("#results-summary").textContent =
    "Countries could not load.";
  document.querySelector("#refresh-button").disabled = false;
  document.querySelector("#refresh-label").textContent = "Refresh";
  document.querySelector("#refresh-icon").classList.remove("animate-spin");
  countryGrid.setAttribute("aria-busy", "false");
}

function addCountryFact(label, value, statusText, statusType) {
  let fact = document.createElement("div");
  fact.className = "rounded-2xl border border-white/10 bg-white/5 p-4";

  let factName = document.createElement("p");
  factName.className = "text-xs text-slate-400";
  factName.textContent = label;

  let factValue = document.createElement("p");
  factValue.className = "mt-2 break-words text-sm font-bold";
  factValue.textContent = value || "N/A";

  if (statusType === "good") {
    factValue.classList.add("text-yellow-700", "dark:text-yellow-300");
  } else if (statusType === "bad") {
    factValue.classList.add("text-yellow-300", "dark:text-yellow-300");
  }

  fact.appendChild(factName);
  fact.appendChild(factValue);

  if (statusText) {
    let statusRow = document.createElement("p");
    let statusIcon = document.createElement("i");
    statusRow.className =
      "mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold";

    if (statusType === "good") {
      statusRow.classList.add(
        "bg-yellow-100",
        "text-yellow-900",
        "dark:bg-yellow-400/15",
        "dark:text-yellow-200",
      );
      statusIcon.className = "fa-solid fa-circle-check";
    } else if (statusType === "bad") {
      statusRow.classList.add(
        "bg-yellow-100",
        "text-yellow-900",
        "dark:bg-yellow-400/15",
        "dark:text-yellow-200",
      );
      statusIcon.className = "fa-solid fa-circle-xmark";
    } else {
      statusRow.classList.add(
        "bg-slate-100",
        "text-slate-600",
        "dark:bg-white/10",
        "dark:text-slate-300",
      );
      statusIcon.className = "fa-solid fa-minus";
    }

    let statusLabel = document.createElement("span");
    statusLabel.textContent = statusText;
    statusRow.appendChild(statusIcon);
    statusRow.appendChild(statusLabel);
    fact.appendChild(statusRow);
  }

  return fact;
}

function getNames(list) {
  let names = [];

  if (!list) {
    return "N/A";
  }

  for (let i = 0; i < list.length; i++) {
    if (typeof list[i] === "string") {
      names.push(list[i]);
    } else if (list[i].name) {
      names.push(list[i].name);
    }
  }

  if (names.length === 0) {
    return "N/A";
  }

  return names.join(", ");
}

function showCountryDetails(countryCode) {
  let country = findCountry(countryCode);

  if (!country) {
    return;
  }

  let detailsDialog = document.querySelector("#details-dialog");
  let detailsContent = document.querySelector("#details-content");
  detailsContent.innerHTML = "";
  document.querySelector("#details-title").textContent = country.name;

  let flagImage = document.createElement("img");
  flagImage.className =
    "mb-5 h-48 w-full rounded-2xl bg-slate-900 object-contain p-4";
  if (country.flags) {
    flagImage.src = country.flags.svg || country.flags.png || "";
  }
  flagImage.alt = "Flag of " + country.name;
  detailsContent.appendChild(flagImage);

  let countryFacts = document.createElement("div");
  countryFacts.className = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

  countryFacts.appendChild(addCountryFact("Capital", country.capital));
  countryFacts.appendChild(addCountryFact("Region", country.region));
  countryFacts.appendChild(addCountryFact("Subregion", country.subregion));
  countryFacts.appendChild(
    addCountryFact("Population", formatNumber(country.population)),
  );
  if (country.area === null || country.area === undefined) {
    countryFacts.appendChild(addCountryFact("Area", "N/A"));
  } else {
    countryFacts.appendChild(
      addCountryFact("Area", formatNumber(country.area) + " km²"),
    );
  }
  countryFacts.appendChild(
    addCountryFact("Currencies", getNames(country.currencies)),
  );
  countryFacts.appendChild(
    addCountryFact("Languages", getNames(country.languages)),
  );
  countryFacts.appendChild(addCountryFact("Country code", country.code));
  detailsContent.appendChild(countryFacts);

  let borderHeading = document.createElement("h3");
  borderHeading.className = "mb-3 mt-6 font-bold";
  borderHeading.textContent = "Border Countries";
  detailsContent.appendChild(borderHeading);

  let borderList = document.createElement("div");
  borderList.className = "flex flex-wrap gap-2";

  if (!country.borders || country.borders.length === 0) {
    borderList.textContent = "No border countries listed.";
  } else {
    for (let i = 0; i < country.borders.length; i++) {
      let borderCountry = findCountry(country.borders[i]);

      if (borderCountry) {
        let borderButton = document.createElement("button");
        borderButton.type = "button";
        borderButton.className =
          "rounded-full border border-yellow-300/40 bg-yellow-300/10 px-4 py-2 text-sm text-yellow-700 dark:text-yellow-200";
        borderButton.textContent = borderCountry.name;
        borderButton.addEventListener("click", function () {
          showCountryDetails(borderCountry.code);
        });
        borderList.appendChild(borderButton);
      }
    }
  }

  detailsContent.appendChild(borderList);

  let mapLink = document.createElement("a");
  mapLink.className =
    "mt-6 inline-flex rounded-full bg-yellow-400 px-5 py-3 font-bold text-slate-950";
  mapLink.textContent = "Open in Google Maps";
  mapLink.href =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(country.name);
  mapLink.target = "_blank";
  mapLink.rel = "noopener noreferrer";
  detailsContent.appendChild(mapLink);

  if (!detailsDialog.open) {
    detailsDialog.showModal();
  }
}

function openComparison() {
  let firstMenu = document.querySelector("#compare-first");
  let secondMenu = document.querySelector("#compare-second");
  firstMenu.innerHTML = "";
  secondMenu.innerHTML = "";
  let savedList = [];

  for (let i = 0; i < countries.length; i++) {
    if (savedCountries.indexOf(countries[i].code) !== -1) {
      savedList.push(countries[i]);
    }
  }

  if (savedList.length < 2) {
    return;
  }

  for (let i = 0; i < savedList.length; i++) {
    let firstOption = document.createElement("option");
    firstOption.value = savedList[i].code;
    firstOption.textContent = savedList[i].name;
    firstMenu.appendChild(firstOption);

    let secondOption = document.createElement("option");
    secondOption.value = savedList[i].code;
    secondOption.textContent = savedList[i].name;
    secondMenu.appendChild(secondOption);
  }

  secondMenu.selectedIndex = 1;
  showComparison();
  document.querySelector("#compare-dialog").showModal();
}

function showComparison() {
  let firstCode = document.querySelector("#compare-first").value;
  let secondCode = document.querySelector("#compare-second").value;
  let firstCountry = findCountry(firstCode);
  let secondCountry = findCountry(secondCode);
  let compareContent = document.querySelector("#compare-content");
  compareContent.innerHTML = "";

  if (!firstCountry || !secondCountry) {
    return;
  }

  if (firstCode === secondCode) {
    compareContent.textContent = "Choose two different countries.";
    return;
  }

  addCompareCountry(firstCountry, secondCountry, compareContent);
  addCompareCountry(secondCountry, firstCountry, compareContent);
}

function addCompareCountry(country, otherCountry, compareContent) {
  let column = document.createElement("div");
  column.className = "space-y-3";

  let flagImage = document.createElement("img");
  flagImage.className =
    "h-32 w-full rounded-2xl bg-slate-950 object-contain p-3";
  if (country.flags) {
    flagImage.src = country.flags.svg || country.flags.png || "";
  }
  flagImage.alt = "Flag of " + country.name;
  column.appendChild(flagImage);

  let heading = document.createElement("h3");
  heading.className = "text-center text-xl font-bold";
  heading.textContent = country.name;
  column.appendChild(heading);

  column.appendChild(addCountryFact("Capital", country.capital));
  column.appendChild(addCountryFact("Region", country.region));
  let populationStatus = "Same population";
  let populationType = "same";

  if (
    country.population === null ||
    country.population === undefined ||
    otherCountry.population === null ||
    otherCountry.population === undefined
  ) {
    populationStatus = "Population unavailable";
  } else if (country.population > otherCountry.population) {
    populationStatus = "Higher population";
    populationType = "bad";
  } else if (country.population < otherCountry.population) {
    populationStatus = "Lower population";
    populationType = "good";
  }

  column.appendChild(
    addCountryFact(
      "Population",
      formatNumber(country.population),
      populationStatus,
      populationType,
    ),
  );

  let areaStatus = "Same area";
  let areaType = "same";

  if (
    country.area === null ||
    country.area === undefined ||
    otherCountry.area === null ||
    otherCountry.area === undefined
  ) {
    areaStatus = "Area unavailable";
  } else if (country.area > otherCountry.area) {
    areaStatus = "Larger area";
    areaType = "good";
  } else if (country.area < otherCountry.area) {
    areaStatus = "Smaller area";
    areaType = "bad";
  }

  if (country.area === null || country.area === undefined) {
    column.appendChild(addCountryFact("Area", "N/A", areaStatus, areaType));
  } else {
    column.appendChild(
      addCountryFact(
        "Area",
        formatNumber(country.area) + " km²",
        areaStatus,
        areaType,
      ),
    );
  }

  compareContent.appendChild(column);
}

function setTheme() {
  document.documentElement.classList.toggle("dark", darkMode);
  document.querySelector('meta[name="theme-color"]').content = darkMode
    ? "#000000"
    : "#ffffff";
  document
    .querySelector("#theme-toggle")
    .setAttribute("aria-pressed", darkMode);
  document
    .querySelector("#mobile-theme-toggle")
    .setAttribute("aria-pressed", darkMode);

  if (darkMode) {
    document.querySelector("#theme-label").textContent = "Light Mode";
    document.querySelector("#theme-icon").className = "fa-regular fa-sun mr-2";
    document
      .querySelector("#mobile-theme-toggle")
      .setAttribute("aria-label", "Switch to light mode");
    document.querySelector("#mobile-theme-toggle").title =
      "Switch to light mode";
    document.querySelector("#mobile-theme-icon").className = "fa-solid fa-sun";
  } else {
    document.querySelector("#theme-label").textContent = "Dark Mode";
    document.querySelector("#theme-icon").className = "fa-regular fa-moon mr-2";
    document
      .querySelector("#mobile-theme-toggle")
      .setAttribute("aria-label", "Switch to dark mode");
    document.querySelector("#mobile-theme-toggle").title =
      "Switch to dark mode";
    document.querySelector("#mobile-theme-icon").className = "fa-solid fa-moon";
  }

  try {
    localStorage.setItem("worldExplorerTheme", darkMode ? "dark" : "light");
  } catch (error) {
    console.log("Could not save the theme.");
  }
}

document
  .querySelector("#refresh-button")
  .addEventListener("click", loadCountries);
document
  .querySelector("#view-saved")
  .addEventListener("click", showSavedCountries);
document
  .querySelector("#hero-saved")
  .addEventListener("click", showSavedCountries);
document.querySelector("#view-all").addEventListener("click", showAllCountries);
document
  .querySelector("#explore-countries")
  .addEventListener("click", showAllCountries);
document
  .querySelector("#compare-open")
  .addEventListener("click", openComparison);
document
  .querySelector("#mobile-view-saved")
  .addEventListener("click", showSavedCountries);
document
  .querySelector("#mobile-view-all")
  .addEventListener("click", showAllCountries);
document
  .querySelector("#mobile-compare-open")
  .addEventListener("click", openComparison);
document
  .querySelector("#theme-toggle")
  .addEventListener("click", function (event) {
    event.preventDefault();
    darkMode = !darkMode;
    setTheme();
  });
document
  .querySelector("#mobile-theme-toggle")
  .addEventListener("click", function () {
    darkMode = !darkMode;
    setTheme();
  });
document
  .querySelector("#country-search")
  .addEventListener("input", showCountries);
document
  .querySelector("#region-filter")
  .addEventListener("change", showCountries);
document
  .querySelector("#sort-select")
  .addEventListener("change", showCountries);
document
  .querySelector("#compare-first")
  .addEventListener("change", showComparison);
document
  .querySelector("#compare-second")
  .addEventListener("change", showComparison);
document.querySelector("#clear-search").addEventListener("click", function () {
  document.querySelector("#country-search").value = "";
  showCountries();
});
document.querySelector("#reset-filters").addEventListener("click", function () {
  showAllCountries();
});
document.querySelector("#details-close").addEventListener("click", function () {
  document.querySelector("#details-dialog").close();
});
document.querySelector("#compare-close").addEventListener("click", function () {
  document.querySelector("#compare-dialog").close();
});
// These listeners connect page controls to the functions above.

// 26. Start the page with its saved settings and country data.
loadSavedCountries();

try {
  darkMode = localStorage.getItem("worldExplorerTheme") !== "light";
} catch (error) {
  darkMode = true;
}

setTheme();
loadCountries();
