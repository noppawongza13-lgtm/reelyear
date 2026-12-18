import JSZip from "jszip";
import { parseLetterboxdFile } from "../src/lib/zip-parser.ts";
import { computeStats, filterEntriesByYear } from "../src/lib/stats.ts";

const zip = new JSZip();
const diary = ["Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date"];
const watched = ["Date,Name,Year,Letterboxd URI"];
const ratings = ["Date,Name,Year,Letterboxd URI,Rating"];
const stars = [5, 4.5, 4, 4, 3.5, 4.5, 3, 5, 4, ""];
for (let i = 0; i < 204; i++) {
  const m = String((i % 12) + 1).padStart(2, "0");
  const d = String((i % 27) + 1).padStart(2, "0");
  const name = i === 3 ? '"Three Colours: White"' : `Film ${i}`;
  diary.push(`2026-${m}-${d},${name},${1990 + (i % 35)},https://boxd.it/e${i},${stars[i % 10]},${i % 15 === 0 ? "Yes" : ""},,2026-${m}-${d}`);
  watched.push(`2026-${m}-${d},${name},${1990 + (i % 35)},https://boxd.it/f${i}`);
}
// a few older (2025) logs to check archive toggle
for (let i = 0; i < 81; i++) diary.push(`2025-05-01,Old ${i},2000,https://boxd.it/o${i},4,,,2025-05-01`);
zip.file("diary.csv", diary.join("\n"));
zip.file("watched.csv", watched.join("\n"));
zip.file("ratings.csv", ratings.join("\n"));
zip.file("reviews.csv", "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\n2026-02-02,Film 1,1991,https://boxd.it/r1,4.5,,สนุกมาก ดูเพลินๆ,,2026-02-02");
zip.file("likes/films.csv", "Date,Name,Year,Letterboxd URI\n2026-01-01,Film 0,1990,https://boxd.it/f0");
zip.file("profile.csv", 'Date Joined,Username,Given Name,Family Name,Email Address,Location,Website,Bio,Pronoun,Favorite Films\n2024-01-01,noppawongza11,,,x@y.z,Somewhere,,เขียนบ้างไม่เขียนบ้าง,,"https://boxd.it/f3, https://boxd.it/f7"');

const buf = await zip.generateAsync({ type: "uint8array" });
const file = new File([buf], "letterboxd-noppawongza11-export.zip");
const payload = await parseLetterboxdFile(file, 2026);
const y = filterEntriesByYear(payload.entries, 2026, "year");
const s = computeStats(y, "2026");
console.log({
  totalAll: payload.entries.length,
  total2026: s.totalFilms,
  hasFullArchive: payload.hasFullArchive,
  rewatches: s.rewatches,
  avg: s.avgRating,
  mode: s.modeRating?.label,
  buckets: s.ratingBuckets.filter((b) => b.count).map((b) => `${b.label}:${b.count}`).join(" "),
  peak: s.peakMonth?.fullLabel,
  first: s.firstFilm?.watchedDate,
  last: s.lastFilm?.watchedDate,
  reviews: s.reviewCount,
  featured: s.featuredReview?.review,
  liked: y.filter((e) => e.liked).length,
  favorites: payload.profile.favorites.map((f) => `${f.title} (${f.year})`),
  bio: payload.profile.bio,
});
