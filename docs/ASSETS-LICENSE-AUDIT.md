# Kiểm tra bản quyền tài nguyên (tự sinh bởi tools/license-audit.mjs)

## 1. Tài nguyên đã có giấy phép (1 mục)
- `core/characters/mannequin/`: CC0 1.0 - Quaternius - Universal Animation Library [Standard] (1 file)

## 2. Tài nguyên CHƯA có giấy phép trong licenses.json (20 file)
- `art/ma-dao.webp`: 1 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `logo.png`: 1 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/angkor`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/cargoship`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/factory`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/hoian`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/iceland`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/nhatrang`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/saigon`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/sapa`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế
- `maps/packs/subway`: 2 file - cần xác định nguồn gốc và giấy phép hoặc thay thế

## 3. Tên/nhãn hiệu cần xử lý trong mã và tài liệu
- **Nhãn hiệu Counter-Strike (Valve)** (4 file): CHANGELOG.md ("Counter-Terrorist"), client/src/gfx/guns.js ("Counter-Strike"), docs/MANSION-CLASSIC-LAYOUT-UPDATE.md ("counterstrike"), docs/MANSION-SOURCE-REFERENCE.md ("counterterrorist")
- **Tên bản đồ gốc của Valve (cs_/de_/as_)** (12 file): CHANGELOG.md ("cs_st_mansion"), client/assets/maps/mansion.json ("cs_mansion"), client/assets/skins/arctic-ops.json ("cs_crest"), client/assets/skins/classic-cs.json ("cs_crest"), client/assets/skins/ct-woodland-cz.json ("cs_crest"), client/assets/skins/jungle-tiger.json ("cs_crest"), ...
- **Tên súng/nhãn hiệu nhà sản xuất** (8 file): client/src/gfx/guns.js ("Desert Eagle"), client/src/offline/offlineHost.js ("AK-47"), client/src/ui/guide.js ("AK-47"), client/src/weapons/weapons.js ("AK-47"), docs/03-vu-khi-moi-va-xuyen-tuong.md ("Desert Eagle"), docs/05-am-thanh.md ("Desert Eagle"), ...

## 4. Bản đồ bị loại khỏi bản thương mại (HACHIHI_COMMERCIAL=1)
- `mansion`: Tái dựng bản đồ cs_mansion của Valve (tác phẩm phái sinh) - không được bán khi chưa thay bằng thiết kế gốc.
