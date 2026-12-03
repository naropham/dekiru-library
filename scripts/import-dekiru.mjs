/**
 * Script khung để đọc & chuẩn hóa dữ liệu từ 3 nguồn tài liệu Dekiru:
 *   1. Giáo trình chính (giao-trinh.*)
 *   2. Quyển từ vựng tổng hợp (tu-vung.*)
 *   3. Tài liệu Kanji ánh xạ theo từng bài (kanji.*)
 *
 * Cách chạy sau khi đã chép 3 file vào data_sources/01-so-cap/:
 *   node scripts/import-dekiru.mjs 01-so-cap
 */

import fs from "node:fs";
import path from "node:path";

const targetBook = process.argv[2] || "01-so-cap";
const sourceDir = path.join(process.cwd(), "data_sources", targetBook);

console.log(`=== Dekiru 3D Content Importer ===`);
console.log(`Đang quét thư mục nguồn: ${sourceDir}`);

if (!fs.existsSync(sourceDir)) {
  console.error(`Không tìm thấy thư mục: ${sourceDir}`);
  process.exit(1);
}

const files = fs
  .readdirSync(sourceDir)
  .filter((f) => !f.startsWith(".") && f.toLowerCase() !== "readme.md");

if (files.length === 0) {
  console.log("Chưa có file sách nào trong thư mục này.");
  console.log("Hãy chép 3 file: Giáo trình, Từ vựng tổng hợp, Kanji theo bài vào đây rồi chạy lại.");
  process.exit(0);
}

console.log(`Tìm thấy ${files.length} tệp tài liệu đầu vào:`);
for (const file of files) {
  const stat = fs.statSync(path.join(sourceDir, file));
  const mb = (stat.size / (1024 * 1024)).toFixed(2);
  console.log(` - ${file} (${mb} MB)`);
}

console.log(
  "\nSẵn sàng trích xuất! Báo lại cho Antigravity sau khi bạn đã đặt đủ 3 file để tôi tự động bóc tách chính xác theo định dạng (PDF/DOCX/XLSX) thành 15 bài hoàn chỉnh."
);
