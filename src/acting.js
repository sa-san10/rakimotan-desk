// セリフごとの お芝居：最初の [目, 口, ポーズ, 動き] のあと、[秒, 目, 口, ポーズ, 動き] の時刻になったら変わる。
// 秒は、声の中の時刻（声の「間」は src/mouth.json から測った）。目・口・ポーズの名前は、人形の設定（assets/model/<名前>.json）にあるもの
export const ACT = {
  raki: {
    hello: [['happy', 'laugh', 'cheer', 'cheer'], [1.72, 'open', 'laugh', 'open', 'nod']], // らきもーーーっ！！！｜ここにいるの！
    poke1: [['wide', 'laugh', 'shy', 'jolt'], [0.8, 'happy', 'laugh', 'shy', 'shy']], // わわっ！｜くすぐったいのです！
    poke2: [['smug', 'laugh', 'proud', 'nod'], [1.15, 'happy', 'laugh', 'proud', 'shake']], // 仕様です！｜不具合じゃないよ！
    head: [['happy', 'smile', 'shy', 'shy']],
    dizzy: [['dizzy', 'wavy', 'open', 'dizzy']],
    reboot: [['open', 'smile', 'push'], [1.4, 'wink', 'smile', 'push', 'press'], [2.2, 'star', 'laugh', 'cheer', 'spin'], [3.4, 'happy', 'laugh', 'cheer']], // 再生ボタン、ぽちっ！｜……らきもたん、再起動なのです！
    snow: [['star', 'laugh', 'cheer', 'jump'], [2.05, 'happy', 'laugh', 'open', 'spin']], // わぁ～！ ゆきだ！｜しかくいゆきなのです！
    pad: [['open', 'o', 'peek'], [1.55, 'smug', 'laugh', 'proud'], [3.0, 'happy', 'laugh', 'proud', 'shake']], // そのコントローラー、｜なんのゲームが動くか、｜だれも知らないの！
    pet: [['star', 'laugh', 'peek'], [0.78, 'happy', 'laugh', 'peace', 'nod']], // この子、｜アホ毛がらきもたんとおそろいなの！
    food: [['happy', 'laugh', 'peek', 'nod'], [1.5, 'heart', 'laugh', 'shy', 'shy']],
    modem: [['closed', 'o', 'open'], [1.42, 'star', 'laugh', 'cheer', 'jump']], // ピーヒョロロ～！｜インターネットに、つながったのです！
    pc: [['open', 'laugh', 'open'], [1.5, 'happy', 'smile', 'shy', 'shy']],
    music: [['happy', 'laugh', 'open', 'nod'], [0.9, 'happy', 'laugh', 'cheer', 'cheer']],
    paint: [['open', 'laugh', 'peek'], [1.7, 'star', 'laugh', 'cheer', 'cheer']], // なにを描いてくれるの？｜わくわく！
    game: [['smug', 'laugh', 'proud', 'nod'], [1.25, 'star', 'laugh', 'cheer', 'jump']],
    win: [['star', 'laugh', 'cheer', 'jump'], [1.65, 'happy', 'laugh', 'open', 'spin'], [2.95, 'wink', 'laugh', 'peace']], // すごーい！｜奇跡のカケラが、｜いっぱいなのです！
    secret: [['wide', 'o', 'open', 'jolt'], [1.05, 'closed', 'laugh', 'shy', 'shy']], // あっ！ それは、｜らきもたんのひみつのデータなの～！
    phone: [['open', 'laugh', 'stand', 'nod'], [1.15, 'wink', 'laugh', 'peace'], [2.38, 'wide', 'o', 'open', 'jolt']], // もしもし～？｜らきもたんだよ！｜あっ、圏外なのです！
    idle: [['closed', 'o', 'sleepy'], [1.02, 'wide', 'o', 'open', 'jolt'], [1.46, 'smug', 'laugh', 'proud', 'shake']], // すぴー……。｜はっ！｜ねてないの！ スリープモードなの！
    lamp: [['wink', 'laugh', 'peace', 'jolt']],
    plush: [['happy', 'laugh', 'open', 'nod']],
    star: [['wide', 'o', 'open', 'jolt'], [1.35, 'star', 'laugh', 'cheer', 'jump']], // あっ、ながれぼし！｜お願い、三回いうのです！
    tv: [['star', 'laugh', 'cheer', 'jump'], [1.9, 'happy', 'laugh', 'open']],
    poster: [['happy', 'laugh', 'open', 'nod'], [2.1, 'closed', 'laugh', 'shy', 'shy']], // このポスター、らきもたんなの！｜はずかしいの～！
    bed: [['happy', 'smile', 'shy'], [2.6, 'closed', 'o', 'sleepy']], // おふとん、ふかふかなの～……｜すぴー……
    tree: [['open', 'smile', 'shy'], [1.05, 'wide', 'o', 'open', 'nod']],
    chibi: [['happy', 'laugh', 'cheer', 'jump'], [0.8, 'star', 'laugh', 'peace', 'nod']], // ぽんっ！｜ちびらきもたんなのです！
    big: [['wide', 'laugh', 'open', 'jolt'], [1.2, 'closed', 'laugh', 'cheer']], // もとどおり！｜のびのびなの～！
    bk_pick: [['happy', 'laugh', 'open', 'nod'], [1.15, 'star', 'laugh', 'cheer', 'jump']],
    bk_os: [['open', 'laugh', 'proud'], [2.1, 'wink', 'smile', 'push'], [2.95, 'wink', 'smile', 'push', 'press'], [3.4, 'happy', 'laugh', 'peace']], // こまったときは、らきもたんのボタンを、｜ぽちっ、｜なのです！
    bk_html: [['happy', 'laugh', 'cheer', 'jump'], [1.75, 'smug', 'laugh', 'proud', 'nod']],
    bk_bug: [['smug', 'laugh', 'proud'], [1.3, 'happy', 'laugh', 'peace', 'nod']],
    bk_dot: [['heart', 'laugh', 'shy', 'shy'], [2.1, 'star', 'laugh', 'open', 'nod']],
    bk_fd: [['star', 'laugh', 'cheer', 'cheer'], [1.7, 'happy', 'laugh', 'open']],
    bk_raise: [['wide', 'laugh', 'open', 'jolt'], [2.75, 'closed', 'laugh', 'shy', 'shy']], // わわっ！ それ、らきもたんの育て方なの！？｜はずかしいの～！
    bk_midi: [['happy', 'laugh', 'open', 'cheer']],
    bk_diary: [['wide', 'o', 'open', 'jolt'], [2.95, 'closed', 'laugh', 'shy', 'shake']], // あっ！ それは、きみのかんさつ日記なの！｜見ちゃだめなのです～！
    bk_y2k: [['smug', 'laugh', 'proud', 'nod'], [1.55, 'happy', 'laugh', 'open', 'spin']],
    bk_tale: [['happy', 'laugh', 'open', 'nod'], [2.0, 'star', 'laugh', 'cheer', 'cheer']], // 絵本、読んであげるね！｜はじまり、はじまり～！
    bk_mag: [['star', 'laugh', 'open', 'jump'], [1.4, 'happy', 'laugh', 'cheer']],
    bk_prof: [['open', 'laugh', 'open', 'nod'], [1.0, 'happy', 'laugh', 'peace']],
    bk_found: [['wide', 'laugh', 'cheer', 'jump'], [1.6, 'star', 'laugh', 'cheer', 'cheer'], [2.9, 'wink', 'laugh', 'peace', 'nod']],
  },
  nyamu: {
    hello: [['open', 'laugh', 'nyan', 'nod'], [2.6, 'smug', 'laugh', 'proud', 'nod']], // 呼ばれてないけど、手伝いに来たにゃ！｜わたしがいれば大丈夫だにゃ！
    poke1: [['wide', 'laugh', 'open', 'jolt'], [0.65, 'open', 'pout', 'proud', 'shake']], // にゃっ！｜気やすくさわるんじゃないにゃ！
    poke2: [['closed', 'pout', 'shy', 'shy']],
    head: [['happy', 'closed', 'shy', 'shy'], [1.22, 'wide', 'o', 'open', 'jolt'], [1.75, 'closed', 'pout', 'proud', 'shake']], // ごろごろ……｜はっ！｜いまのは聞かなかったことにするにゃ！
    bell: [['happy', 'closed', 'nyan', 'nod']],
    paw: [['happy', 'laugh', 'nyan', 'nod'], [2.1, 'smug', 'closed', 'proud']], // 肉球、ぷにぷにだにゃ！｜特別だにゃ！
    tail: [['wide', 'laugh', 'open', 'jump'], [1.0, 'closed', 'pout', 'shy', 'shake']],
    coord: [['smug', 'closed', 'proud', 'nod']],
    tsukkomi: [['wide', 'laugh', 'open', 'shake'], [1.6, 'open', 'pout', 'proud', 'nod']], // 仕様じゃないにゃ！｜どう見てもバグだにゃ！
    app: [['smug', 'closed', 'proud', 'nod']],
    win: [['happy', 'laugh', 'open', 'nod'], [1.55, 'smug', 'laugh', 'proud', 'nod']], // なかなかやるにゃ！｜わたしの次にすごいにゃ！
    secret: [['smug', 'o', 'peek', 'nod']],
    snow: [['closed', 'pout', 'shy', 'shiver'], [1.8, 'open', 'pout', 'shy', 'shiver']], // さ、寒くないにゃ！｜ふるえてるのは仕様だにゃ！
    idle: [['closed', 'o', 'sleepy']],
    pet: [['open', 'laugh', 'open', 'nod'], [1.45, 'smug', 'closed', 'proud', 'nod']],
    plush: [['happy', 'closed', 'open', 'nod'], [2.1, 'smug', 'closed', 'proud']],
    star: [['closed', 'closed', 'shy', 'nod'], [2.7, 'happy', 'laugh', 'cheer']], // 回線が、もっと早くなりますように、｜だにゃ！
    poster: [['smug', 'laugh', 'proud', 'nod'], [2.65, 'closed', 'pout', 'shy', 'shy']], // わたしのポスター、三枚もってるにゃ！｜……保存用だにゃ。
    book: [['smug', 'laugh', 'proud', 'nod'], [2.05, 'closed', 'o', 'shy']], // この本、ぜんぶ読んだにゃ！｜……目次だけにゃ。
    bed: [['closed', 'wavy', 'shy'], [0.8, 'closed', 'o', 'sleepy']],
    chibi: [['wide', 'o', 'open', 'jolt'], [1.35, 'closed', 'pout', 'shy'], [2.15, 'smug', 'laugh', 'proud', 'nod']], // ちぢんだにゃ！？｜でも、｜かわいさは二倍だにゃ！
    big: [['closed', 'closed', 'proud', 'nod'], [1.7, 'happy', 'laugh', 'nyan', 'nod']], // やっぱり、この高さが｜おちつくにゃ！
    bk_coord: [['happy', 'laugh', 'cheer', 'jump'], [1.9, 'smug', 'laugh', 'proud', 'nod']], // やっと手に取ったにゃ！｜絶対座標は、全人類の教養だにゃ！
    bk_indent: [['smug', 'closed', 'proud', 'nod'], [1.9, 'closed', 'closed', 'proud', 'nod']],
    bk_tel: [['open', 'pout', 'proud', 'shake']],
    bk_chat: [['smug', 'pout', 'proud', 'shake']],
    bk_class: [['happy', 'laugh', 'open', 'nod'], [2.4, 'open', 'laugh', 'stand', 'jolt'], [3.02, 'closed', 'closed', 'stand', 'bow']], // ホームページ教室、はじめるにゃ！｜起立！｜礼！
    bk_stand: [['wide', 'laugh', 'open', 'shake']],
    bk_fixed: [['happy', 'laugh', 'cheer', 'jump'], [2.1, 'smug', 'laugh', 'proud', 'nod']], // 完璧なインデントだにゃ！｜初段をあげるにゃ！
    bk_lost: [['closed', 'pout', 'shy', 'shake'], [1.9, 'open', 'pout', 'proud', 'nod']], // ま、まいごじゃないにゃ！｜世界のほうが、ずれてるんだにゃ！
  },
};
// ひまなときの しぐさ：[ポーズ, 目, 口, 続ける秒]。上から順にくり返す
export const IDLE = {
  raki: [['stand', 'open', 'laugh', 11], ['peace', 'wink', 'laugh', 3.2], ['stand', 'open', 'smile', 9], ['proud', 'smug', 'smirk', 4], ['stand', 'open', 'laugh', 12], ['open', 'happy', 'laugh', 3.4]],
  nyamu: [['stand', 'open', 'closed', 13], ['proud', 'smug', 'closed', 4.5], ['stand', 'open', 'closed', 10], ['nyan', 'wink', 'laugh', 3.4], ['stand', 'open', 'closed', 14], ['nyan', 'happy', 'closed', 3.6]],
};
