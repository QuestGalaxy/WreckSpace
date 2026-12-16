import "./metrics.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const { sections: s, heap } = JSON.parse(
  readFileSync("artifacts/metrics.json", "utf8"),
);
const sales = heap.filter((x) => x.stage.startsWith("sale"));
const mines = heap.filter((x) => x.stage.startsWith("mine"));
const rows = [
  ["İlk açılış ve yaklaşma", s.cold],
  ["Yoğun Honeycore", s.dense],
  ["Tekrarların ilk 60 saniyesi", s.first60],
  ["Tekrarların son 60 saniyesi", s.final60],
  ["Tekrarların tamamı", s.loop],
];
const n = (v) => String(v).replace(".", ",");
const range = (a) =>
  n(Math.min(...a.map((h) => h.MiB))) +
  "–" +
  n(Math.max(...a.map((h) => h.MiB)));
const md = `# WreckSpace · Oynanabilir sürüm test raporu

13 Aralık 2026 • MacBook Pro M5 Pro, 48 GB, macOS 27.2.1

## Teslim

[Oyun](${readFileSync("artifacts/url.txt", "utf8")}) · [QR](phone.png) · [Statik derleme](WreckSpace-build.zip) · [Tekrar çalıştırma](../README.md)

[Cloudfall](cloudfall.png) · [Honeycore](honeycore.png) · [Prism Reef](prism-reef.png) · [Sunset Port](sunset-port.png) · [Satış](sale.png) · [Dar ekran](narrow.png)

[Kısa uçuş kaydı](gameplay.mp4) · [Kesintisiz tur](raw/tour.webm) · [Referans karşılaştırması](compare.png) · [Görsel notlar](../ART.md)

## Gerçek oyun döngüsü

Chrome üretim derlemesinde 844×390 ve 800×450 CSS piksel boyutlarında, DPR 1,5 ile iki ayrı dokunmatik tur oynandı. Tarayıcı görüntüleri sırasıyla 1266×585 ve 1200×675 piksel. Başlangıçtan hangara normal rotada iki tur da oyun saatiyle 194 sn sürdü. Deneme girdileri başlangıç dokunuşu, otomatik seyir, Honeycore’da basılı kazı, Prism Reef’te mıknatıs ve hangarda satıştı. Konum atlaması, test menüsü veya değiştirilmiş oyun durumu kullanılmadı.

Her iki satışta 65 kehribar, 11 prizma ve 4 ametist için 1.191 kredi kazanıldı. Kalkan 100, kargo 80/80 ile iniş yapıldı. Sonraki uçuş 0/80 kargoyla açıldı. Yenileme sonrasında 2.471 kredi okundu. [Geniş tur](tour.log) ve [dar tur](narrow.log) günlükleri her çekimdeki bölgeyi ve sayaçları içerir.

Kısa video iki canlı kayıttan alınmış gerçek hızdaki kesitlerden oluşur. Görüntüler 25 FPS, 844×390 ve sessizdir. Sesler oyunda Web Audio ile üretilir. [Dönüş](turns.png), [kazı](motion.png) ve [geçiş](travel.png) dizileri hareketli kayıttan alındı.

## Kare süresi

Chrome 159.0.8154.58, ANGLE Metal Apple M5 Pro. Test ekranı 844×390 CSS piksel, WebGL 1266×585. Kalite Q0 en yüksek profildir. Ölçümler tarayıcının requestAnimationFrame aralıklarını temel alır. Medyan FPS için 1000 değeri milisaniye cinsinden medyan kare aralığına bölündü. p95 en yakın üst sıra ile hesaplandı. Ölçüm tarayıcı kare planlamasını içerir. Ayrı bir GPU süre ölçeri kullanılmadı.

| Kesit | Süre (sn) | Kare | Medyan FPS | p95 (ms) | >50 ms | En uzun (ms) |
|---|---:|---:|---:|---:|---:|---:|
${rows.map(([label, a]) => "| " + label + " | " + [a.seconds, a.frames, a.medianFPS, a.p95, a.over50, a.max].map(n).join(" | ") + " |").join("\n")}

Yoğun bölümde basılı kazı boyunca nişan iki eksende tarandı. Ardından tek sayfa oturumunda ${sales.length} satış tamamlandı. Bu dayanıklılık testinde turu hızlandırmak için Shift, E ve duraklatma ekranındaki **Rotaya dön** kullanıldı. İlk ve son 60 saniye farklı rota kesitlerini içerebilir. Testin bir kısmında aynı Mac’te ekran kaydı ve diğer tarayıcı kontrolleri de çalıştı. [Ham kareler](results.jsonl), [ölçüm özeti](metrics.json) ve [tarayıcı günlüğü](bench.log) ayrı kaydedildi.

### Bellek

Chrome performance.memory.usedJSHeapSize ile ilk ve son kazı sonrasında ${n(mines[0].MiB)} ve ${n(mines.at(-1).MiB)} MiB ölçüldü. İlk ve son satıştan sonra ${n(sales[0].MiB)} ve ${n(sales.at(-1).MiB)} MiB görüldü. Satış örneklerinin aralığı ${range(sales)} MiB. Çöp toplama zorlanmadı. Anlık JS yığını ölçümleri GPU belleğini ve tüm tarayıcı sürecini kapsamaz. Bu süre tek başına uzun vadeli bellek sızıntılarını dışlamaz.

### Sıçramalar ve kalite

Uzak gövdelerin bölüm geometrisi her karede gövde başına iki bölümle sınırlandı. Limanın görünmeyen hacmi azaltıldı. İlk denemede 66.948 hücre içeren liman son tasarımda 49.179 hücreye indi. İlk yüklemede 50 ms üzeri gecikme kaldı. [Ayrı başlangıç profili](startup.json) üç açılışta sırasıyla 228,6, 72,8 ve 72,7 ms uzun animasyon karesi gösterdi. İlk örnekte bunun yaklaşık 179 ms’si ilk oyun karesi geri çağrısına ait. İlk çizim sırasında geometri ve shader hazırlığı da yapılır. Sıcak açılışlar daha kısa sürdü.

- Yazılımsal GPU denemesinde SwiftShader ile 800×450 CSS piksel ve DPR 1 kullanıldı. 15 saniyelik Cloudfall uçuşunda 581 kare, 30,0 medyan FPS, 33,4 ms p95 ve 50 ms üzeri 5 kare ölçüldü. İç çözünürlük Q2’de 600 piksel genişliğe düştü. [Ayrıntı](software.log).
- Playwright WebKit 27.2 ile Mac üzerinde 844×390 ve DPR 2’de ilk uçuş, hızlanma, 9 küp toplama ve duraklatma geçti. [Görüntü](webkit.png) ve [günlük](webkit.log).
- **Fiziksel telefon performansı doğrulanmadı.** Galaxy S24+, Android Chrome ve iPhone Safari’de cihaz sıcaklığı, uzun süreli FPS, titreşim ve gerçek dokunma gecikmesi ölçülmedi.

## Diğer doğrulamalar

- Temiz npm ci, TypeScript denetimi ve Vite üretim derlemesi geçti. Ana JS dosyası yaklaşık 565 kB ve gzip ile 146 kB. Vite 500 kB paket boyutu uyarısı verdi. [Derleme](server.log).
- [Sekiz otomatik test](unit.log) bölüm sınırı, farklı kesimler, yeniden kazı, tünel, malzeme ve değer korunumu, çift satış, fazla yük, kopuş sonrası farklı yaklaşmalar, iki kanattan toplama, kalkan, korumalı halka ve boş inişi kapsar.
- [Girdi testi](qa.log) üç parmak, basılı sürükleme, iptal, beş boyutta kontrol sınırları, yön değişimi, sesin durması ve devamı, tercihlerin saklanması ve yeniden başlatmayı kapsar. Başsız tarayıcıda dondurma tek başına görünürlük değişimi üretmedi. Ayrıca [pencereli Chrome’da sekme değiştirme](tab.log) ile odak kaybı ve temizlenmiş kazı durumu doğrulandı. [Üçlü giriş](multitouch.png) ve [duraklatma](pause.png).
- [LAN kontrolü](lan.log) QR’ı geri okudu, sunulan üç dosyayı yerel çıktıyla bayt bayt karşılaştırdı. Kaynak, geliştirme istemcisi, ortam dosyası ve rapor yolları 404 verdi. Deneme aynı Mac’in ağ adresinden yapıldı. İkinci cihazdan Wi-Fi erişimi denenmedi.

## Kalan görsel ve teknik sınırlar

Cloudfall için ek yoktu, sahne yazılı tarifle tasarlandı. Diğer üç referansa göre Honeycore daha simetrik, prizma camları daha opak, liman mimarisi ve bulutlar daha sade. Gerçek zamanlı kırılma yerine yüzey parlaması kullanılıyor. Bazı uzak geometrilerin görünür hâle geldiği an seçilebiliyor. Gemi çarpışması merkez hattındaki ışına dayanır, kanat uçları dar geçitlerde kayaya girebilir. Büyük parça sayısı sınırlandığında fazla bileşenler ayrı gövdeye taşınmadan aynı gövdede kalır. Uzak gökyüzü dekoru ve hareketli çevre efektleri ekonomik veya fiziksel gövdeler değildir.
`;
if (process.argv.includes("--finish")) {
  assert.ok(
    s.loop.seconds >= 600 && s.dense.seconds >= 60 && sales.length >= 2,
  );
  assert.ok(s.loop.resolutions.length === 1 && s.loop.resolutions[0] === 1266);
  assert.ok(
    readFileSync("artifacts/bench.log", "utf8").includes(
      "reload " + sales.at(-1).cash,
    ),
  );
  writeFileSync("artifacts/REPORT.md", md);
}
