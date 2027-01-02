// Google Play texts. Every claim is taken from the app: check here first when a feature changes.
// t title (30), s short (80), i intro, f free, p Pro, n good to know, e end. First entry of f, p, n is the heading.
// Check and print: node listing.mjs [out.txt]
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { more } from './listing30.mjs';
const AI = 'Gemini, OpenAI, Claude, Groq, DeepSeek, xAI, OpenRouter, Ollama, LM Studio';
const T = {
  'en-US': { t: 'RetroDeck OS: Pocket Console', s: '25 small games, radio, paint and more on a console with its own keys.',
    i: ['RetroDeck turns your phone into a handheld console: a screen on top, a D-pad and two buttons below.', 'Swipe through the menu, open a game or an app, and press A.'],
    f: ['FREE', '5 games: snake, falling blocks, brick breaker, a runner and a space shooter', 'Radio with 10 internet stations', 'Paint on 16 x 10 dots, notes, calculator, clock, stopwatch, timer and weather', 'Three sets of keys: D-pad, number keys and a full keyboard', '11 console colors', `Chat with AI using your own key or your own computer: ${AI}`],
    p: ['PRO: PAY ONCE, NO SUBSCRIPTION', '20 more games: checkers, 2048, sudoku, minesweeper, 4 in a row, bombs in a maze, tank battle and others', 'All 112 console colors. Try any of them for 20 seconds before you buy', 'Run your own Java phone games from .jar files', 'Write your own melodies and use your own picture as the background', 'Game studio: make a small game of your own'],
    n: ['GOOD TO KNOW', 'No account and no ads', 'Radio, weather and AI chat need internet', 'Not every Java game runs. The app comes without Java games, you add your own files', 'The app is in English and Turkish'],
    e: 'Made by MetaFrame Labs. The stations come from SomaFM; this app is not affiliated with SomaFM.' },
  'tr-TR': { t: 'RetroDeck OS: Cep Konsolu', s: '25 küçük oyun, radyo, çizim ve dahası. Kendi tuşları olan bir konsolda.',
    i: ['RetroDeck telefonunu bir el konsoluna çevirir: üstte ekran, altta yön tuşu ve iki düğme.', 'Menüde kaydır, bir oyun ya da uygulama aç, A’ya bas.'],
    f: ['ÜCRETSİZ', '5 oyun: yılan, düşen bloklar, tuğla kırma, koşu ve uzay savaşı', '10 internet kanallı radyo', '16 x 10 noktada çizim, notlar, hesap makinesi, saat, kronometre, zamanlayıcı ve hava durumu', 'Üç tuş takımı: yön tuşu, rakamlar ve tam klavye', '11 konsol rengi', `Kendi anahtarınla ya da kendi bilgisayarınla yapay zekâ sohbeti: ${AI}`],
    p: ['PRO: BİR KEZ ÖDE, ABONELİK YOK', '20 oyun daha: dama, 2048, sudoku, mayın tarlası, dörtlü dizme, labirentte bomba, tank savaşı ve diğerleri', '112 konsol renginin hepsi. Almadan önce istediğini 20 saniye dene', 'Kendi .jar dosyalarından Java telefon oyunlarını çalıştır', 'Kendi melodini yaz, kendi resmini arka plan yap', 'Oyun stüdyosu: kendi küçük oyununu yap'],
    n: ['BİLMEKTE FAYDA VAR', 'Üyelik yok, reklam yok', 'Radyo, hava durumu ve yapay zekâ sohbeti internet ister', 'Her Java oyunu çalışmaz. Uygulamayla Java oyunu gelmez, dosyaları sen eklersin', 'Uygulama Türkçe ve İngilizce'],
    e: 'MetaFrame Labs yapımı. Kanallar SomaFM’den gelir; bu uygulamanın SomaFM ile bağı yoktur.' },
  'ja-JP': { t: 'RetroDeck OS：ポケットゲーム機', s: '25本のミニゲーム、ラジオ、お絵かきなどを、専用キー付きのゲーム機で。',
    i: ['RetroDeckはスマホを携帯ゲーム機に変えます。上に画面、下に十字キーと2つのボタン。', 'メニューをスワイプしてゲームやアプリを選び、Aを押すだけ。'],
    f: ['無料', 'ゲーム5本：ヘビ、落ちものブロック、ブロック崩し、ランナー、宇宙シューティング', 'ネットラジオ10局', '16×10ドットのお絵かき、メモ、電卓、時計、ストップウォッチ、タイマー、天気', '3種類のキー：十字キー、数字キー、フルキーボード', '本体カラー11色', `自分のAPIキーやパソコンでAIチャット：${AI}`],
    p: ['PRO：買い切り、定期購入なし', 'さらに20本：チェッカー、2048、数独、マインスイーパー、四目並べ、迷路の爆弾、戦車バトルなど', '本体カラー全112色。購入前にどの色も20秒試せます', '手持ちの.jarファイルからJavaケータイゲームを起動', '自分のメロディを作成、好きな画像を背景に', 'ゲームスタジオ：自分だけのミニゲームを作成'],
    n: ['ご確認ください', '登録不要、広告なし', 'ラジオ、天気、AIチャットにはインターネット接続が必要です', '動かないJavaゲームもあります。Javaゲームは付属せず、ファイルはご自身で追加します', 'アプリの表示言語は英語とトルコ語です'],
    e: '制作：MetaFrame Labs。放送局はSomaFMのものです。本アプリはSomaFMとは関係ありません。' },
  'de-DE': { t: 'RetroDeck OS: Taschenkonsole', s: '25 kleine Spiele, Radio, Zeichnen und mehr auf einer Konsole mit Tasten.',
    i: ['RetroDeck macht dein Handy zur Handkonsole: oben der Bildschirm, unten Steuerkreuz und zwei Knöpfe.', 'Wische durch das Menü, öffne ein Spiel oder eine App und drücke A.'],
    f: ['GRATIS', '5 Spiele: Schlange, fallende Blöcke, Steine zerschlagen, ein Laufspiel und ein Weltraum-Shooter', 'Radio mit 10 Internetsendern', 'Zeichnen auf 16 x 10 Punkten, Notizen, Rechner, Uhr, Stoppuhr, Timer und Wetter', 'Drei Tastenfelder: Steuerkreuz, Zifferntasten und volle Tastatur', '11 Konsolenfarben', `KI-Chat mit eigenem Schlüssel oder eigenem Computer: ${AI}`],
    p: ['PRO: EINMAL ZAHLEN, KEIN ABO', '20 weitere Spiele: Dame, 2048, Sudoku, Minenfeld, Vier in einer Reihe, Bomben im Labyrinth, Panzerschlacht und mehr', 'Alle 112 Konsolenfarben. Jede lässt sich vor dem Kauf 20 Sekunden testen', 'Eigene Java-Handyspiele aus .jar-Dateien starten', 'Eigene Melodien schreiben und ein eigenes Bild als Hintergrund nutzen', 'Spielestudio: ein eigenes kleines Spiel bauen'],
    n: ['GUT ZU WISSEN', 'Kein Konto und keine Werbung', 'Radio, Wetter und KI-Chat brauchen Internet', 'Nicht jedes Java-Spiel läuft. Java-Spiele sind nicht enthalten, du fügst eigene Dateien hinzu', 'Die App ist auf Englisch und Türkisch'],
    e: 'Von MetaFrame Labs. Die Sender stammen von SomaFM; diese App steht in keiner Verbindung zu SomaFM.' },
  'ko-KR': { t: 'RetroDeck OS: 포켓 게임기', s: '미니 게임 25개, 라디오, 그림판까지. 전용 버튼이 달린 게임기에서.',
    i: ['RetroDeck은 휴대폰을 휴대용 게임기로 바꿔 줍니다. 위에는 화면, 아래에는 방향 키와 버튼 두 개.', '메뉴를 넘겨 게임이나 앱을 고르고 A를 누르세요.'],
    f: ['무료', '게임 5개: 뱀, 떨어지는 블록, 벽돌 깨기, 달리기, 우주 슈팅', '인터넷 방송 10개를 듣는 라디오', '16 x 10 점 그림판, 메모, 계산기, 시계, 스톱워치, 타이머, 날씨', '세 가지 키: 방향 키, 숫자 키, 전체 키보드', '본체 색상 11가지', `내 API 키나 내 컴퓨터로 AI 채팅: ${AI}`],
    p: ['PRO: 한 번만 결제, 구독 없음', '게임 20개 추가: 체커, 2048, 스도쿠, 지뢰 찾기, 사목, 미로 폭탄, 탱크 전투 등', '본체 색상 112가지 전부. 사기 전에 어떤 색이든 20초 동안 써 볼 수 있어요', '가지고 있는 .jar 파일로 자바 휴대폰 게임 실행', '나만의 멜로디를 만들고 내 사진을 배경으로 사용', '게임 스튜디오: 나만의 작은 게임 만들기'],
    n: ['알아 두세요', '가입 없음, 광고 없음', '라디오, 날씨, AI 채팅은 인터넷이 필요합니다', '모든 자바 게임이 실행되지는 않습니다. 자바 게임은 포함되지 않으며 파일은 직접 추가합니다', '앱은 영어와 튀르키예어로 제공됩니다'],
    e: '제작: MetaFrame Labs. 방송은 SomaFM에서 제공되며, 이 앱은 SomaFM과 관련이 없습니다.' },
  'fr-FR': { t: 'RetroDeck OS : console rétro', s: '25 petits jeux, radio, dessin et plus, sur une console avec ses touches.',
    i: ['RetroDeck transforme votre téléphone en console portable : l’écran en haut, une croix et deux boutons en bas.', 'Faites défiler le menu, ouvrez un jeu ou une appli et appuyez sur A.'],
    f: ['GRATUIT', '5 jeux : serpent, blocs qui tombent, casse-briques, course et tir spatial', 'Radio avec 10 stations internet', 'Dessin sur 16 x 10 points, notes, calculatrice, horloge, chronomètre, minuteur et météo', 'Trois claviers : croix, touches numériques et clavier complet', '11 couleurs de console', `Discussion avec une IA, avec votre propre clé ou votre ordinateur : ${AI}`],
    p: ['PRO : UN SEUL PAIEMENT, SANS ABONNEMENT', '20 jeux de plus : dames, 2048, sudoku, démineur, quatre à la suite, bombes dans un labyrinthe, combat de chars et d’autres', 'Les 112 couleurs de console. Essayez chacune 20 secondes avant d’acheter', 'Lancez vos jeux Java de téléphone à partir de fichiers .jar', 'Écrivez vos mélodies et mettez votre image en fond', 'Studio de jeux : créez votre propre petit jeu'],
    n: ['BON À SAVOIR', 'Sans compte et sans publicité', 'La radio, la météo et l’IA demandent une connexion internet', 'Tous les jeux Java ne fonctionnent pas. Aucun n’est fourni, vous ajoutez vos fichiers', 'L’appli est en anglais et en turc'],
    e: 'Créé par MetaFrame Labs. Les stations viennent de SomaFM ; cette appli n’est pas affiliée à SomaFM.' },
  'es-ES': { t: 'RetroDeck OS: consola portátil', s: '25 juegos pequeños, radio, dibujo y más en una consola con sus teclas.',
    i: ['RetroDeck convierte tu móvil en una consola portátil: la pantalla arriba, una cruceta y dos botones abajo.', 'Desliza el menú, abre un juego o una app y pulsa A.'],
    f: ['GRATIS', '5 juegos: serpiente, bloques que caen, romper ladrillos, carrera y disparos espaciales', 'Radio con 10 emisoras de internet', 'Dibujo en 16 x 10 puntos, notas, calculadora, reloj, cronómetro, temporizador y tiempo', 'Tres teclados: cruceta, teclas numéricas y teclado completo', '11 colores de consola', `Chat con IA usando tu propia clave o tu ordenador: ${AI}`],
    p: ['PRO: UN SOLO PAGO, SIN SUSCRIPCIÓN', '20 juegos más: damas, 2048, sudoku, buscaminas, cuatro en línea, bombas en un laberinto, batalla de tanques y otros', 'Los 112 colores de consola. Prueba cualquiera durante 20 segundos antes de comprar', 'Ejecuta tus juegos Java de móvil desde archivos .jar', 'Escribe tus melodías y pon tu propia imagen de fondo', 'Estudio de juegos: crea tu propio juego pequeño'],
    n: ['CONVIENE SABER', 'Sin cuenta y sin anuncios', 'La radio, el tiempo y el chat con IA necesitan internet', 'No todos los juegos Java funcionan. No se incluye ninguno, tú añades tus archivos', 'La app está en inglés y turco'],
    e: 'Creado por MetaFrame Labs. Las emisoras son de SomaFM; esta app no está afiliada a SomaFM.' },
  'pt-BR': { t: 'RetroDeck OS: console de bolso', s: '25 jogos pequenos, rádio, desenho e mais em um console com suas teclas.',
    i: ['O RetroDeck transforma seu celular em um console portátil: a tela em cima, um direcional e dois botões embaixo.', 'Deslize o menu, abra um jogo ou app e aperte A.'],
    f: ['GRÁTIS', '5 jogos: cobrinha, blocos que caem, quebra-tijolos, corrida e tiro espacial', 'Rádio com 10 estações da internet', 'Desenho em 16 x 10 pontos, notas, calculadora, relógio, cronômetro, timer e previsão do tempo', 'Três teclados: direcional, teclas numéricas e teclado completo', '11 cores de console', `Chat com IA usando sua própria chave ou seu computador: ${AI}`],
    p: ['PRO: PAGUE UMA VEZ, SEM ASSINATURA', 'Mais 20 jogos: damas, 2048, sudoku, campo minado, quatro em linha, bombas no labirinto, batalha de tanques e outros', 'Todas as 112 cores de console. Teste qualquer uma por 20 segundos antes de comprar', 'Rode seus jogos Java de celular a partir de arquivos .jar', 'Escreva suas melodias e use sua própria imagem de fundo', 'Estúdio de jogos: crie seu próprio joguinho'],
    n: ['BOM SABER', 'Sem conta e sem anúncios', 'Rádio, previsão do tempo e chat com IA precisam de internet', 'Nem todo jogo Java funciona. Nenhum vem incluído, você adiciona seus arquivos', 'O app está em inglês e turco'],
    e: 'Feito pela MetaFrame Labs. As estações são da SomaFM; este app não é afiliado à SomaFM.' },
  'it-IT': { t: 'RetroDeck OS: console retrò', s: '25 piccoli giochi, radio, disegno e altro su una console con i suoi tasti.',
    i: ['RetroDeck trasforma il telefono in una console portatile: lo schermo in alto, una croce e due pulsanti in basso.', 'Scorri il menu, apri un gioco o un’app e premi A.'],
    f: ['GRATIS', '5 giochi: serpente, blocchi che cadono, rompi mattoni, corsa e sparatutto spaziale', 'Radio con 10 stazioni internet', 'Disegno su 16 x 10 punti, note, calcolatrice, orologio, cronometro, timer e meteo', 'Tre tastiere: croce, tasti numerici e tastiera completa', '11 colori di console', `Chat con l’IA con la tua chiave o il tuo computer: ${AI}`],
    p: ['PRO: PAGHI UNA VOLTA, NESSUN ABBONAMENTO', 'Altri 20 giochi: dama, 2048, sudoku, campo minato, quattro in fila, bombe nel labirinto, battaglia di carri e altri', 'Tutti i 112 colori di console. Prova quello che vuoi per 20 secondi prima di comprare', 'Avvia i tuoi giochi Java per cellulare da file .jar', 'Scrivi le tue melodie e usa una tua immagine come sfondo', 'Studio giochi: crea un piccolo gioco tutto tuo'],
    n: ['BUONO A SAPERSI', 'Nessun account e nessuna pubblicità', 'Radio, meteo e chat con l’IA richiedono internet', 'Non tutti i giochi Java funzionano. Non ne è incluso nessuno, i file li aggiungi tu', 'L’app è in inglese e turco'],
    e: 'Realizzata da MetaFrame Labs. Le stazioni sono di SomaFM; questa app non è affiliata a SomaFM.' },
  'ru-RU': { t: 'RetroDeck OS: карман-консоль', s: '25 маленьких игр, радио, рисование и другое на консоли со своими кнопками.',
    i: ['RetroDeck превращает телефон в портативную консоль: сверху экран, снизу крестовина и две кнопки.', 'Листайте меню, откройте игру или приложение и нажмите A.'],
    f: ['БЕСПЛАТНО', '5 игр: змейка, падающие блоки, разбивание кирпичей, бег и космический шутер', 'Радио с 10 интернет-станциями', 'Рисование на поле 16 x 10 точек, заметки, калькулятор, часы, секундомер, таймер и погода', 'Три набора кнопок: крестовина, цифры и полная клавиатура', '11 цветов консоли', `Чат с ИИ через свой ключ или свой компьютер: ${AI}`],
    p: ['PRO: ОДИН ПЛАТЁЖ, БЕЗ ПОДПИСКИ', 'Ещё 20 игр: шашки, 2048, судоку, сапёр, четыре в ряд, бомбы в лабиринте, танковый бой и другие', 'Все 112 цветов консоли. Любой можно примерить на 20 секунд до покупки', 'Запуск ваших Java-игр для телефонов из файлов .jar', 'Свои мелодии и своя картинка на фоне', 'Студия игр: сделайте собственную маленькую игру'],
    n: ['ПОЛЕЗНО ЗНАТЬ', 'Без регистрации и без рекламы', 'Для радио, погоды и чата с ИИ нужен интернет', 'Работают не все Java-игры. В комплекте их нет, файлы вы добавляете сами', 'Приложение на английском и турецком языках'],
    e: 'Сделано в MetaFrame Labs. Станции принадлежат SomaFM; приложение не связано с SomaFM.' },
  'zh-CN': { t: 'RetroDeck OS：口袋游戏机', s: '25 款小游戏、电台、画板等，都在一台自带按键的游戏机里。',
    i: ['RetroDeck 把手机变成一台掌上游戏机：上面是屏幕，下面是方向键和两个按钮。', '滑动菜单，打开游戏或应用，按下 A 即可。'],
    f: ['免费', '5 款游戏：贪吃蛇、下落方块、打砖块、跑酷和太空射击', '可收听 10 个网络电台', '16 x 10 点画板、记事本、计算器、时钟、秒表、计时器和天气', '三套按键：方向键、数字键和全键盘', '11 种机身配色', `用自己的密钥或自己的电脑进行 AI 聊天：${AI}`],
    p: ['PRO：一次付费，无需订阅', '再加 20 款游戏：西洋跳棋、2048、数独、扫雷、四子棋、迷宫炸弹、坦克大战等', '全部 112 种机身配色，购买前每种都可试用 20 秒', '用你自己的 .jar 文件运行 Java 手机游戏', '自己写旋律，用自己的图片做背景', '游戏工作室：制作属于你的小游戏'],
    n: ['使用须知', '无需注册，没有广告', '电台、天气和 AI 聊天需要联网', '并非所有 Java 游戏都能运行。应用不附带 Java 游戏，文件由你自行添加', '应用界面为英语和土耳其语'],
    e: '由 MetaFrame Labs 制作。电台来自 SomaFM，本应用与 SomaFM 没有关联。' },
  id: { t: 'RetroDeck OS: Konsol Saku', s: '25 gim kecil, radio, gambar, dan lainnya di konsol dengan tombol sendiri.',
    i: ['RetroDeck mengubah ponsel Anda menjadi konsol genggam: layar di atas, tombol arah dan dua tombol di bawah.', 'Geser menu, buka gim atau aplikasi, lalu tekan A.'],
    f: ['GRATIS', '5 gim: ular, balok jatuh, pemecah bata, lari, dan tembak-tembakan luar angkasa', 'Radio dengan 10 stasiun internet', 'Gambar di 16 x 10 titik, catatan, kalkulator, jam, stopwatch, timer, dan cuaca', 'Tiga set tombol: tombol arah, angka, dan papan ketik lengkap', '11 warna konsol', `Obrolan AI dengan kunci atau komputer Anda sendiri: ${AI}`],
    p: ['PRO: BAYAR SEKALI, TANPA LANGGANAN', '20 gim lagi: dam, 2048, sudoku, penyapu ranjau, empat sebaris, bom di labirin, perang tank, dan lainnya', 'Semua 112 warna konsol. Coba warna mana pun selama 20 detik sebelum membeli', 'Jalankan gim ponsel Java Anda dari file .jar', 'Tulis melodi sendiri dan pakai gambar sendiri sebagai latar', 'Studio gim: buat gim kecil Anda sendiri'],
    n: ['PERLU DIKETAHUI', 'Tanpa akun dan tanpa iklan', 'Radio, cuaca, dan obrolan AI memerlukan internet', 'Tidak semua gim Java berjalan. Aplikasi ini tidak menyertakan gim Java, Anda menambahkan file sendiri', 'Aplikasi tersedia dalam bahasa Inggris dan Turki'],
    e: 'Dibuat oleh MetaFrame Labs. Stasiun radio berasal dari SomaFM; aplikasi ini tidak berafiliasi dengan SomaFM.' },
};
Object.assign(T, more(AI)); // 18 more languages
const list = ([head, ...rows]) => `${head}\n${rows.map((r) => `• ${r}`).join('\n')}`;
export const L = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { title: v.t, shortDescription: v.s, fullDescription: [...v.i, list(v.f), list(v.p), list(v.n), v.e].join('\n\n') }]));
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let bad = 0;
  for (const [k, v] of Object.entries(L)) {
    const n = [v.title.length, v.shortDescription.length, v.fullDescription.length], ok = n[0] <= 30 && n[1] <= 80 && n[2] <= 4000 && T[k].f.length === 7 && T[k].p.length === 6 && T[k].n.length === 5;
    if (!ok) bad++;
    console.log(ok ? ' ' : '!', k, ...n);
  }
  if (process.argv[2]) fs.writeFileSync(process.argv[2], Object.entries(L).map(([k, v]) => `===== ${k} =====\n${v.title}\n${v.shortDescription}\n\n${v.fullDescription}\n`).join('\n'));
  console.log(bad ? `${bad} too long or incomplete` : 'all fit');
}
