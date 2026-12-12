// 1) 데이터 파일 위치. 장소를 바꾸고 싶으면 이 JSON 파일만 고치면 돼요.
//    내 맥에서 열 때는 첫 번째 주소, 온라인 미리보기에서는 두 번째 주소로 찾아요.
const DATA_URLS = ["../data/places.json", "data/places.json"];

const regionsEl = document.getElementById("regions");
const cardsEl = document.getElementById("cards");
const statusEl = document.getElementById("status");

let places = [];
let dataUrl = ""; // 실제로 데이터를 읽어 온 주소 (images 폴더를 찾을 때 써요)

// 2) fetch 로 JSON 파일을 읽어 와요
function loadData(i = 0) {
  return fetch(DATA_URLS[i]).then((res) => {
    if (!res.ok) throw new Error("파일을 찾지 못했어요");
    dataUrl = res.url;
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
  document.querySelectorAll(".region-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.textContent === region);
  });

  const list = places.filter((p) => p.region === region);
  cardsEl.innerHTML = "";

  if (list.length === 0) {
    statusEl.textContent = "";
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = `${region} 장소는 아직 준비 중이에요. 조금만 기다려 주세요!`;
    cardsEl.appendChild(empty);
    return;
  }

  statusEl.textContent = `${region}에서 갈 만한 곳 ${list.length}곳`;
  list.forEach((p) => cardsEl.appendChild(makeCard(p)));
}

// 5) 카드 맨 위 사진을 만들어요. 사진이 없거나 깨지면 장소 이름이 적힌 자리표시를 보여 줘요
function makePhoto(place) {
  const empty = document.createElement("div");
  empty.className = "photo photo-empty";
  empty.textContent = place.name;
  empty.setAttribute("aria-hidden", "true"); // 이름은 아래 제목에서 읽어 줘요
  if (!place.image) return empty;

  const img = document.createElement("img");
  img.className = "photo";
  img.alt = place.name;
  img.loading = "lazy"; // 화면에 가까워질 때 불러와요
  img.decoding = "async";
  img.addEventListener("error", () => img.replaceWith(empty));
  // "images/..." 주소는 data 폴더의 바로 위 폴더에서 찾아요 (http 주소는 그대로)
  img.src = new URL(place.image, new URL("../", dataUrl)).href;
  return img;
}

// 6) 장소 하나로 카드 하나를 만들어요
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

  card.append(makePhoto(place), kind, name, desc);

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
