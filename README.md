# 小遊戲平台 DEMO（Mini Game Platform）

純前端、不需要伺服器的小遊戲平台內部 DEMO。可以直接放上 GitHub Pages。

## 怎麼開啟

**方法 A（建議）：用本機伺服器開**，會自動讀取 `data/accounts.csv`
```bash
cd minigame-platform
python -m http.server 8000
# 瀏覽器開 http://localhost:8000
```
（VS Code 用 Live Server 外掛也可以）

**方法 B：直接雙擊 `index.html`**
瀏覽器會擋 `file://` 讀檔，登入視窗會出現「選擇帳號清單」，選 `data/accounts.csv` 就能用（只要匯入一次）。
甜甜快遞的 3D 畫面在這種開法下會自動改讀 `js/vendor/three.file.min.js`，一樣能玩。

**方法 C：GitHub Pages**
推上 GitHub → Settings → Pages → 選 main 分支根目錄，會自動讀取 CSV。
⚠️ 公開 repo 的話，`accounts.csv` 的密碼任何人都看得到，請用 private repo 或只放測試帳號。

## 帳號清單 `data/accounts.csv`

| A 帳號 | B 密碼 | C 初始點數 | D 身分 |
|---|---|---|---|
| admin | admin123 | 9999 | admin |
| player01 | pass01 | 500 | player |

- 用 Excel 打開編輯即可，存檔時選「CSV UTF-8」。
- C、D 欄可省略（預設 0 點、player）。
- 身分填 `admin` 的帳號會多出「帳號管理」頁。

## 點數怎麼記錄

- 沒有伺服器，所以點數存在**每台電腦的瀏覽器 localStorage**。
- 第一次登入時，點數 = CSV 的初始點數；之後的增減都記在瀏覽器裡。
- 管理員可在「帳號管理」頁：
  - **匯出帳號點數 CSV**：格式和 `accounts.csv` 一樣，C 欄是目前點數 → 覆蓋原檔即可把點數「存檔」進 repo
  - **匯出點數紀錄 CSV**：每一筆加減點的明細
  - **匯出討論區 CSV**：所有文章與回覆
  - 手動調整點數、重置全部點數

## 主題色

右上角 🎨 可切換：暖陽黃（預設，參考 GAME HOURS 官網的白／米黃／橘配色）、櫻花粉、薄荷綠、夜空藍。選擇會記在瀏覽器。
新增主題：在 `css/style.css` 複製一段 `[data-theme="xxx"]` 改色票，再到 `js/data.js` 的 `Themes` 加一筆。

## 討論區

- 看板：綜合討論、遊戲攻略、活動心得、意見回饋（在 `js/data.js` 的 `Boards` 修改）
- 可發文、回覆、按讚；管理員可置頂、刪文
- 文章存在瀏覽器 localStorage，**同一台電腦**登入不同帳號可以互相看到；不同電腦之間不會同步（需要後端）
- 預設範例文章在 `js/data.js` 的 `SeedPosts`，管理頁可「重置討論區」回到範例

## 連載（小說／漫畫）

- 選單的「連載」（`#/serial`）：分「小說」「漫畫」分頁 → 作品目錄 → 閱讀頁（上一話／下一話）；首頁有「熱門連載」
- 作品資料在 `js/serials.js` 的 `Serials`：`type` 是 `novel`（`body` 用空行分段）或 `comic`（`panels` 分鏡）
- 點數：每部作品前 `free` 話免費，之後每話 `price` 點解鎖（目前前 2 話免費、每話 10 點）；管理員全部免費
- 會記住每個帳號讀到第幾話、讀過哪幾話；小說可以調字體大小
- 封面填 `cover`、漫畫分鏡填 `img` 就會改用正式圖；沒填時用程式畫的佔位封面和分鏡
- 示範作品《十三樓的加班燈》（小說，5 話）和番外四格《十三樓日常》（漫畫，3 話）都是原創
- 《職場鬼故事》（漫畫）用同事提供的四格圖，整張放在 `assets/serial/office-ghost/`（`panels` 只放一筆 `img`）

## 商城道具 × 討論區

商城道具分 4 種欄位，兌換後到「會員中心 → 我的裝扮」裝備，會顯示在討論區的發文與回覆：

| 欄位 | 道具 | 顯示位置 |
|---|---|---|
| 頭像 | 貓咪、狐狸、熊貓、星星 | 所有頭像 |
| 頭像框 | 金色光環、櫻花、流星（動態） | 頭像外框 |
| 稱號 | 翻牌大師、地鼠剋星、論壇達人 | 名字旁邊 |
| 名片背景 | 暖陽、櫻吹雪、夜空 | 文章作者名片 |

新增道具：在 `js/data.js` 的 `ShopItems` 加一筆，頭像框／稱號／名片背景要在 `css/style.css` 加對應 class（`.av.fr-xxx`、`.ttl.ti-xxx`、`.namecard.bg-xxx`）。
`SeedEquip` 是範例帳號的預設裝扮，帳號自己裝備任一道具後就會改用自己的設定。

## 電子寵物「兔吉」

畫面底部會有兔吉散步（右上角 🎨 選單可以隱藏／顯示）。

- 走走停停，會揮手、眨眼；40 秒沒互動會打瞌睡
- 點一下：跳起來、開心瞇眼、說一句話；**1.5 秒內連點 3 下會飛起來**
- 換頁時說對應的話；得到點數會冒愛心眼，兌換道具會驚訝
- 玩遊戲時會乖乖待在右下角
- 甜心消消樂 6 秒沒動作時，糖果會抖動提示，兔吉也會說話提醒「左右／上下換一下」（20 秒內最多說一次）
- 只有兔吉身體範圍可以點，不會擋到後面的按鈕

檔案：`js/pet/tuji-pet.js`（元件，改寫自原始 tuji-motion.js）、`js/pet/pet-setup.js`（台詞與平台串接）、`assets/pet/*.png`（圖片）。
台詞改 `pet-setup.js` 的 `Lines`。元件也能單獨用在其他頁面：

```html
<script src="js/pet/tuji-pet.js"></script>
<tuji-pet assets="assets/pet/" range="screen" style="position:fixed;right:20px;bottom:4px;width:130px"></tuji-pet>
<script>
  const pet = document.querySelector('tuji-pet');
  pet.say('你好！');            // 對話泡泡
  pet.emote('love', 2000);      // happy / love / surprised / sleepy
</script>
```

## 甜心消消樂（三消遊戲，100 關）

規則比照經典三消：交換相鄰糖果湊 3 個以上同色就消除，只有能消除的交換才成立。

| 特殊糖果 | 怎麼做出來 | 效果 |
|---|---|---|
| 條紋糖果 | 4 連 | 消除整列或整行（條紋方向） |
| 包裝糖果 | L 形 / T 形 | 3×3 爆炸兩次 |
| 彩虹糖 | 5 連 | 跟任一糖果交換，消除該顏色全部 |

組合技：條紋+條紋（十字）、條紋+包裝（3 列 + 3 行）、包裝+包裝（5×5 爆炸兩次）、彩虹+條紋／包裝（該色全變成特殊糖果再引爆）、彩虹+彩虹（全盤消除）。
連鎖消除分數加倍、沒有步可走自動洗牌、過關後剩餘步數變成條紋糖果全部引爆（甜蜜狂歡）。

- **關卡目標**：分數、清除果凍（1～2 層）、運送食材（櫻桃 / 榛果送到最下方）、收集訂單（指定顏色、條紋、包裝、彩虹）
- **障礙**：糖霜（1～3 層，旁邊消除會敲掉一層）、鎖鏈（消一次解鎖）、各種不規則盤面
- **5 章 100 關**，每關一～三星；進度依帳號存在瀏覽器；管理員帳號全部關卡解鎖
- **平台點數**：首次過關 +20 點，每多一顆星 +10 點（全三星合計最多 5,000 點）

檔案：

```
js/games/match3/engine.js   規則引擎（純邏輯，Node 也能跑）
js/games/match3/levels.js   100 關資料（可以直接手改步數、目標、盤面）
js/games/match3/match3.js   畫面、動畫、操作、關卡地圖
tools/gen-levels.js         關卡產生器 + 電腦玩家校正
tools/build-levels.js       把產生的關卡合併成 levels.js
```

關卡怎麼來的：產生器依難度曲線設計盤面、目標、障礙，再讓電腦玩家每關實際玩約 30 次，
依所需步數決定步數與星星門檻（電腦玩家過關率：1～10 關約 93%、11～50 關約 82%、51～100 關約 69%）。
重新產生：`node tools/gen-levels.js 1 100`，再 `node tools/build-levels.js`（需要 Node.js）。

之後用 `tools/ease-levels.js` 依「一般玩家」再放寬一次：模擬一個每步有 45% 機率不挑最佳解的玩家，
把步數加到他大多能過關，分數門檻只降不升，盤面不變。一般玩家過關率約：1～10 關 95%、11～50 關 85～90%、
51～100 關 75～85%（每 10 關的難關會再低一點）。
重跑：`node tools/ease-levels.js 1 100`（結果寫在 tools/levels-out/eased-*.json），只量過關率：`node tools/ease-levels.js 1 100 --measure`。

前 20 關再用 `tools/star-levels.js` 調成「基本操作就能三星」：模擬一個每步有 60% 機率亂挑一步的新手，
步數加到他約 95% 能過關（最多加到原本 1.6 倍、不超過 60 步），二、三星門檻降到他約 90% 能拿三星（第 11 關受盤面限制約 87%）。
重跑：`node tools/star-levels.js 1 20`（直接改 levels.js，只加步數、只降門檻），只量：`node tools/star-levels.js 1 20 --measure`，
想更寬鬆可加 `--rate=0.95`。

**2026-12-23 起改用 `tools/rebalance-levels.js` 重排（再跑一次上面的 star-levels 1 20）**：參考業界常見的平衡規律（只參考整體規律，關卡內容是自己的）：
- 步數多半 15～30（中位數 20、15 步最常見）；放不進去就縮小目標量（果凍格數、訂單數量、食材數，最後才降糖霜／鎖鏈），不靠加步數。
- 難度波浪：每章開頭 1～4 關難、8～14 關放鬆、章末 18～20 關再拉高；第 55 關以後的難關在地圖和關卡說明標「困難」（`hard: 1`）或「超難」（`hard: 2`，章首和章末那關）。
- 星級門檻：一星 : 二星 : 三星 ≈ 1 : 1.75 : 2.5（前 20 關為了新手三星會再降低）。
- 重跑：`node tools/rebalance-levels.js 1 100`（直接改 levels.js），只量過關率：`node tools/rebalance-levels.js 1 100 --measure`。

### 道具與續關（用平台點數）

| 道具 | 點數 | 說明 |
|---|---|---|
| 🍭 棒棒糖槌子 | 40 | 遊戲中使用：敲掉一顆糖果（特殊糖果會引爆），也能敲一層糖霜或鎖鏈，不算步數 |
| 🔄 自由交換 | 30 | 遊戲中使用：任兩顆相鄰糖果直接互換，不用湊成三顆，不算步數 |
| 👟 多 3 步 | 30 | 開局道具：在關卡介紹畫面勾選，按「開始」才扣點 |
| 🌈 開局彩虹糖 | 50 | 開局道具：盤面上隨機一顆變彩虹糖 |
| 🍬 開局條紋＋包裝 | 40 | 開局道具：盤面上隨機一顆條紋、一顆包裝糖果 |
| +5 步繼續 | 60／120／180 | 步數用完沒過關時可以續關，同一局越續越貴（沒步可走而結束的不能續） |

價格寫在 `js/games/match3/match3.js` 最上面的 `BOOST` 和 `CONTINUE_PRICE`，可以直接改。
試玩紀錄會記下每局加買的步數、用了幾次道具、續關幾次，方便分辨「靠道具才過」的關卡。

### 音樂與音效

- **背景音樂**：依畫面換曲子，換畫面時淡出淡入；只在甜心消消樂頁面播放，離開頁面或切換分頁會停。曲目清單在 `sfx.js` 的 `TRACKS`，哪個畫面播哪首在 `match3.js` 的 `trackFor()`。
  - 開始畫面、關卡地圖：`bgm_menu.mp3`（《Sugar Crystal Garden》，Music generated with ACE-Step AI，封面 `bgm_menu.jpg`）
  - 第 1 章（1–20 關）遊戲中：`bgm_ch1.mp3`（《Berry Sweet Village》，Music generated with ACE-Step AI，封面 `bgm_ch1.jpg`）
  - 其他關卡：原本的 `bgm.mp3`（32 秒、120 BPM 循環）
  - 有歌名的曲子會在畫面左下角顯示封面、歌名和作曲資訊。
  `bgm.mp3` 原檔由 ChatGPT 製作，放進來前已經把高頻的「喀」聲柔化、音量調低（約 -20 LUFS）。換曲子：用匯入工具放新檔案並改 `sfx.js` 的 `TRACKS`，音量改 `BGM_VOL`。
- **音效**：用瀏覽器即時合成（`js/games/match3/sfx.js`），不需要音效檔。要換成正式音效：把檔案放進 `assets/candy/sfx/`，在 `sfx.js` 的 `FILES` 填上檔名（例如 `pop: 'pop.mp3'`）。
- **開關**：地圖頁和遊戲中右上角有「🎵 音樂」「🔊 音效」兩個按鈕，可以分開關，設定會記在瀏覽器。
- 瀏覽器規定要使用者先點過畫面才能出聲，所以第一次進頁面要點一下才會開始放音樂。

### 試玩紀錄

每玩一局會記一筆（過關、失敗、中途離開、達成目標時剩幾步、失敗時目標完成幾成、花幾秒），存在這台電腦的瀏覽器裡。
管理員在「帳號管理」頁最下面可以看每關統計，並匯出「關卡統計」和「每局明細」CSV。過關率低於 40% 標紅、低於 60% 標黃。
找同事試玩時請在同一台電腦玩，或各自匯出後再合併。

### 美術圖素 `assets/candy/`

87 張圖素（糖果、盤面格子、障礙、特效、介面框、地圖、各章遊戲背景、封面橫幅、鼓勵字樣、標題字、道具圖示），
規格與檔名見美術需求文件。資料夾分類：

```
assets/candy/candy/   糖果、條紋、包裝、彩虹糖、食材
assets/candy/board/   格子、果凍、糖霜、鎖鏈、盤面外框與底
assets/candy/fx/      光束、爆炸、彩虹爆發、碎片、閃光
assets/candy/ui/      步數框、目標框、分數條、按鈕、面板、緞帶、星星、圖示、道具圖示（booster_*）
assets/candy/map/     關卡地圖背景（5 章）、節點、章節牌、路徑點
assets/candy/bg/      遊戲中背景（5 章）
assets/candy/brand/   遊戲大廳封面、首頁橫幅、標題字（logo_title）
assets/candy/text/    鼓勵字樣（讚！超讚！太神了！無敵！甜蜜狂歡！洗牌！）
```

要換圖：用同檔名直接覆蓋即可（建議維持原尺寸、透明背景）。
任何一張圖載入失敗時，遊戲會自動改用程式畫的版本，不會壞掉。

## 點數規則

| 項目 | 規則 |
|---|---|
| 記憶翻牌 | 16 步內 100 點，每多 1 步少 4 點，最低 20 點 |
| 打地鼠 | 30 秒，每打中 1 隻 3 點 |
| 貪吃蛇 | 每吃 1 個 5 點 |
| 幸運轉盤 | 每轉一次 -20 點，獎勵 0～300 點 |
| 甜心消消樂 | 首次過關 +20 點，每多一顆星 +10 點 |
| 每日簽到 | 50 點 |
| 討論區發文 | 每天前 3 篇，每篇 10 點 |
| 討論區回覆 | 每天前 5 則，每則 3 點 |
| 點數商城 | 用點數兌換頭像、頭像框、稱號、名片背景 |
| 連載解鎖 | 前 2 話免費，之後每話 -10 點 |

## 檔案結構

```
index.html          頁面骨架（頁首、登入視窗、頁尾）
css/style.css       樣式
js/data.js          主題、橫幅、最新消息、商城道具、討論區看板與範例文章（改內容改這裡）
js/serials.js       連載作品（小說／漫畫）的內容與解鎖設定
js/store.js         帳號登入、點數、道具裝扮、討論區資料、連載解鎖與閱讀進度、匯出
js/app.js           頁面：首頁 / 遊戲大廳 / 最新消息 / 討論區 / 連載 / 遊戲 / 商城 / 會員中心 / 帳號管理
js/games/*.js       各個小遊戲（match3/ 是甜心消消樂、drift.js 是甜甜快遞）
js/vendor/          three.js（甜甜快遞的 3D 畫面）
tools/              關卡產生與校正工具（Node.js）
js/pet/             電子寵物兔吉
assets/pet/         兔吉圖片
assets/candy/       甜心消消樂美術圖素
assets/arcade/      其他小遊戲的封面、首頁橫幅圖
data/accounts.csv   帳號清單
```

## 甜甜快遞（3D 甩尾小車）

按住畫面往右開、放開往左開，沿著架高的巧克力路一直跑，掉下去就結束；路上的糖果 +10 分。每 10 分換 1 點，單局最多 80 點，最佳紀錄依帳號記在瀏覽器。
電腦可以用空白鍵或右方向鍵代替按住。

3D 畫面用 [three.js](https://threejs.org/)（MIT 授權，授權文字在 `js/vendor/three-LICENSE.txt`），只打包了用到的功能，只有進這款遊戲時才會載入：
- `js/vendor/three.min.js`（約 540KB）：用網址開啟時（本機伺服器、GitHub Pages）使用。
- `js/vendor/three.file.min.js`（約 540KB）：內容相同的傳統腳本版，直接雙擊 `index.html`（`file://`）時使用，因為那種開法不能載入模組檔。
車子、路、棒棒糖和甜筒樹都是程式用方塊、圓柱、圓錐組出來的，不需要任何模型檔或圖片。

背景音樂：`assets/drift/bgm.mp3`（《Sugar Drift Grand Prix》，Music generated with ACE-Step AI），封面圖 `assets/drift/bgm_cover.jpg`。
只在甜甜快遞畫面循環播放，離開就停；左下角顯示封面、歌名和作曲資訊；右上角按鈕列（放大、關閉的左邊）的音符按鈕（跟甜心消消樂的音樂開關同款）可以關掉音樂，設定記在瀏覽器（`mgp_drift_music`）。
換曲子：用匯入工具覆蓋 `bgm.mp3`／`bgm_cover.jpg`，再改 `js/games/drift.js` 裡 `.dr-music` 的歌名文字。

## 遊戲頁

遊戲分成兩種開法：
- **視窗模式（小遊戲）**：記憶翻牌、打地鼠、貪食蛇、幸運轉盤、甜甜快遞。點下去會在目前頁面上方跳出遊戲視窗，後面的頁面變暗、不能操作。
  右上角 ⛶ 放大成全螢幕（再按 ↙ 還原），× 或 Esc 關閉，關閉後回到原本的頁面和捲動位置。開始畫面會用 `assets/arcade/` 的封面圖。
- **全畫面模式（甜心消消樂）**：蓋滿整個畫面，網站頂欄和頁尾先藏起來。左上角返回鍵在遊戲中回關卡地圖、在地圖回遊戲大廳；右上角是音樂、音效開關。

開始畫面是大標題、玩法說明和一顆會呼吸的「開始」按鈕。按鈕和卡片都是「實心陰影＋按下會往下沉」的立體風格，顏色跟著主題走。
兔吉會在遊戲裡打氣（開始、得分、失敗時說話）；手機版的對話泡泡會放在兔吉旁邊，避免擋住遊戲。
遊戲大廳和首頁的推薦遊戲是大小不一的卡片牆，甜心消消樂用 2×2 大卡片。

**iPhone／手機**：`index.html` 開了 `viewport-fit=cover`，畫面會延伸到瀏海和底部橫條下，所以固定在角落的按鈕都要加 `env(safe-area-inset-*)`（`style.css` 最後的「iPhone／手機瀏覽器適配」區塊）。
輸入框在手機上一律 16px（iPhone 小於 16px 會自動放大畫面）；遊戲中關掉長按選字和整頁回彈。貪吃蛇可以按方向鍵或在畫面上滑動。
甜心消消樂在手機橫放時改成「左邊分數／道具、右邊盤面」。可以用 iPhone SE（375×667）、iPhone 15 Pro（393×659）、Pro Max（430×739）和橫放（844×340）這幾個尺寸來檢查版面。

商城的道具可以先「試戴」，預覽戴在討論區名片上的樣子再兌換。

改版前的樣子保留在 git 標記 `v1-before-arcade`（和分支 `backup-v1-before-arcade`），要回去可以從 GitHub Desktop 切換。

## 新增一款遊戲

1. 在 `js/games/` 新增 `xxx.js`：
```js
Games.xxx = {
  id: 'xxx', name: '遊戲名稱', icon: '🎯', tags: ['new'],   // new=最新上市, hot=熱門推薦
  bg: 'linear-gradient(135deg,#333,#666)',   // 遊戲視窗的背景色，也是大廳卡片底色
  desc: '卡片上的簡介', rule: '開始畫面的規則說明',
  // 選填：cover 大廳卡片封面圖（或在 js/data.js 的 ArcadeCovers 加一筆）、logo 開始畫面標題圖、cost 每次花費點數
  //       ownBar: true 不顯示右上角的平台點數（遊戲自己有顯示時用）
  //       decorateStart(stage) 開始畫面畫好後再自訂（例如甜心消消樂的玩法說明按鈕）
  mount(stage, api) {
    // stage：遊戲畫面容器（預設是視窗模式；要改成全畫面，在 js/app.js 的 play() 調整 windowed 判斷）
    // api.setHud(html)          更新上方狀態列
    // api.react(表情, 一句話)    讓兔吉做表情說話（happy / love / surprised / sleepy / sad）
    // api.setBack(fn)           改左上角返回鍵的動作（傳 null 恢復成回遊戲大廳）
    // api.finish(說明, 點數)     結束遊戲並發點數
    // api.earn(點數, 原因) / api.spend(點數, 原因)  即時加扣點
    return () => { /* 離開頁面時清除計時器 */ };
  }
};
```
2. 在 `index.html` 的 `js/app.js` 前加一行 `<script src="js/games/xxx.js"></script>`。

## 後續規劃

寵物養成、探險、對戰、營運活動和接伺服器的規劃，見 [docs/ROADMAP.md](docs/ROADMAP.md)。

Claude 的記憶庫在 [docs/MEMORY.md](docs/MEMORY.md)，記的是使用者偏好、已定案的決定、不能動的地方和踩過的坑。Claude 每次接需求前會先讀；對話結束前會補上新的事；超過 14 天或條目超過 40 條時會順便整理。想讓 Claude 記住什麼，直接在 Discord 說「記住…」就好。

## 開發用自測工具

網頁本身不用安裝任何東西；只有想自動截圖檢查時才需要：

```bash
npm install                                # 第一次、或 package.json 有更新時
npx playwright install chromium            # 第一次才要
node tools/check-page.mjs "#/games" "#/shop" # 電腦＋手機寬度各截一張到 .shots/，並列出主控台錯誤
```

在 Discord 換素材：提需求時附上圖片或音檔（`/prompt` 的 file 欄位，或在討論串直接貼檔），說明要換哪一個，例如「把這首換成消消樂背景音樂」。機器人會把檔案存到附件資料夾（機器人電腦的 OneDrive `minigame-platform/discord-inbox/`，不進 git，超過 30 天自動刪除），Claude 再用 `tools/import-asset.mjs` 裁邊、縮圖、轉檔、調音量後放進 `assets/`：

```bash
node tools/import-asset.mjs "附件路徑/new.png" assets/candy/candy/candy_blue.png   # 縮成跟舊圖一樣大
node tools/import-asset.mjs "附件路徑/song.wav" assets/candy/sfx/bgm.mp3           # 轉 mp3、音量一致化
```

`.claude/settings.json` 是 Discord 機器人（Claude）的權限設定：一般指令直接放行；`deny` 清單（強制推送、刪分支、`rm -rf`、連外網、碰機器人資料夾等）一律禁止；`ask` 清單（刪檔、安裝套件、改帳號檔／規則檔等）會在 Discord 討論串跳出按鈕讓人同意。另外 Claude 接到新需求時，會先用按鈕確認理解與做法，確認後才動手。

## 參考的網站架構（GAME HOURS）

頁首導覽（最新消息 / 遊戲大廳 / 儲值中心 / 客服中心 / 會員中心 + 登入）→ 首頁輪播橫幅 → 推薦遊戲（含「敬請期待」佔位）→ 優惠商品 → 頁尾；
遊戲大廳有 ALL / 最新上市 / 熱門推薦分頁；最新消息有 ALL / 焦點新聞 / 遊戲資料 / 系統公告 / 遊戲活動分類。
DEMO 把「儲值中心」換成「點數商城」，客服中心先省略，另外加了討論區；右側浮動的「每日簽到」標籤仿照官網的「前往儲值」。

## 之後接伺服器

`js/store.js` 是唯一碰資料的地方。之後要接後端（或 Firebase / Supabase），只需改寫裡面的 `Store`（登入、點數、道具）和 `Forum`（文章）兩個物件，其他頁面不用動。
