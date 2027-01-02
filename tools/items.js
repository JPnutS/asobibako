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
];
