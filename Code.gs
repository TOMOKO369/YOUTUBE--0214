function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('YouTube Views Tracker')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function createTrigger() {
  // 既存のトリガーがあれば削除（重複防止）
  const triggers = ScriptApp.getProjectTriggers();
  for (const trigger of triggers) {
    if (trigger.getHandlerFunction() === 'recordDailyViews') {
      ScriptApp.deleteTrigger(trigger);
    }
  }

  // 毎日23時59分ごろに実行するトリガーを作成
  ScriptApp.newTrigger('recordDailyViews')
    .timeBased()
    .everyDays(1)
    .atHour(23)
    .nearMinute(59)
    .create();
}


function recordDailyViews() {
  // ユーザー指定のスプレッドシートID
  const SPREADSHEET_ID = '1g_ln1vQ622hkkgKHvLs0rB02LRXg959PGgD4imqDAlA'; 
  const CHANNEL_ID = 'UCEY8cUNyv_KM16FUnc9Lwdw'; // チャンネルID: ゼロからはじめるパソコン講座

  try {
    // 重要: GASのエディタ左側の「サービス」から「YouTube Data API v3」を追加してください。
    if (typeof YouTube === 'undefined') {
      throw new Error('YouTube Data API サービスが有効になっていません。GASエディタの「サービス」から追加してください。');
    }

    // 1. YouTube Data APIを使ってチャンネルの統計情報を取得
    const response = YouTube.Channels.list('statistics', {
      id: CHANNEL_ID
    });

    if (!response.items || response.items.length === 0) {
      const errorMsg = 'チャンネルが見つかりませんでした。IDを確認してください: ' + CHANNEL_ID;
      console.error(errorMsg);
      return errorMsg;
    }

    const item = response.items[0];
    const viewCount = item.statistics.viewCount;
    const subscriberCount = item.statistics.subscriberCount;
    const date = new Date();
    
    // 日付のフォーマット (yyyy/MM/dd)
    const formattedDate = Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy/MM/dd');

    // 2. スプレッドシートに書き込む
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheets()[0]; // 最初のシートを使用

    // ヘッダー行がない場合は追加
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['日付', '総再生回数', '登録者数']);
    }

    // データを追加
    sheet.appendRow([formattedDate, viewCount, subscriberCount]);
    
    // 結果メッセージを作成
    const resultMsg = `更新成功！\n日付: ${formattedDate}\n再生数: ${viewCount}\n登録者数: ${subscriberCount}\n(スプレッドシートに記録しました)`;
    console.log(resultMsg);
    return resultMsg;

  } catch (e) {
    const errorMsg = 'エラーが発生しました: ' + e.toString();
    console.error(errorMsg);
    throw new Error(errorMsg); // クライアント側にエラーを投げる
  }
}

