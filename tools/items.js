/* 「道具と遊び」の一覧。トップとオフライン保存の両方がここを見る
   cat: photo 写真・動画 / life 暮らし・お出かけ / coffee コーヒー / game 遊び（トップの絞り込みに使う） */
self.OTONA_ITEMS = [
  { id: 'kaimono', cat: 'life', name: 'お買い物計算', icon: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.6"/>', kind: 'tool', desc: '割引後の値段、どっちがおトク、ポイント還元、税込・税抜' },
  { id: 'parking', cat: 'life', name: '駐車時間', icon: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9.5 17V7h3.5a3 3 0 0 1 0 6H9.5"/>', kind: 'tool', desc: '停めた時刻と料金を入れておくと、今の料金と次に上がる時刻が分かる。場所のメモも' },
  { id: 'coffee', cat: 'coffee', name: 'コーヒー 4:6', icon: '<path d="M4 6h16l-6 8h-4z"/><path d="M10 14v3h4v-3"/><path d="M6 20h12"/><path d="M9 2.5c0 1 1 1 1 2M13 2.5c0 1 1 1 1 2"/>', kind: 'tool', desc: '4:6メソッドの注ぐ量を計算。注ぐ時間を知らせるタイマー付き' },
  { id: 'tasting', cat: 'coffee', name: 'コーヒーの味わい記録', icon: '<path d="M12 3c4 3 6 6 6 9a6 6 0 0 1-12 0c0-3 2-6 6-9z"/><path d="M12 7c-1.5 2-1.5 8 0 11"/>', kind: 'tool', desc: '飲みながら質問に答えて、味の違いを記録。冷めてからの変化や、豆どうしの比較も' },
  { id: 'dance', cat: 'photo', name: 'ダンス練習', icon: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v6l-3 7M12 13l3 7M6 9.5l6-1 6-2"/>', kind: 'tool', desc: '動画を左右反転・スロー・区間リピート。自分の姿と並べて確認' },
  { id: 'qr', cat: 'life', name: 'QRコード作成', icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>', kind: 'tool', desc: 'URL・文章・Wi-Fi・連絡先からQRコードを作って保存' },
  { id: 'oshisatsuei', cat: 'photo', name: '推しグッズ記念撮影', icon: '<rect x="2.5" y="7" width="19" height="13" rx="2"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.5"/><path d="M18.5 3.5l.5 1 1 .5-1 .5-.5 1-.5-1-1-.5 1-.5z"/>', kind: 'tool', desc: '写真を並べて一番を選ぶ。グッズを切り抜いたスタンプを風景に置いて記念写真に' },
  { id: 'lban', cat: 'photo', name: 'L判プリント', icon: '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><rect x="9" y="7" width="6" height="10" rx=".8"/>', kind: 'tool', desc: '縦の写真も横向きのL判に（縦のままも可）。拡大縮小、余白のぼかし、2枚・3枚ならべも' },
  { id: 'cutout', cat: 'photo', name: '背景削除', icon: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.2 8.2 20 20M8.2 15.8 20 4"/>', kind: 'tool', desc: '写真の人や物をタップして切り抜き。ブラシで仕上げ' },
  { id: 'kakou', cat: 'photo', name: '写真加工', icon: '<circle cx="12" cy="12" r="8.5"/><circle cx="9.2" cy="10.6" r="1.1"/><circle cx="14.8" cy="10.6" r="1.1"/><path d="M9.4 15c1.5 1.2 3.7 1.2 5.2 0"/>', kind: 'tool', desc: '目を大きく・輪郭ほっそり・美肌・メイク・フィルター。端末の中だけで処理' },
  { id: 'kachikan', cat: 'game', name: '価値観ナンバー', icon: '<rect x="2.5" y="6" width="9" height="13" rx="1.5" transform="rotate(-8 7 12.5)"/><rect x="12.5" y="5" width="9" height="13" rx="1.5" transform="rotate(8 17 11.5)"/><path d="M6 11.5h2.5M16 10v4"/>', kind: 'game', who: '2〜10人', desc: '数字は言わずに、お題に沿った言葉で伝えて小さい順に並べる協力ゲーム' },
  { id: 'hitblow', cat: 'game', name: 'ヒット＆ブロー', icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>', kind: 'game', who: '1〜2人', online: '2人', desc: '隠された数字をヒントから推理。CPUや、離れた相手ともオンラインで対決' },
  { id: 'timers', cat: 'life', name: '複数タイマー', icon: '<circle cx="9" cy="13" r="6.5"/><path d="M9 9.5V13l2 1.5M7 3h4"/><circle cx="18" cy="8" r="3.5"/><path d="M18 6.5V8h1.2"/>', kind: 'tool', desc: '料理や家事のタイマーをいくつも同時に。止めるまで鳴り続け、よく使う時間も保存できる' },
  { id: 'stopwatch', cat: 'life', name: 'ストップウォッチ', icon: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5"/>', kind: 'tool', desc: 'ラップの最速・平均・最遅や、かけっこの着順とタイムを記録' },
  { id: 'denkidai', cat: 'life', name: '電気代の目安', icon: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>', kind: 'tool', desc: '家電のワット数と使う時間から、1か月の電気代と内訳、減らしたときの節約額を計算' },
  { id: 'kyuyo', cat: 'life', name: '時給・月給・年収の換算', icon: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>', kind: 'tool', desc: '時給・月給・年収を相互に換算。残業や賞与、昇給の効果、2つの働き方の比較も' },
  { id: 'drivecost', cat: 'life', name: 'ドライブ代の割り勘', icon: '<path d="M4 15l1.5-5A2 2 0 0 1 7.4 8.5h9.2a2 2 0 0 1 1.9 1.5L20 15v3h-3M7 18H4v-3h16"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/>', kind: 'tool', desc: 'ガソリン・高速・駐車場代から1人あたりを計算。運転した人を除く割り勘や、送る文のコピーも' },
  { id: 'kaeru', cat: 'life', name: '帰るよ連絡', icon: '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/>', kind: 'tool', desc: '「今から帰ります」の連絡文をタップだけで作成。到着時刻入り、言い方も選べる' },
  { id: 'koukan', cat: 'life', name: 'グッズ交換リスト', icon: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', kind: 'tool', desc: 'コンプ表で持っている数を数え、求・譲のリストと投稿用の文を作る' },
  { id: 'kaiwa', cat: 'game', name: '会話カード', icon: '<path d="M4 5h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M20 9h1a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v2l-3-2"/>', kind: 'game', desc: '食卓や車の中で、みんなで話すきっかけになる質問カード。答える人もその場で決める' },
];
