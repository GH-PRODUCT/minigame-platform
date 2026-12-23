# 專案記憶庫

給 Claude 看的「之前講好的事」。每次接需求前先讀，做完有新的決定就補進來。
這個檔案會公開在 GitHub 上：**不要寫密碼、私人資訊、內部機密**。

- 上次整理：2026-12-22
- 規則怎麼用：見 `CLAUDE.md` 的「記憶庫」一節

格式：`- 內容（YYYY-MM-DD，需求：人名）`。一條只講一件事，寫「結論」不寫過程。

## 使用者偏好

- 連載漫畫：使用者給的四格圖整張直接放，不要切格（2026-12-23，需求：Cynthia）
- 檔案太大、Discord 傳不上去時，請對方放到 OneDrive 共用資料夾 `minigame-platform`（就是機器人電腦同步的那個資料夾），放好後在 Discord 講子資料夾和檔名，Claude 再從本機讀取、用匯入工具處理。有人問或卡在檔案大小限制時，就貼這個連結給他：https://gamehoursm365-my.sharepoint.com/:f:/r/personal/cynthia_chou_gamehours_com/_layouts/15/onedrive.aspx?id=%2Fpersonal%2Fcynthia%5Fchou%5Fgamehours%5Fcom%2FDocuments%2Fminigame%2Dplatform&share=cgoP0aBICyL4TqvlTFeHuI9ZEgUDPrGij7Kctg7p9lJ6GBtvXQ （2026-12-23，需求：王百九；使用者同意連結公開在記憶庫）
- 音樂／音效開關統一用甜心消消樂那款圖示按鈕，放在右上角按鈕列（2026-12-21，需求：王百九）

## 已定案的設計決定

- 甜心消消樂前 20 關：只用基本操作就要能三星，新手約 90% 能拿三星；用 `tools/star-levels.js` 量。跟「15～30 步、星級 1 : 1.75 : 2.5」衝突時以這條為準（2026-12-23 確認，需求：王百九、Cynthia）
- 甜心消消樂剩 5 步以內的提醒：不要黃框，只保留數字放大縮小（2026-12-21，需求：王百九）
- 甜心消消樂關卡平衡照業界規律（只參考規律、不照抄別家關卡）：步數多半 15～30、每章開頭難／中段鬆／章末難、第 55 關後標「困難／超難」、星級約 1 : 1.75 : 2.5；用 `tools/rebalance-levels.js` 調（2026-12-23，需求：Cynthia）
- 連載（小說／漫畫）：前 2 話免費、之後每話 10 點解鎖、管理員全免；示範內容是原創職場怪談《十三樓的加班燈》＋番外四格《十三樓日常》（2026-12-23，需求：Cynthia）
- 全站要在 iPhone Safari 看起來舒適：版面要測 SE 375×667、Pro Max 430 寬、橫放 844×340；甜心消消樂橫放是「左欄分數／道具、右邊盤面」，歌名小卡縮小但保留（2026-12-23，需求：Cynthia）
- 甜心消消樂盤面維持 9×9；手機直放要盡量大：外框細、左右留白小，矮手機（高 ≤760）把分數、道具、歌名小卡縮小讓給盤面（2026-12-23，需求：Cynthia）
- 背景音樂歌名用正式名稱，不加「Loop」：《Sugar Crystal Garden》（開始畫面／地圖）、《Berry Sweet Village》（第 1 章）；作者標示「Music generated with ACE-Step AI」（2026-12-21，需求：王百九）

## 不能動／要小心的地方

- `js/pet/tuji-pet.js` 兔吉輪廓是使用者自己修的：改動要最小，只新增、不改舊的（2026-12-18 前，需求：不明）

## 踩過的坑

- 用 `head -c`／`tail -c` 這類按位元組切檔的指令，會把 CRLF 切壞，整個檔案在 git 裡變成全部改過；一律用 Edit／Write（2026-12-21）
- 素材匯入工具讀不了 PDF：先用 Node 解出 PDF 內嵌的原圖（zlib 解壓＋PNG predictor）存到 `.shots/`，再用匯入工具放進 `assets/`（2026-12-23，需求：Cynthia）
- `env(safe-area-inset-*)` 要 viewport 有 `viewport-fit=cover` 才會生效（之前沒開，寫了也沒用）；新加固定在角落的按鈕記得加上 safe-area（2026-12-23，需求：Cynthia）
- 兔吉不管螢幕多寬都要固定在「畫面」右下角（`position:fixed`）；之前 `style.css` 寬度小於 1440px 時用 `absolute!important`，蓋過 JS 的設定，兔吉就跑到頁面最底下（筆電或 Windows 縮放 125%／150% 才會遇到）。改兔吉位置要查 CSS 的 `!important`（2026-12-23，需求：王百九）
- 甜心消消樂「運送食材」關不要用中間有洞的盤面（例如 pillars、zigzag）或 6 色：食材容易卡住，加步數也救不回過關率；改成 cross／diamond 等形狀＋5 色就正常（2026-12-23，需求：Cynthia）
- 測試路由寫 `play/snake`，不要加開頭的 `/`，Git Bash 會轉成 Windows 路徑（2026-12-21）

## 待確認

（記下來但還沒定案、需要問人的事）

- 連載的封面和漫畫分鏡目前是程式畫的佔位圖，美術清單已給 Cynthia，等使用者產圖後用匯入工具換上（2026-12-23，需求：Cynthia）
