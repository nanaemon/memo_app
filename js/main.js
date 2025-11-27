// -----------------------------------------------------
// ★ 0. 共通（①データの読み込み、②保存）
// -----------------------------------------------------

// ローカルストレージに専用の名前をつける
const STORAGE_KEY = "ganbariList";

// ①ローカルストレージから中身を取り出す
function loadData() {
  const json = localStorage.getItem(STORAGE_KEY);
  // データがある場合、JSON形式→JSで扱える配列に変換する
  if (json) {
    return JSON.parse(json);
  } else {
    return [];
  }
}

// ②ローカルストレージにデータを保存する
function saveData(data) {
  // データの読み込みとは逆にJSONで扱えるよう文字列に変換して保存する
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// -----------------------------------------------------
// ★ 1. タブ切替（今日の記録・過去の記録の切り替え）
// -----------------------------------------------------

// タブのボタン
const tabButtons = document.querySelectorAll(".tab-nav-item");
// タブで切り替える各画面
const tabPanels = document.querySelectorAll(".tab-panel");

// ナビのボタンが今後増えても対応できるようFor文でクリック処理を設定する
for (let i = 0; i < tabButtons.length; i++) {

  // クリック処理
  tabButtons[i].addEventListener("click", function () {
    let j;

    // ◾全て非表示にする
    for (j= 0; j < tabButtons.length; j++) {
      tabButtons[j].classList.remove("is-active");
    }
    for (j = 0; j < tabPanels.length; j++) {
      tabPanels[j].classList.remove("is-active");
    }

    // ◾押されたボタンに応じて非表示→表示に変更
    this.classList.add("is-active");
    // データ属性を読み取る　【"tab-today" or "tab-history"】※HTMLで設定
    const target = this.getAttribute("data-tab-target");
    // パネルにデータ属性と同様のidをHTMLで設定
    const panel = document.getElementById(target);
    // ID、属性の書き間違いがあった場合にエラーを防ぐため　※なくても動く
    if (panel) {
      panel.classList.add("is-active");
    }
  });
}


// -----------------------------------------------------
// ★ 2. 星（頑張り度）の選択
// -----------------------------------------------------
// クリック ⇨ 星の数を記録、星の数に応じて色をつける、星の説明文を変更

// 初期値0
let selectedStar = 0; 
const starButtons = document.querySelectorAll(".star-btn");
const starCaption = document.querySelector(".star-caption");

const starTexts = {
  1: "すごい！ 小さな一歩を踏み出せたね",
  2: "よし、またひとつ前に進めたね！",
  3: "本気でがんばったね。大きな前進だよ",
  4: "すごい！ 勇気がいることにしっかり向き合ったね",
  5: "ものすごくがんばったね 伝説級の頑張り！"
};

// 星ボタン全てにクリック処理をつける
for (let i= 0; i < starButtons.length; i++) {
  starButtons[i].addEventListener("click", function () {
 
    // クリックした星ボタンの属性を取得　１〜５
    selectedStar = Number(this.getAttribute("data-star"));

    // ◾星の見た目更新
    // 全て非アクティブにする
    for (let j = 0; j < starButtons.length; j++) {
      starButtons[j].classList.remove("is-selected");
    }
    
    // ★ 1〜selectedStar までアクティブにする
    for (let j = 0; j < starButtons.length; j++) {
      if (j + 1 <= selectedStar) {
        starButtons[j].classList.add("is-selected");
      }
    }

    // ◾星の説明文を更新
    starCaption.textContent = starTexts[selectedStar];
  });
}


// -----------------------------------------------------
// ★ 3. 今日の記録
// -----------------------------------------------------
// ①入力内容の取得
// ②空欄チェックしてアラート
// ③データ作成〜保存
// ④画面更新
// ⑤入力欄クリア

const addBtn = document.getElementById("addQuestBtn");
const questText = document.getElementById("questText");
const questMemo = document.getElementById("questMemo");

// 追加ボタン押下イベント
addBtn.addEventListener("click", function () {
  // ①入力項目の取得 ※空文字だった場合、アラートを出すために空白をトリムする
  const text = questText.value.trim();
  const memo = questMemo.value.trim();

  // ②必須項目が空だった場合、アラートを表示する
  if (!text) {
    alert("「がんばったこと」を入力してね！");
    return;
  }

  if (selectedStar === 0) {
    alert("「がんばり度」を入力してね！");
    return;
  }

  // 日付を自動で取得する ※過去の記録を日付で検索するため設定する
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10); // YYYY-MM-DD

  // ③データ作成(１件分のデータ)
  // IDは１〜数値を振るのではなく、日時（ミリ秒まで）を設定することとする　
  // ※データを削除した後の追加等で重複などを防ぐため
  let newEntry = {
    id: Date.now(),   // 一意なIDとして使用
    date: dateStr,    // 日付のみ
    text: text,
    memo: memo,
    stars: selectedStar
  };
  // データの保存
  // ※localStorage は“1件ずつ保存できないため、全データを読み込み、新しいデータを追加、保存し直す必要がある。
  let data = loadData();
  // 取得したデータを記録を末尾に追加
  data.push(newEntry);
  // 上書き保存
  saveData(data);

  // ④画面更新
  renderToday(); // 一覧データを読み込む
  updateStatus();//　経験値、レベルの更新

  // ⑤入力欄クリア
  questText.value = "";
  questMemo.value = "";
  for (let i = 0; i < starButtons.length; i++) {
    starButtons[i].classList.remove("is-selected");
  }
});


// -----------------------------------------------------
// ★ 4. 今日の登録一覧表示（＋削除・編集ボタン）
// -----------------------------------------------------
// 一覧の表示領域
const todayList = document.getElementById("todayQuestList");
const todayDateLabel = document.getElementById("todayDateLabel");

// 一覧データを読み込む
function renderToday() {
  // 全日付のデータを読み込み
  const data = loadData();
  // 現在の日付の文字列を用意 ※検索用文字列(YYYY-MM-DD)
  const today = new Date().toISOString().slice(0, 10);
  // ラベルの設定
  todayDateLabel.textContent = today;

  // 全データから今日の日付のみ抽出して入れる
  const todayEntries = [];

  // 登録したデータから日付が本日のデータのみを配列に追加
  for(let i = 0; i < data.length; i++) {
    if (data[i].date === today) {
      todayEntries.push(data[i]);
    }
  }

  // 今日の登録が0件の場合
  if (todayEntries.length === 0) {
    todayList.innerHTML =
      '<p class="placeholder-text">まだ何も記録されてないよ</p>';
    return;
  }

  let html = "";
  // 今日の登録が１件以上ある場合
  for (let i = 0; i < todayEntries.length; i++) {

    // データ取り出し
    let e = todayEntries[i];

    // データの出力
    // escapeHtml(e.text)   → 
    // repeatStars(e.stars) → 星の数分、★を表示する
    html +=
      '<div class="entry-card">' +
        '<div class="entry-card-header">' +
          '<span class="entry-card-title">' + escapeHtml(e.text) + '</span>' +
          '<span class="entry-card-stars">' + repeatStars(e.stars) + '</span>' +
        '</div>';

    // メモは必須ではないため、データがあれば出力する
    if (e.memo) {
      html +=
        '<p class="entry-card-memo">' + escapeHtml(e.memo) + '</p>';
    }

    // データごとにボタンを出力する ※ボタンを区別するため一意にIDを指定する
    html +=
        '<div class="entry-card-actions">' +
          '<button class="btn btn-secondary btn-entry-edit" data-id="' + e.id + '">編集</button>' +
          '<button class="btn btn-danger btn-entry-delete" data-id="' + e.id + '">削除</button>' +
        '</div>' +
      '</div>';
  }

  // 画面描画
  todayList.innerHTML = html;
}

// HTMLエスケープ　※エラー回避
function escapeHtml(str) {
  if (!str) return "";
  // ユーザーが入力した&<>を特殊文字ではなく、ただの文字列として扱う
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// 星を繰り返して表示
function repeatStars(n) {
  let s = "";
  let i;
  for (i = 0; i < n; i++) {
    s += "★";
  }
  return s;
}

// -----------------------------------------------------
// ★ 5. 削除・編集
// -----------------------------------------------------
// データ登録後にボタンが動的に作成されるため、ボタンを直接指定できないため
// 親クラス（今日の一覧の表示領域）にイベントを設定する
todayList.addEventListener("click", function (event) {
  // 実際に押下されたボタン　※削除用か編集用は保持クラスで判断する
  let target = event.target;

  // 削除用クラスを保持していた場合、削除ボタンと判断する
  if (target.classList.contains("btn-entry-delete")) {
    // 削除ボタンのデータID＝削除対象のデータID
    let idToDelete = Number(target.getAttribute("data-id"));
    // 削除するかユーザー確認を行う　OK＝TRUE、NG＝FALSE扱い
    // FALSEだった場合、削除処理を行わず処理を終了する
    if (!confirm("この記録を削除しますか？")) {
      return;
    }

    // OKだった場合、削除対象のデータを削除した上で上書きする
    let data = loadData();
    let newData = [];
    // 削除対象のデータ以外を保存する
    for (let i = 0; i < data.length; i++) {
      if (data[i].id !== idToDelete) {
        newData.push(data[i]);
      }
    }
    saveData(newData);

    renderToday(); // 一覧データを読み込む
    updateStatus();//　経験値、レベルの更新
    return;
  }

  // 編集ボタン
  if (target.classList.contains("btn-entry-edit")) {
    // 編集対象のデータID取得
    let idToEdit = Number(target.getAttribute("data-id"));
    // データ全件読み込み
    let data = loadData();
    // 編集対象のデータを格納
    let entry = null;
    // 編集対象のデータが配列の何番目か
    // ※初期値をマイナスにしておく（データが見つからなかった場合は判断できる）
    let idx = -1;

    // ループを回して対象のデータを検索
    for (let j = 0; j < data.length; j++) {
      // データIDが一致するデータが配列の何番目なのか取得する
      if (data[j].id === idToEdit) {
        entry = data[j];
        idx = j;
        // データがあればループ処理を抜ける
        break;
      }
    }

    // 対象のデータがなかった場合、処理を終了
    if (!entry) {
      return;
    }

    // 編集はポップアップを出して入力させる
    // prompt(①ダイアログに表示するメッセージ, ②デフォルトで表示する初期値);
    // ユーザーが入力した文字列が返却される
    let newText = prompt("記録内容を編集", entry.text);
    if (newText === null) {
      return; // キャンセル
    }
    // 空チェック
    newText = newText.trim();
    if (!newText) {
      alert("がんばったことは空にはできません。");
      return;
    }

    // メモ
    let newMemo = prompt("メモ（空でもOK）を編集", entry.memo || "");
    if (newMemo === null) {
      return;
    }

    // がんばり度
    let newStarsStr = prompt("がんばり度（1〜5）を入力", entry.stars);
    if (newStarsStr === null) {
      return;
    }

    // 文字列を10進数に変換
    let newStars = parseInt(newStarsStr, 10);
    // 数値ではない、もしくは１〜５以外の数値であった場合、アラートを出す
    if (isNaN(newStars) || newStars < 1 || newStars > 5) {
      alert("がんばり度は1〜5の数字で入力してね。");
      return;
    }

    // プロンプトでユーザーが入力した内容に置き換える
    entry.text = newText;
    entry.memo = newMemo;
    entry.stars = newStars;

    // 編集後のデータに差し替え
    data[idx] = entry;
    // 上書き保存
    saveData(data);

    renderToday(); // 一覧データを読み込む
    updateStatus();//　経験値、レベルの更新
  }
});


// -----------------------------------------------------
// ★ 6. 経験値とレベル計算
// -----------------------------------------------------
const levelValueEl = document.querySelector(".status-row:nth-child(1) .status-value");
const xpValueEl    = document.querySelector(".status-row:nth-child(2) .status-value");
const xpBarInner   = document.querySelector(".xp-bar-inner");

//　経験値、レベルの更新
function updateStatus() {
  let data = loadData();
  let totalXP = 0;

  // 今までの経験値を合計する
  for (let i = 0; i < data.length; i++) {
    totalXP += data[i].stars; // ★1＝XP1として加算
  }

  // XP30で１UP
  let XP_PER_LEVEL = 30;
  // 何レベル相当か（レベル１スタート）
  let level = Math.floor(totalXP / XP_PER_LEVEL) + 1;
  // レベルUPまでに必要なXPのうち、XPは今いくつか
  let currentLvXP = totalXP % XP_PER_LEVEL;
  // レベルゲージの進み具合
  let percent = (currentLvXP / XP_PER_LEVEL) * 100;

  // 画面表示書き換え
  levelValueEl.textContent = "Lv. " + level;
  xpValueEl.textContent = currentLvXP + " / " + XP_PER_LEVEL;
  // CSSのゲージ書き換え
  xpBarInner.style.width = percent + "%";
}


// -----------------------------------------------------
// ★ 7. 過去の日付で一覧表示
// -----------------------------------------------------
const historyDateInput = document.getElementById("historyDate");
const showHistoryBtn   = document.getElementById("showHistoryBtn");
const historyList      = document.getElementById("historyQuestList");

// 検索結果反映　ロジックはrenderTodayと基本的に同じ
function renderHistory(dateStr) {
  let data = loadData();
  let entries = [];

  // 引数の日時が設定されたデータを抽出して配列に追加
  for (let i = 0; i < data.length; i++) {
    if (data[i].date === dateStr) {
      entries.push(data[i]);
    }
  }

  // 検索用日付が空の場合、検索不可となるため処理を終了する
  if (!dateStr) {
    historyList.innerHTML =
      '<p class="placeholder-text">がんばった記録がここに表示されるよ</p>';
    return;
  }

  // データが０件の場合、検索結果が０の旨を表示させて処理を終了
  if (entries.length === 0) {
    historyList.innerHTML =
      '<p class="placeholder-text">この日には登録された記録がないよ</p>';
    return;
  }

  // 以降は指定した日時データがある場合
  // 指定した日に取得した星の合計値を算出
  let totalStars = 0;
  for (let i = 0; i < entries.length; i++) {
    totalStars += entries[i].stars;
  }

  // 星の合計の出力
  let html = "";
  html +=
    '<p class="section-summary">' +
      '日付：<span class="pill pill-date">' + dateStr + '</span>　' +
      'その日の合計★：' + totalStars +
    "</p>";

  // 登録データを１件ずつ出力する
  for (let i = 0; i < entries.length; i++) {
    // １件ずつ取り出し
    let e = entries[i];

    html +=
      '<div class="entry-card">' +
        '<div class="entry-card-header">' +
          '<span class="entry-card-title">' + escapeHtml(e.text) + '</span>' +
          '<span class="entry-card-stars">' + repeatStars(e.stars) + '</span>' +
        '</div>';

    // 必須ではない
    if (e.memo) {
      html +=
        '<p class="entry-card-memo">' + escapeHtml(e.memo) + '</p>';
    }

    html += '</div>';
  }

  historyList.innerHTML = html;
}

// 表示するボタンクリック
showHistoryBtn.addEventListener("click", function () {
  // 選択した日付を取得
  let dateStr = historyDateInput.value;
  // 日付が選択されてない場合アラート
  if (!dateStr) {
    alert("日付を選んでね。");
    return;
  }
  // 過去一覧を表示
  renderHistory(dateStr);
});


// -----------------------------------------------------
// ★ 8. 全データリセット
// -----------------------------------------------------
const resetAllBtn = document.getElementById("resetAllBtn");

resetAllBtn.addEventListener("click", function () {
  let ok = confirm(
    "これまでに登録したすべての記録をリセットするよ。\n本当に削除してもいい？"
  );
  // キャンセルされたら処理を終了
  if (!ok) {
    return;
  }
  // データの削除
  localStorage.removeItem(STORAGE_KEY);

  // 表示を初期状態に戻す
  renderToday(); // 一覧データを読み込む
  updateStatus();//　経験値、レベルの更新
  historyDateInput.value = "";
  renderHistory(""); // プレースホルダ表示
});


// -----------------------------------------------------
// ★ 9. 初期表示
// -----------------------------------------------------
renderToday(); // 一覧データを読み込む
updateStatus();//　経験値、レベルの更新
renderHistory("");
