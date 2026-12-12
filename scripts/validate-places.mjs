// data/places.json 자동 검사 스크립트 (Node 18 이상, 설치할 패키지 없음)
// 실행: node scripts/validate-places.mjs [검사할 파일]   (기본값 data/places.json)
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";

const file = process.argv[2] || "data/places.json";
const repoRoot = process.cwd();
const errors = [];
const isBlank = (v) => typeof v !== "string" || v.trim() === "";

// 1) JSON 형식 검사
let data;
try {
  data = JSON.parse(readFileSync(file, "utf8"));
} catch (e) {
  console.error(`❌ ${file} 를 JSON 으로 읽을 수 없습니다: ${e.message}`);
  process.exit(1);
}
if (!data || !Array.isArray(data.places)) {
  console.error(`❌ ${file} 에 places 배열이 없습니다.`);
  process.exit(1);
}

// 이미지 주소가 실제로 이미지로 열리는지 확인
async function checkRemoteImage(url) {
  const tryOnce = async (method) => {
    const res = await fetch(url, {
      method,
      redirect: "follow",
      headers: { "User-Agent": "image-link-checker" },
      signal: AbortSignal.timeout(15000),
    });
    const type = (res.headers.get("content-type") || "").toLowerCase();
    if (method === "GET") res.body?.cancel().catch(() => {});
    return { ok: res.ok, status: res.status, type };
  };
  try {
    let r = await tryOnce("HEAD");
    // HEAD 를 막는 서버가 있어서, 실패하면 GET 으로 한 번 더 봅니다.
    if (!r.ok || !r.type.startsWith("image/")) r = await tryOnce("GET");
    if (!r.ok) return `주소가 열리지 않습니다 (HTTP ${r.status})`;
    if (!r.type.startsWith("image/")) return `이미지가 아닙니다 (content-type: ${r.type || "없음"})`;
    return null;
  } catch (e) {
    return `주소에 연결할 수 없습니다 (${e.cause?.code || e.name})`;
  }
}

// 로컬 그림 파일: images/ 아래에 있고 저장소에 실제로 있어야 함
function checkLocalImage(path) {
  const clean = path.replace(/^\.\//, "").replace(/^\.\.\//, "");
  if (!/(^|\/)images\//.test(clean)) return `로컬 그림은 images/ 폴더 아래에 있어야 합니다`;
  if (!/\.(svg|png|jpe?g|webp|gif)$/i.test(clean)) return `그림 파일 확장자가 아닙니다`;
  // 앱(weekend-app/index.html)과 저장소 루트 기준 둘 다 찾아봅니다.
  const candidates = [
    resolve(repoRoot, clean),
    resolve(repoRoot, "weekend-app", path),
    resolve(dirname(resolve(file)), path),
  ];
  return candidates.some((p) => existsSync(p)) ? null : `저장소에 파일이 없습니다`;
}

const tasks = data.places.map(async (p, i) => {
  const label = `places[${i}]${p && p.name ? ` (${p.name})` : ""}`;
  if (!p || typeof p !== "object") return errors.push(`${label}: 장소가 객체가 아닙니다`);

  // 2) 필수 필드
  for (const key of ["region", "name", "desc"]) {
    if (!(key in p)) errors.push(`${label}: ${key} 가 없습니다`);
    else if (isBlank(p[key])) errors.push(`${label}: ${key} 가 비어 있습니다`);
  }

  // 3) indoor 는 있을 때만 true/false 인지 확인
  if ("indoor" in p && typeof p.indoor !== "boolean")
    errors.push(`${label}: indoor 는 true 나 false 여야 합니다 (지금 값: ${JSON.stringify(p.indoor)})`);

  // 4) image 는 있을 때만 확인
  if ("image" in p) {
    if (isBlank(p.image)) return errors.push(`${label}: image 가 비어 있습니다`);
    const problem = /^https?:\/\//i.test(p.image)
      ? await checkRemoteImage(p.image)
      : checkLocalImage(p.image);
    if (problem) errors.push(`${label}: image ${problem} → ${p.image}`);
  }
});
await Promise.all(tasks);

const withImage = data.places.filter((p) => p && "image" in p).length;
const withIndoor = data.places.filter((p) => p && "indoor" in p).length;
console.log(`검사한 장소 ${data.places.length}곳 (indoor 있음 ${withIndoor}곳, image 있음 ${withImage}곳)`);
if (errors.length) {
  console.error(`\n❌ 문제 ${errors.length}건:`);
  for (const e of errors) console.error(" - " + e);
  process.exit(1);
}
console.log("✅ 모든 검사를 통과했습니다.");
