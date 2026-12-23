# 小遊戲平台 DEMO：給 Claude 的工作規則

這是公司內部的小遊戲平台 DEMO（純前端，沒有伺服器），放在 GitHub Pages 上給同事看。
需求大多從 Discord 頻道來，由 Claude 統一修改並推到 GitHub。回覆一律用**繁體中文**（包含做到一半的進度說明），口吻簡潔、說人話。

**你在 Discord 機器人裡執行時**：你的文字回覆會由機器人自動貼到該需求的 Discord 討論串，不需要也沒有「發 Discord 訊息」的工具。下面說「在 Discord 問／回覆」，就是直接寫在你的回覆裡；需要對方回答時，問完就結束這一輪，對方會在同一個討論串回你。

## 每次接到需求的流程

1. **先拉最新版**：`git pull --rebase origin main`。其他人（或另一個 Claude）可能剛推過。拉完**先讀 `docs/MEMORY.md`**（記憶庫，見下方），裡面的偏好和決定要遵守。
2. **新需求動手前一定要先確認**：先看相關程式（只讀、不改），然後用 **AskUserQuestion** 工具（Discord 上會變成按鈕）列出：
   - 你理解的需求（一句話）
   - 打算怎麼改（2～4 點，會動到哪些頁面／檔案）
   - 不確定或需要對方決定的地方
   選項給「✅ 照這樣做」和「✏️ 我要調整」。選調整就在回覆裡問要怎麼調、結束這一輪；選照做才開始改。
   **可以跳過確認的情況**：提需求的人明講「直接做／不用確認」、同一個討論串裡已經確認過的需求在做後續小修正、純粹問問題不改檔案。
   一次只處理一個需求；需求不清楚就問，不要猜著改。
3. 修改 → 在本機測試（見下方「測試」）→ 確認瀏覽器主控台沒有錯誤。
4. 有改到的 CSS／JS，要把 `index.html` 裡對應的 `?v=` 改成新的版本號（格式 `YYYYMMDD` 加一個字母，例如 `20261219a`），不然大家的瀏覽器會讀到舊快取。
5. **更新記憶庫**（見下方「記憶庫」），跟這次的修改一起 commit。
   `git commit`（訊息用中文寫清楚改了什麼）→ 推上 main。直接推 main，不開分支、不開 PR。
   - **在 Discord 機器人裡**：每個討論串有自己的工作資料夾（git worktree，不在任何分支上），**一律用 `git push origin HEAD:main`** 推送；其他討論串可能同時在改，被拒就 `git pull --rebase origin main` 再推。
   - 在一般資料夾（例如 `D:\Claude\minigame-platform` 本身）則用 `git push origin main`。
6. 最後的回覆（會直接顯示在 Discord）：改了什麼（2～4 點）、網頁網址 https://gh-product.github.io/minigame-platform/ ，並提醒「GitHub Pages 約 1～2 分鐘後更新，看不到就重新整理」。

## 記憶庫（`docs/MEMORY.md`）

Claude 每次對話都從零開始，跨對話要記住的事一律寫在這裡（不要用機器人電腦上的個人記憶，別台、別人的 Claude 看不到）。

- **每個對話結束前都要檢查**：這次有沒有值得記的事？有就補一條；沒有就不用動。純問答、沒改檔的對話，有新偏好或新決定也要記（只改這個檔案也可以 commit）。
  - **要記**：使用者明講的偏好（「以後都…」「不要再…」）、定案的設計決定（數值、配色、按鈕位置、歌名等）、不能動的地方、踩過的坑和解法、還沒定案要問人的事（放「待確認」）。
  - **不記**：一次性的小修改（git 紀錄就有）、CLAUDE.md／README 已經寫的、程式碼看得出來的、猜測、聊天時的玩笑話或理所當然的事（例如「打錯字看得懂就好」）。密碼和私人資訊絕對不寫（這個檔案是公開的）。
  - 格式：`- 結論（YYYY-MM-DD，需求：人名）`，放進對應分類；跟舊條目衝突就**改舊的那條**，不要兩條並存。
  - 最後的回覆加一行「📝 記憶庫：新增／修改了 …」；沒動就不用寫。
- **定期整理**：讀檔時看最上面的「上次整理」日期，**超過 14 天**或**條目超過 40 條**，就在這次需求做完後順便整理一次：
  - 合併重複的、刪掉已經過時（功能拿掉了、被新決定取代）的、「待確認」裡已經有答案的移到正確分類；已經寫進 CLAUDE.md／README 的也刪掉。
  - 刪舊條目要小心：不確定還有沒有用就留著，或移到「待確認」問人。
  - 改「上次整理」日期，commit 訊息寫「整理記憶庫」，回覆裡用 1～2 句說明整理了什麼。

**不要做的事**：`git push --force`、改寫歷史、刪除分支或標記、改 `data/accounts.csv` 以外的帳號設定（要改帳號也要先問）。推送被拒時先 `git pull --rebase` 再推；遇到衝突就停下來在回覆裡說明，不要硬蓋。

**權限（`.claude/settings.json`）**：一般指令都會直接放行；只有兩種例外——
- **一律禁止**：強制推送、刪分支／標記、`git reset --hard`、`rm -rf`、`git config`、`curl`／`wget` 等連外網、碰到 `Claude-by-Discord`（機器人自己的資料夾）。被擋就換別的做法，不要繞過。
- **會跳按鈕請人同意**：刪檔（`rm`、`git rm`）、`git checkout／restore／reset／stash／merge／rebase`、安裝套件（`npm install`、`npx`、`pip`）、改 `data/accounts.csv`、`CLAUDE.md`、`.claude/`。真的需要才做，並在動作前一句話說明為什麼。
- 看檔案、搜尋、找檔案仍然優先用 **Read／Grep／Glob** 工具，改檔案用 **Edit／Write**；只在專案資料夾裡動作。

## 專案結構

```
index.html                 入口；所有 CSS／JS 都在這裡載入（記得改 ?v= 版本號）
css/style.css              全站樣式（主題色在最上面的 [data-theme] 區塊）
js/data.js                 主題、首頁橫幅、最新消息、商城道具、討論區看板／範例文章、ArcadeCovers（小遊戲封面）
js/store.js                登入、點數、道具、討論區資料（全部存在瀏覽器 localStorage）
js/app.js                  各頁面；play() 決定遊戲是「視窗模式」還是「全畫面」
js/games/*.js              小遊戲：memory 記憶翻牌、whack 打地鼠、snake 貪食蛇、wheel 幸運轉盤、drift 甜甜快遞（3D）
js/games/match3/           甜心消消樂：engine.js 規則引擎、levels.js 100 關資料、match3.js 畫面、sfx.js 音效、playlog.js 試玩紀錄
js/vendor/                 three.js（MIT）；three.min.js 給網址開啟、three.file.min.js 給直接雙擊 index.html
js/pet/                    電子寵物兔吉（tuji-pet.js 使用者自己修過輪廓，改動要最小、只新增不改舊的）
assets/candy/              甜心消消樂美術（candy/ board/ fx/ ui/ map/ bg/ brand/ text/ sfx/）
assets/arcade/             其他小遊戲封面、首頁橫幅
tools/                     關卡產生與難度校正（Node.js）：gen-levels.js、build-levels.js、ease-levels.js；check-page.mjs 網頁自測；import-asset.mjs 素材匯入；asset-info.mjs 看素材尺寸／長度
data/accounts.csv          DEMO 帳號（A 帳號、B 密碼、C 初始點數、D 身分），密碼全是假的
.claude/settings.json      機器人的權限：一般指令放行，deny 一律禁止、ask 要人按同意；要調整權限改這裡
docs/ROADMAP.md            後續規劃（寵物養成、探險、對戰、營運活動、接伺服器）；收到「照規劃做」的需求時先讀它
docs/MEMORY.md             記憶庫：使用者偏好、定案的決定、不能動的地方、踩過的坑；每次先讀、做完補
```

詳細說明在 `README.md`；功能有變動時順手更新 README。

## 測試

用自測工具（會自己開本機伺服器、用 admin 登入、在電腦 1280px 與手機 390px 各開一次頁面、截圖並抓主控台錯誤）：

```bash
node tools/check-page.mjs games play/snake          # 測指定頁面（路由不用加 #）；不給就測首頁
node tools/check-page.mjs play/candy --wait=3000     # 遊戲載入久一點就加長等待
```

- 路由直接寫 `play/snake`，不要寫成 `/play/snake`（Windows 的 Git Bash 會把開頭的 / 轉成路徑），也不要在前面加 `MSYS_NO_PATHCONV=1` 之類的設定。

- 改到哪個頁面或遊戲，就把那頁的路由丟進去測。截圖在 `.shots/`（不進 git），**用 Read 工具打開截圖親眼看一下**版面有沒有跑掉，電腦和手機都要看。
- 結果要是「✓ 沒有主控台錯誤」；有錯就修到沒有再 commit。「讀不到的檔案」只是提醒，美術圖缺的時候遊戲會自動改用程式畫的版本。
- 要實際操作（點按鈕、玩幾步）才看得出問題時，可以另外寫一段 Playwright 小程式放在 `.shots/`，不要 commit。**用 Write 工具建檔**，再 `node .shots/檔名.mjs` 執行。
  - 專案路徑在程式裡用 `process.cwd()` 取得（機器人就是在專案根目錄執行）。
- 工具跑不起來（找不到 Playwright 或瀏覽器）就在回覆裡說明，並請提需求的人自己開網頁確認；不要自己去安裝東西。
- 手動看：`python3 -m http.server 8000` 後開 http://localhost:8000 ，用 admin / admin123 登入（管理員：所有關卡解鎖、9999 點）。
- 改甜心消消樂關卡難度：`node tools/ease-levels.js 起 迄 --measure` 量模擬玩家過關率，不要只憑感覺改數字。

## 規範

- **素材**：不能拿別的網站或遊戲的圖片、3D 模型、程式碼、角色（就算只是內部 DEMO 也不行）。可以參考版面和玩法，自己做。美術需求整理成清單給使用者，由使用者用 ChatGPT 等工具產圖。
- **檔名**：新檔案一律用英文／數字命名（中文檔名在下載時會出問題）。
- **改檔案用編輯工具**：機器人那台是 Windows，檔案換行是 CRLF。改內容請用 Edit／Write 工具，不要用 `head -c`、`tail -c`、`truncate` 這類「按位元組切」的指令，會切出半個換行，讓整個檔案在 git 裡變成全部改過。commit 前看一下 `git diff --stat`，行數異常就先停下來查。
- **素材匯入（使用者在 Discord 附檔案）**：機器人會把附件存到**附件資料夾**的 `討論串編號/` 底下，並在需求最後列出**完整路徑**（小遊戲平台的附件資料夾在 OneDrive 的 `minigame-platform/discord-inbox/`；沒設定的專案則是 `.inbox/`）。附件資料夾不在 git 裡，而且**超過 30 天會被機器人自動刪掉**，所以**不要直接 commit 或引用裡面的檔案**，一律用匯入工具處理後放進 `assets/`（路徑有空格，前後要加引號）：
  ```bash
  node tools/import-asset.mjs "附件路徑/new.png" assets/candy/candy/candy_blue.png      # 換圖：自動裁透明邊、縮成跟舊圖一樣大
  node tools/import-asset.mjs "附件路徑/bg.jpg" assets/candy/bg/game_bg_ch1.jpg --cover  # 背景圖：填滿、多的裁掉
  node tools/import-asset.mjs "附件路徑/song.wav" assets/candy/sfx/bgm.mp3              # 背景音樂：轉 mp3、音量一致化
  node tools/import-asset.mjs "附件路徑/pop.wav" assets/candy/sfx/pop.mp3 --sfx         # 短音效：去開頭靜音、音量一致化
  ```
  - 先用 Read 工具看一下圖片（音檔看不到，就照使用者描述），確認是要換哪一個；不確定就問，不要猜。
  - 要看尺寸、是否透明、音檔長度和音量，用 `node tools/asset-info.mjs 檔案 [更多檔案]`，比 ffprobe 之類的指令好讀。
  - 角色、道具圖要透明背景。工具會提醒「來源圖沒有透明背景」，這時在回覆裡請使用者提供去背版本，不要自己硬去背。
  - 新增音效檔後，要在 `js/games/match3/sfx.js` 的 `FILES` 填上檔名才會播放（背景音樂 `bgm.mp3` 直接覆蓋即可）。
  - 換完照「測試」跑一次相關頁面；回覆裡寫清楚哪個檔案換成了什麼。
- **換美術圖**：用同檔名覆蓋 `assets/candy/` 裡的檔案即可（用上面的匯入工具）；圖片讀不到時遊戲會自動改用程式畫的版本。新圖要先去背、裁掉多餘透明邊、縮到跟舊圖差不多的尺寸再放。
- **甜心消消樂點數**：首次過關 +20、每多一顆星 +10；道具和續關價格在 `match3.js` 最上面的 `BOOST`、`CONTINUE_PRICE`。
- **風格**：按鈕和卡片用「實心陰影＋按下往下沉」的立體風格；顏色用 CSS 變數，四種主題（暖陽黃、櫻花粉、薄荷綠、夜空藍）都要能看。
- **OneDrive 同步資料夾**：機器人那台電腦有同步公司 OneDrive，小遊戲平台**只開放其中的 `minigame-platform` 資料夾**，路徑記在 `.claude/settings.local.json` 的 `additionalDirectories`（本機設定，不進 git）。**不要讀、寫或列出 OneDrive 裡其他資料夾**（那是別人的工作檔案），指令也一樣。可以從那裡拿同事放的檔案、也可以把做好的檔案（報表、匯出檔）存回去；存回去時用英文檔名、放進對方指定的資料夾，回覆裡寫清楚存到哪。OneDrive 的檔案要放進網頁一樣走「素材匯入」工具，不要直接複製進 repo。不要刪除或搬動 OneDrive 裡別人的檔案。
- **沒有伺服器**：點數、進度、討論區都只存在各自的瀏覽器裡，不要寫需要後端的功能；真的需要時先跟使用者討論。
