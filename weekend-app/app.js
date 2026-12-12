// 1) 데이터 파일 위치. 장소를 바꾸고 싶으면 이 JSON 파일만 고치면 돼요.
//    내 맥에서 열 때는 첫 번째 주소, 온라인 미리보기에서는 두 번째 주소로 찾아요.
const DATA_URLS = ["../data/places.json", "data/places.json"];

const regionsEl = document.getElementById("regions");
const cardsEl = document.getElementById("cards");
const statusEl = document.getElementById("status");

let places = [];
let currentRegion = ""; // 지금 보고 있는 지역
let indoorOnly = false; // '실내만' 버튼이 켜져 있는지

// '실내만' 버튼: 누를 때마다 켜짐/꺼짐이 바뀌고, 지금 지역을 다시 그려요
const indoorBtn = document.getElementById("indoor-toggle");
indoorBtn.addEventListener("click", () => {
  indoorOnly = !indoorOnly;
  indoorBtn.classList.toggle("active", indoorOnly);
  indoorBtn.setAttribute("aria-pressed", String(indoorOnly));
  if (currentRegion) showRegion(currentRegion);
});

// 2) fetch 로 JSON 파일을 읽어 와요
function loadData(i = 0) {
  return fetch(DATA_URLS[i]).then((res) => {
    if (!res.ok) throw new Error("파일을 찾지 못했어요");
    return res.json();
  }).catch((err) => {
    if (i + 1 < DATA_URLS.length) return loadData(i + 1); // 다음 주소로 다시 시도
    throw err;
  });
}

loadData()
  .then((data) => {
    places = data.places || [];
    makeRegionButtons(data.regions || []);
    if (data.regions && data.regions.length > 0) {
      showRegion(data.regions[0]); // 처음엔 첫 번째 지역을 보여 줘요
    }
  })
  .catch(() => {
    statusEl.textContent =
      "데이터를 불러오지 못했어요. 파일을 더블클릭하지 말고 미리보기 서버로 열어 주세요.";
  });

// 3) 지역 목록으로 버튼을 만들어요
function makeRegionButtons(regions) {
  regions.forEach((region) => {
    const btn = document.createElement("button");
    btn.className = "region-btn";
    btn.textContent = region;
    btn.addEventListener("click", () => showRegion(region));
    regionsEl.appendChild(btn);
  });
}

// 4) 고른 지역의 장소만 카드로 그려요
function showRegion(region) {
  currentRegion = region;
  // 지역 버튼만 골라요('실내만' 버튼의 켜짐 표시는 건드리지 않게)
  regionsEl.querySelectorAll(".region-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.textContent === region);
  });

  let list = places.filter((p) => p.region === region);
  const allCount = list.length;
  if (indoorOnly) list = list.filter((p) => p.indoor === true); // 실내 장소만 남겨요
  cardsEl.innerHTML = "";

  if (list.length === 0) {
    statusEl.textContent = "";
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent =
      indoorOnly && allCount > 0
        ? `${region}에는 아직 실내 장소가 없어요. '실내만'을 끄면 전체 ${allCount}곳을 볼 수 있어요.`
        : `${region} 장소는 아직 준비 중이에요. 조금만 기다려 주세요!`;
    cardsEl.appendChild(empty);
    return;
  }

  statusEl.textContent = indoorOnly
    ? `${region}에서 비 와도 갈 수 있는 실내 ${list.length}곳`
    : `${region}에서 갈 만한 곳 ${list.length}곳`;
  list.forEach((p) => cardsEl.appendChild(makeCard(p)));
}

// 5) 장소 하나로 카드 하나를 만들어요
function makeCard(place) {
  const card = document.createElement("article");
  card.className = "card";

  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = place.kind;

  const name = document.createElement("h2");
  name.textContent = place.name;

  const desc = document.createElement("p");
  desc.className = "desc";
  desc.textContent = place.desc;

  card.append(kind, name, desc);

  if (place.source) {
    const link = document.createElement("a");
    link.className = "source";
    link.href = place.source;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "출처 보기 ↗";
    card.appendChild(link);
  }
  return card;
}
