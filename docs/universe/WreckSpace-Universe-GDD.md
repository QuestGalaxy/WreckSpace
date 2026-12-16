# WreckSpace Universe
## Oyun Tasarım Belgesi
**GDD 1.1 · 16 Aralık 2026 · Tasarım önerisi · V40 Genesis ve sonrası**

Aurora’da küçük bir istasyonun son çalışan gemisini devral. Parçaladığın ilk asteroidin demiriyle ışıkları yak. Yüz saat sonra aynı iskeleden ayrıldığında uzakta kendi kurduğun limanların ışıkları görünsün.

Fiziksel evrenin tamamı parçalanabilir küplerden oluşur. Yalnızca serbest kalmış toplanabilir madenler, paralar ve benzeri ödüller farklı geometri kullanabilir.

Belge dili Türkçe. Oyuncuya gösterilecek metinler İngilizce. Sayısal değerler prototipin başlangıç ayarlarıdır. Mevcut sürümle farklar ve geçiş planı son bölümde yer alır.

## 01 · Bir bakışta oyun
**Tek bir kalıcı evren. Gezegenden uzaylıya kadar her fiziksel varlık küplerden oluşur ve son küpüne kadar parçalanabilir.**

### Oyuncunun her an yanıtlayacağı üç soru
Nereye gidiyorum? Pusulada tek hedef, açık mesafe ve tahmini varış süresi var. Neden gidiyorum? Hedef kartında getireceğim kaynağın hangi şeyi tamamlayacağını görüyorum. Şimdi dönsem ne kazanırım? Kargo ekranı, üs stoğunu ve dönüşte bitirebileceğim projeleri birlikte gösteriyor.

| Ölçek | Oyuncunun kararı | Kalıcı iz |
|---|---|---|
| 10 saniye | Damarı açmak mı, düşen çekirdeği yakalamak mı? | Ambardaki gerçek yük |
| 2 dakika | Sinyale sapmak mı, rotada kalmak mı? | İşaretli bir enkaz veya kurtarılan pilot |
| Bir sefer | Bir odacık daha mı, güvenli dönüş mü? | Yeni modül veya binanın görünen parçası |
| Bir akşam | Ağır yük mü, uzak keşif mi? | Gemi düzeni, üs silueti ve harita |
| Bir ay | Hangi sistemi ikinci evim yapacağım? | Kendi ticaret ve ikmal ağı |

### Ana ekrandan dünyaya
İlk açılışta tek büyük eylem “Start in Aurora”. Sonraki girişlerde “Continue · Honeycore” gibi gerçek konum görünür. Ayarlar, erişilebilirlik ve kayıt yönetimi ikincil eylemlerdir. Hangar iskelededir. Hikâye telsizden gelen bir işarettir. Boss karşılaşması dünyada bulunur.

### Bir seferin iç mantığı
Bir hedef sabitle. Uçuşta bir ipucunu takip et. Yüzeyde hangi katmanı açacağını seç. Aldığını ambarda gör. Kargoyu eve getir. Yatırımını doğrudan istasyonda veya gemide gör. Önceki yolculukta yapamadığın bir şey için yeniden kalk.

### İlk sürümün sınırı
V40’ın teslim alanı Cloudfall, tek kişilik yerel kayıt, dört gezegen, bir kuşak ve bir üs. 64 sistem, ticaret ağı ve 100 saatlik ilerleme uzun vadeli hedeftir. Tüm oyuncular aynı galaksi düzeniyle başlar. Zaman, envanter ve yapılan değişiklikler her kayıt için ayrıdır.

## 02 · Oyunun tasarım sözleşmesi
**Oyuncunun en değerli hatırası, kendi verdiği bir kararla değişen bir yer olmalı.**

### Altı değişmez kural
- Her şey küplerden oluşur ve parçalanır. Gezegen, canlı, uzaylı, gemi ve üs aynı kurala uyar. Yalnız serbest ganimet farklı biçim alabilir.
- Uçuşta serbestlik. Bir işaretin peşinden gidip yarıda bırakmak serbesttir. Görev kabulü, görünmez duvar ve zorunlu koridor yoktur.
- Her değerli parça okunur. Düşen bir nesnenin alınabilir, tehlikeli veya dekoratif olduğu şekli ve sesiyle anlaşılır. Dekor kıvılcımı ödül gibi havada asılı kalmaz.
- Mesafe anlamlıdır. Bir gezegenden diğerine en hızlı yasal rota bile en az beş dakika sürer. Yakın çevrede 90 saniyelik işler de vardır.
- İlerleme görünürdür. Bir modül geminin davranışını, bir bina istasyonun siluetini, bir keşif haritanın sunduğu bilgiyi değiştirir.
- Ara vermek güvenlidir. Çevrimdışıyken saldırı, vergi, bozulma veya kaçırılmış günlük ödül cezası yoktur.

### Üç oyuncu için aynı dünya
| Oyun tarzı | İlk anlamlı seçim | Sefer sonunda tatmin |
|---|---|---|
| Gezgin | Yeni bir sinyali haritada işaretler | Geçidi kaydeder, tür kataloğunu açar |
| Usta | Damardaki kırılma çizgisini izler | Daha az ısıyla saf çekirdek çıkarır |
| Kurucu | Geminin yükünü projeye ayırır | İskelede ikinci kanadın açılışını görür |

### Neyi kapsam dışında tutuyoruz?
İlk sürümde yaya karakter, zorunlu çevrimiçi hesap, oyuncular arası savaş, gerçek zamanlı açık artırma, günlük giriş serisi ve zorunlu yakıt yok. Gelecekte ortak uçuş eklenirse aynı gezegen kimlikleri kullanılabilir. Envanter yetkisi ve ortak dünya kayıtları ayrı bir tasarım kararı gerektirir.

### Başarı işareti
İlk dönüşün ardından oyuncuya “Şimdi ne yapmak istiyorsun?” diye sorulduğunda, kendi seçtiği bir hedefi ve ona ulaşmanın en az bir yolunu söyleyebilmesi.

## 03 · Aurora galaksi haritası
**Sekiz kol, her kolda sekiz sistem ve her sistemde dört gezegen. İlk galakside 256 sabit gezegen adresi var.**

| Kol | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Dawn | A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 |
| Reef | B1 | B2 | B3 | B4 | B5 | B6 | B7 | B8 |
| Glacier | C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
| Ember | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 |
| Veil | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 |
| Grove | F1 | F2 | F3 | F4 | F5 | F6 | F7 | F8 |
| Ruins | G1 | G2 | G3 | G4 | G5 | G6 | G7 | G8 |
| Crown | H1 | H2 | H3 | H4 | H5 | H6 | H7 | H8 |

### Haritayı okuma
Başlangıç A1 Cloudfall. Sayılar kolun derinliğini, harfler çevresel yönü verir. Aynı kolda komşu derinlikler bağlıdır. 1, 4 ve 8. halkalarda komşu kollar birbirine bağlanır. H ile A komşudur. Merkezde yerleşilemeyen bir pulsar vardır. A1–A2 ve A1–B1 alternatif ilk yollardır.

### Rota kuralları
İlk Gate ile 1. halka ve 2. derinlik kullanılabilir. 3–4 için iki ayrı sistemde tamamlanmış araştırma, 5–6 için bir Outpost ve bir konvoy teslimatı, 7–8 için Archive gerekir. Bu koşullar yalnızca sistem geçidine uygulanır. Gezegen yüzeyinde tek yönlü kapı yoktur.

### Adres sözleşmesi
A1-3, Cloudfall’ın üçüncü gezegeni Frost Nova’dır. aurora.csv her adresi isim, aile, boyut, tehlike, yerel konum, imza kaynağı ve üretim tohumu ile tanımlar. Atlas üretim taslağıdır. 256 ayrı el yapımı dünya üretildiği anlamına gelmez.

## 04 · Cloudfall ve ilk dört rota
**İlk bakışta tek parlayan nokta eve ait. Radar onarılınca dört ayrı renk ve siluet ortaya çıkar.**

| Yer | Yerel konum | Tek yön | Sıra dışı özellik |
|---|---|---|---|
| Haven istasyonu | 0, 0, 0 | Merkez | Açık tersane ve kırık ışık halkası |
| Hurda kuşağı | 0,5 / 0 / 0 | 30 sn | Güvenli demir damarları |
| Honeycore | 5, 0, 0 | 5 dk | İçinden ışık sızan altın kabuk |
| Prism Reef | 0, 8, 0 | 8 dk | Kırık turkuaz halka ve şelaleler |
| Frost Nova | −12, 0, 0 | 12 dk | Çift buz örtüsü ve kutup ışığı |
| Lava Core | 0, −18, 0 | 18 dk | Siyah kabuk altında nabız gibi parlayan lav |

### Serbest uçuş geometrisi
Bir koordinat birimi başlangıç hızında bir seyir dakikasıdır. İstasyon ve gezegenler sabit referans noktalarıdır. Gezegenler kendi eksenlerinde döner. Rota uzaklığını yörünge hareketi değiştirmez. Temsilî disk boyutları gerçek çarpışma yarıçapını göstermez.

Honeycore’dan Prism Reef’e merkezler arası düz uçuş kök 89, yaklaşık 9,43 dk. Üsten geçmek 13 dk. Dolayısıyla dolu ambarda erken dönmek, iki hedefi bir seferde birleştirmekten farklı bir karardır.

### Ufuk ve yaklaşma
Son 45 saniyede gezegenin atmosferi görüşü doldurur. Son 15 saniyede giriş penceresi, yüzey tehlikesi ve en yakın güvenli sırt gösterilir. Yüzeyden ayrılınca aynı istasyon işareti ufukta kalır. Uçuşun hiçbir adımı mod seçicisine dönmez.

## 05 · Mesafe ve yolculuğun ritmi
**Uzun yolculuğu oyuncu seçer. Yolda yapacağı işlerin sayısını da oyuncu belirler.**

### Mesafe sözleşmesi
Bir gezegenin keşif sınırı merkezden en fazla 0,5 birim. Her sistemde dört hedef dik eksenlerde ve yarıçapları en az 5, 8, 12, 18. En yakın iki sınır arasındaki mesafe en az 8,43 birim. Uzayda bütün hız etkileri dahil tavan başlangıç hızının 1,60 katı. Bu durumda en kısa doğrudan uçuş yaklaşık 5 dakika 16 saniye sürer. Zamanı doldurmak için görünmez bekleme uygulanmaz.

Sistem kapıları yalnızca merkezde. Komşu merkezler arası koridor 90 saniye, hız bonusları bu bölümü etkilemez. En yakın iki uzak sistem gezegeni arasında alt sınır 2 × 4,5 / 1,60 + 1,5 = 7,125 dakika. Röleler rota bilgisi sağlar. Anında oyuncu ışınlama yoktur. Kurtarma kişisel üsse döner ve normal sefer sayılmaz.

| İlk beş dakikadaki pencere | Oyuncunun gördüğü | Seçim |
|---|---|---|
| 0–30 sn | İstasyon geride, kuşak önde | Doğrudan geç veya cevher al |
| 30–90 sn | Kırık bir yük kapsülü | 20 sn ayır ve tarama verisi bul |
| 90–165 sn | İkiye ayrılan altın parçacık izi | Güvenli hat veya dar kemer |
| 165–240 sn | Uzakta bir sürü ve yardım frekansı | İzle, işaretle veya devam et |
| 240–300 sn | Kabuk çatlağı ve iki giriş | Kolay yüzey veya derin mağara |

### Kısa oturum
İki dakikada kuşaktan numune alınabilir. Beş dakikada bir tamir tamamlanabilir. Uzun rotada kaydedip çıkmak serbest. Otomatik seyir elle dönüşte, ateşte, engelde veya hedef kaybında bırakır. Oyuncu dönene kadar gemi tehlikeye doğru yol almaz.

## 06 · Atlası yaşayan dünyalara çevirmek
**Her gezegene bir siluet, bir yerel kural, bir canlı ilişkisi ve geri dönme sebebi verilir.**

| Aile | Uzaktan okunacak işaret | İlk keşif eylemi | İmza |
|---|---|---|---|
| Honey | Altın fay çizgileri | Rezonans veren kabuğu ayır | G |
| Reef | Turkuaz halka | Mercan ışığını takip et | K |
| Frost | Beyaz çift kutup | Buz altı yankısını haritala | C |
| Lava | Yanan çatlaklar | Soğuma penceresinde örnek al | M |
| Veil | Eksik görünen disk | İki sinyali karşılaştır | Q |
| Grove | Yeşil kök kemerleri | Kökün gölgesinde cevher bul | I |
| Ruins | Yörüngede kırık kuleler | Üç kabartmayı eşleştir | A |
| Storm | Hareketli bantlar | Fırtına gözüne eşlik et | N |

### Ölçek ve çeşit
S, M, L ve XL için ilk geçişte sırasıyla 3, 5, 8 ve 12 önemli alan hedeflenir. Bir standart yük için yalnızca üç alan yeterlidir. Diğerleri tür, kozmetik, alternatif rota ve tarih içerir. Büyük gezegen küçük telefonda aynı anda daha fazla geometri çizdirmemeli.

### Tohumdan yerel kimliğe
Sabit tohum, aile ve boyuta bağlı olarak ana kaya silueti, renk uyumu, oluşum sırası, nadir anıt ve göç rotası seçilir. Aynı sistemde aynı ana siluet iki kez kullanılmaz. Her 16 gezegenlik kümede en az bir elle tasarlanmış keşif bulunur. Bulunmayan tasarım atlas satırında üretime hazır kabul edilmez.

### Keşif yüzdesi
İlk yakın tarama %10, üç coğrafi işaret toplam %30, iki davranış gözlemi toplam %20, yerel sır %25 ve numunenin üsse ulaşması %15. Her işaret bir kez sayılır. Küçük gezegende aynı alan birden fazla gözlem barındırabilir. %100 için tüm kayayı tüketmek gerekmez.

## 07 · Honeycore / A1-1
**İlk gezegen oyuncuya tek bir şey öğretir. Bir kayanın nereden kırıldığı, içinden ne çıkacağını değiştirir.**

### İlk yaklaşma
Koyu mor bir kabuk, limon yeşili üst tabaka, ortada sıcak altın ışığı. Geminin iki kanadı arasına alabileceği kadar geniş bir çatlak, oyuncuyu girişe yönlendirir. Yaklaştıkça ışık, görüşü kapatmadan küp yüzeylerine yansır. İlk örnek her zaman açıkta görünür.

| Alan | Oyuncu eylemi | Dünya tepkisi |
|---|---|---|
| Sunlip | İki parlak birleşimi kır | Kabuk iki büyük parçaya ayrılır, ilk 16 birim çıkar |
| Amber Vault | Ayrılan bloğun ardına gir | Saklı damar açılır, 16 birim ve yuva sesi |
| Wax Arch | Kemerin zayıf tabanını tarayıp kes | Kemer yavaşça döner, son 16 birim serbest kalır |

### Ekosistem ve karar
Amber Mite parlak damarların çevresinde gezinir. Cevher çıkarmak onu kısa süreliğine kaçırır. Takip edersen gizli bir kabuk bulursun. Kraliçe yaklaşınca küçük canlılar aynı anda saklanır. Kovanı zorlamak yeni bir titreşim dalgası doğurur. Dış rotayı izlemek aynı temel malzemeye daha sakin erişim verir.

### Geri dönüş sebebi
İlk standart seferde 24 I, 12 G, 8 K, 4 A elde edilir. Kargo podu kurulduktan sonra ilk tünelin ardındaki yan odaya geri dönülebilir. Radar verisi eski geçidi hatırlar. Queen Honey, üç kovan yankısı kaydedildikten sonra çağrılabilir. İlk ödülü altın kanat deseni ve bir arşiv kaydıdır.

### İlk oynanış kontrolü
Kabuğu tünel açarak veya iki yandan ayırarak geçmek mümkün olmalı. Zorunlu parça kayanın içinde kilitlenirse en yakın açık yüzeye taşınır. Oyuncu 10 saniye içinde hangi parçayı aldığını ve Hangar’a ne kadar kaldığını görebilmeli.

## 08 · Prism Reef / A1-2
**Kırdığın mercan, bir sonraki geçişin ışığını belirler.**

### Yaklaşma ve atmosfer
Mor kayalar üzerinde şeffaf kristaller, turkuaz köprüler ve küp şelaleler. İlk iki adanın arasında belirli aralıklarla aydınlanan bir yol var. Oyuncu tarama yaptığında her atım bir sonraki adaya uzanır. Renk algısına bağlı kalmamak için dalgaya yön veren üçgen işaretler eşlik eder.

| Alan | Etkileşim | Sonuç |
|---|---|---|
| Lantern Shelf | Işığı takip ederek kayayı ayır | İlk K ve A örnekleri |
| Mirror Pools | Havuzdaki iki yansımayı hizala | Sessiz yan geçit ve davranış kaydı |
| Tide Well | Akıntı durduğunda tabana dal | Soğutucu için C cepleri, 48’lik yük tamamlanır |
| Nursery | Bir mercan kökünü sağlam bırak | Sonraki gelişte yeni ışık kemeri |
| Glass Spine | İki kırık vericiyi birleştir | Frost Nova’daki gömülü sinyalin çözümü |

### Ekosistem ve karar
Prism Ray sürüsü, sağlam dallar arasında hareket eder. Başındaki halka açıldığında yeni bir dalın büyüyeceği anlaşılır. Bir dalı erken kırmak isteğe bağlı bonus cevher verir ve o daldaki doğal işaretlemeyi devre dışı bırakır. Manuel tarama yolu her zaman çalışır. Bütün dalları kaybeden oyuncu filiz bırakabilir.

### Verim ve ikinci sefer
Standart yük 10 I, 6 G, 16 K, 8 A, 8 C. Lab için ilk soğutucu burada üretilir. Geri dönüşte önceki filizin gelişmiş halini ve Glass Spine altındaki ikinci yolu görmek hedeflenir. Dallanma ve büyüme yalnızca aktif oyun süresinde işler. Kritik numune yinelenebilir bir görev noktasında kalır.

## 09 · Frost Nova / A1-3
**Yüzeyde sessizlik var. Altındaki boşluğu ses, titreşim ve çizgiler ele veriyor.**

### Üç katman
Üstte rüzgârla cilalanmış buz levhaları var. Orta katmanda yarı saydam kristaller ve sıkışmış hava odaları bulunuyor. Altta eski bir terminal ve hareketsiz görünen dev bir canlı var. Harita her katman için en son güvenli çıkışı kaydediyor.

| Alan | Kural | Karşılık |
|---|---|---|
| White Steps | Kalın buzda kısa yankı | Taramayla ince tabakayı seç |
| Echo Lake | Sırayla çatlayan altı levha | Üç geçerli açıklıktan birine gir |
| Deep Bell | Uzun süre gölgede kalınca buzlanma | Sıcak bacanın akımında çözül |
| Sealed Dock | Kayıp kargo işareti | Çözülmüş terminalden pilot günlüğü al |

### Çevre baskısı
Gölgede 20 saniye sonra don göstergesi belirir. Ardından saniyede 2 puan dolar. 70’te turbo süresi yarıya iner, 100’de çıkarma durur. Seyir ve çıkış açık kalır. Sıcak bacada saniyede 10 puan çözülür. İlk güvenli arazide iki baca birbirine en fazla 15 saniye uzaklıktadır.

### Yaşam ve dönüş
Buzun altındaki Bellback gölgesi nabızla hareket eder. Yaklaştığında rezonans çizgisi sapar. İki farklı nefes deliğini gözlemlemek tür kaydını tamamlar. Çıkış kapanırsa yüzeye giden bir acil baca otomatik açılır.

Standart yük 12 I, 6 G, 6 K, 4 A, 16 C, 4 N. Shield ve Cooler kurulumu bir sonraki sıcak gezegen için hazırlıktır. İkinci ziyarette derin terminalin kaydı Prism Reef’teki kayıp geminin koordinatını verir.

## 10 · Lava Core / A1-4
**İlk büyük risk kararı. Kargo güvende mi, bir lav döngüsüne daha değer mi?**

### Yaklaşma ve yüzey
Koyu bazalt adalar turuncu kanallarla ayrılır. Isı sütunları döngüden üç saniye önce genişler. Yüzeydeki güvenli taşlar beyaz çizgili, tehlikeli kabuklar zikzaklıdır. Radar her zaman en yakın soğuk sırtı gösterir.

| Bölge | Tehlike ve çözüm | Kazanç |
|---|---|---|
| Black Shore | Soğuk siperlerden örnek topla | Temel yük ve ilk M damarı |
| Pulse Trench | 12 sn açık, 8 sn taşkın | Taşkın sonrası açığa çıkan çekirdek |
| Heart Shelf | Açık ısıda kısa geçiş | İlk iki Q ve özel bir yayın |
| Cinder Ring | İsteğe bağlı yüksek ısı | Motor izi için pigment |

### Isı ve erişilebilirlik
Dış kabuk herkese açık. Sıcak bölgede saniyede 8 ısı, siper altında saniyede 12 soğuma. Cooler I ile ısı kazanımı %20 azalır. 75’te gösterge ve ses uyarır. 100’de çıkarma kapanır ve son güvenli sırta geri çekilme önerilir. Dış görevler için donanım zorunlu değildir. Derine erken giden oyuncu dilerse iki kısa geçiş yapar.

### Canlı ve kalıcı karar
Cinder Skipper taşkın başlamadan önce yuvasına döner. Davranışını öğrenen oyuncu ikinci bir güvenli geçit bulur. Kovan çevresini kırmak yerine taşkınla taşınan cevheri yakalayabilir. Tek seferlik harita kaydı ve cevher ödülü ayrı tutulur.

Standart yük 10 I, 6 G, 4 K, 4 A, 4 C, 12 M, 6 N, 2 Q. Önceki seferlerin bakiyesiyle iki X bileşeni üretilebilir. Oyuncu Foundry ve Bay’i kurabilir veya bir X’i motor için ayırabilir. Seçimin sonraki sefere etkisi onaydan önce görünür.

## 11 · Parçalanma ve toplama
**Küp kırıldığında oyuncu kırılma noktasını, alabileceği parçayı ve parçanın ambara ulaştığı anı ayırt edebilmeli.**

### Nesne sözleşmesi
| Nesne | Görsel dil | Davranış |
|---|---|---|
| Taşıyıcı kaya | Mat, iri kademeler | Destek kesilince bağlı kütle ayrılır |
| Kaynak damarı | İçten ışık, kaynak simgesi | Kazılınca sayılı ödül çıkar |
| Rezonans çekirdeği | İki titreşim halkası | Kısa zincirleme ayrılma başlatır |
| Ganimet | Sabit köşe işareti, net siluet | Toplanır, sayaç artar, iz kaybolur |
| Geçici toz efekti | Küçük, soluk, işaretsiz | En geç 0,8 sn içinde söner |
| Tarihî nesne | Kesintili tarama çerçevesi | Kırılırsa kayıt enkazdan okunur |

### Bir isabetin zamanlaması
- 0–60 ms hedefinde temas yüzeyi kısa süre parlar. Kontrol cevabı aynı simülasyon adımında başlar.
- 60–220 ms arasında komşu yüzeylerde çatlak ilerler. Büyük kopuşlarda iki veya üç iri kütle kendi ağırlık merkezleri etrafında döner.
- 220–900 ms arasında ana parçalar uzaklaşır. Ganimet kısa süre sonra sabitlenir. Mıknatıs etkinse yay çizerek gemiye gelir.
- Alım anında “+4 Iron · 12/16” görünür. Doluluk varsa “Cargo full · Mark cache” çıkar. Toplanmamış nesne bakiyeye girmez.

### İstismar ve performans
Ödül miktarı ilk üretimde damar kimliğine bağlanır. Kütleyi on parçaya ayırmak toplam rezervi artırmaz. Birbirine yakın aynı tür on küp tek işarete ve sayaca dönüşebilir. Düşük grafik ayarında geçici toz azaltılır, ödül ve delik şekli korunur. Kayıt yükleme, aynı paketi ikinci kez üretmez.

## 12 · Evrenin fizik kuralı
**Evrende fiziksel olarak karşılaştığın her şey küplerden oluşur. Her küp kırılabilir. Bir bütün, parçaları ayrıldığında gerçekten değişir.**

### Aynı kural her ölçekte
| Fiziksel varlık | Küp düzeni | Parçalandığında |
|---|---|---|
| Gezegen, uydu ve asteroid | Yüzey, katman, damar, boşluk, çekirdek | Tünel açılır, kıtalar ayrılır, yörüngede kalıntı kalır |
| Ağaç, mercan ve mantar | Kök, taşıyıcı gövde, uç kümeleri | Kırılan dal düşer, kalan kök büyümeyi sürdürür |
| Canlı, uzaylı ve boss | Eklemli küp kümeleri, kabuk, duyargalar | Kaybedilen parçaya bağlı davranış değişir |
| Pilot gemisi ve drone | İç omurga, motor, yüzey modülleri | Kırık siluet, işlev kaybı ve onarım ihtiyacı |
| İstasyon, terminal, tarihi eser | Yapısal bağlantılar ve işlevsel bölümler | Hizmet kesilir, enkaz ve kurtarma kaydı kalır |
| Kargo kasası, kapı ve küp atış | Kilit, bağlantı veya tek hücre | Kasa açılır, geçit boşalır veya atış havada dağılır |
| Lav, su ve uzay bulutu | Hareket eden veya dağılan küp hücreleri | Akış yön değiştirir, boşluk açılır, parçalar savrulur |
| Yıldız ve uzaktaki gökcismi | Ölçekli küp kümeleri ve enerji katmanları | Erişildiğinde katmanlar ayrılabilir |

### Görsel istisnanın sınırı
Yalnızca alınmak üzere serbest kalmış maden, para ve benzeri ganimet farklı bir siluete sahip olabilir. Örneğin kaya içindeki altın damarı küptür. Ayrılan ödül küçük bir altın prizmaya dönüşebilir. Aynı damar henüz yerindeyken küresel bir nesne gibi çizilemez.

Serbest ödül kırılırsa kalan değeri alt parçalara bölünür. Tek birimlik son parça dağılırsa o birim tüketilir. Zorunlu görev ipucu her zaman arşivden okunabilir.

Işık, gölge, kamera parlaması, rota çizgisi, harita ikonu ve arayüz fiziksel nesne değildir. Katı bir cisim gibi görünen arka plan maketi, düz yüzeyli gezegen, kırılmayan dekor ve görünmez çarpışma duvarı kullanılmaz. Çarpışması olan her şeyin parçalanma cevabı vardır.

## 13 · Küpün yaşam döngüsü
**Bir parçanın şekli, bağlı olduğu komşular ve taşıdığı işlev birlikte saklanır. Her vuruş aynı kuralları izler.**

### Hücreden parçaya
1. Temas. İsabetin değdiği gerçek hücre bulunur. Materyal, dayanım ve önceki çatlak durumuna göre kalan dayanım hesaplanır. Her malzeme sonlu dayanımlıdır.
2. Kırılma. Kaybolan hücreler çizim ve çarpışma verisinden aynı işlemde çıkar. İçeride kalan yüzler görünür. Henüz ayrılmamış malzeme yerinde kalır.
3. Bağ kopması. Yalnız ortak yüzü olan altı yön bağlantı sayılır. Köşeden değen parçalar ayrı kütledir. Eklem ve kenetler kendi fiziksel bağlantı hücreleriyle temsil edilir.
4. Hareket. Kopan küme ağırlık merkezini, önceki hızını ve dönüşünü devralır. Atmosferde düşer, uzayda sürüklenir. Büyük parça yeniden kırılabilir.
5. Sonuç. Kaynak payı bir kez belirlenir. Ayrılan modül işlevini kaybeder. Görev olayı, dünya değişikliği ve varsa ödül aynı işlem kimliğine bağlanır.

### Test için malzeme ölçeği
| Malzeme | Örnek dayanım | Temasta okunacak ipucu |
|---|---|---|
| Yaprak, spor, ince buz | 1 | Küçük küp kümesi dağılır |
| Kaya, kabuk, mercan | 3 | Basamaklı çatlak ve koyu iç kenar |
| Gövde plakası, bazalt | 6 | İkinci katman ve titreşen bağlantı |
| Çekirdek kafesi | 12 | Derin ışık, yavaş ayrılan iri kütle |

Bir temel isabet bir dayanım birimi değerindedir. Büyük araç daha fazla hücreyi etkileyebilir. Tarama doğal fayları gösterir. Başlangıç aracıyla da her malzemede kalıcı iz açılabilir. Büyük varlığı bölmek için bütün kütleyi tek tek temizlemek gerekmez.

## 14 · Bir gezegen nasıl parçalanır?
**Honeycore’un ortasından geçen bir tünel açabilir, kabuğun bir bölümünü koparabilir, yeterince ilerlersen gezegeni tümüyle dağıtabilirsin.**

### Gerçek hacim
Gezegen, merkezden uzaklığa göre hücreleri dolu veya boş seçilen üç boyutlu bir kütledir. Uzaktan yuvarlağa yaklaşan basamaklı siluet, yakında tek tek küplere ayrılır. Bir yüzeyin altında gerçekten devam eden manto ve çekirdek vardır. Tünelin karşı ucundan yıldızlar görünür ve gemi açıklıktan geçebilir.

| Aşama | Honeycore örneği | Harita karşılığı |
|---|---|---|
| Sağlam | Çim, ağaç, mor kabuk, altın damar | Honeycore |
| Oyulmuş | İki giriş arasındaki iç boşluk birleşir | Oyuncunun açtığı geçit |
| Bölünmüş | İki yarıyı bağlayan son köprü kopar | Aynı adres altında iki kütle |
| Dağılmış | Çekirdek ve çevre bağları çözülür | Honeycore Debris Field |
| Tükenmiş | Son kalıcı parça da parçalanır | Eski konum ve araştırma kaydı |

### Oyuncunun iradesi
Sıradan bir kazı, gezegenin kendiliğinden yok olmasına yol açmaz. Önce yerel destekler kırılır. Kritik bağlantı kalınca tarayıcı “Last support · Planet will split” uyarısı verir. Geniş alanı tek hamlede etkileyen işlemler basılı tutularak onaylanır. Uyarı, son parçayı dokunulmaz yapmaz.

### Adres ve ekosistem
Kopan kıtalar kendi ağaçlarını, yuvalarını ve mağaralarını taşır. Büyük parçalar özgün adresin yörünge bölgesinde kalır. Harita ilk koordinatı ve yaşayan parçaların konumlarını ayrı gösterir. Aynı gövdenin iki yarısı iki yeni gezegen sayılmaz. Beş dakikalık seyahat kuralı farklı gezegenlerin sabit keşif bölgeleri arasındadır.

## 15 · Canlılar ve uzaylılar
**Bir canlının gövdesindeki eksik küp, sonraki harekette okunur. Uzaylılar, evcil yardımcılar ve dev yaratıklar da aynı fizik kurallarına uyar.**

### Hareket dili
Omurga, gövde, baş, kanat, bacak ve duyargalar ayrı küp gruplarıdır. Eklemler bu grupları döndürür. Dönüş sırasında küpler esnemez. Temas anında isabet yerel hücreye dönüştürülür. Eklem tabanı koparsa altındaki bütün küme kendi hareketini sürdürür. Sağlam taraftaki hareket dengeyi yeniden kurar.

| Tür | Parça örneği | Görünür sonuç |
|---|---|---|
| Amber Mite | Işık taşıyan sırt kabuğu | Parlak izi söner, gölgeye yönelir |
| Queen Honey | Dış rezonans halkası | Bir ses katmanı ve ilgili dalga kapanır |
| Prism Ray | Yüzgeç ucu | Daha geniş bir dönüş yayı izler |
| Bellback | Buzdan sırt plakası | Yeni bir yankı biçimi verir |
| Cinder Skipper | Isı yalıtım kümesi | Serin taşlarda daha uzun kalır |
| Uzaylı tüccar | Taşıma kolu ve sırt çantası | Paket düşer, yardım isteği açılır |

### Bir uzaylıyla karşılaşma
İlk sistemler arası hatta bir tüccarın kargo kızağı ikiye ayrılmıştır. Önce yakınındaki serbest yükü kurtarabilir veya kendi metalinle kızağı birleştirebilirsin. Kazayla tezgâh dağılırsa satış kapanır. Tüccar ayrılırsa davranış günlüğü bunu kaydeder. Ticaret başka bir temsilci ya da yeniden kurulan terminal üzerinden sürdürülebilir.

### Tam dağılma ve toparlanma
Bir varlık son küpüne kadar dağılabilir. Ayrılma renkli fiziksel bloklar ve ışıkla anlatılır. Bir canlı tamamen kaybolduğunda aynı kimlikle anında yeniden belirmez. Kalan sürü göç edebilir. Korunan bir yuva yeni bireyler üretebilir. Tür kaydı ve kritik ipuçları kalıntı araştırmasıyla da tamamlanır.

## 16 · Kendi üssünü bile kaybedebilirsin
**Yapılar ve araçlar kırılabilir. Oyuncunun daha önce kazandığı bilgi, kayıt ve mülkiyet korunur.**

| Kayıp | Dünyadaki sonuç | İyileşme yolu |
|---|---|---|
| Motor bloğu | İtki düşer, motor izi tek tarafta kalır | Kalan motorla dön veya kurtarma seç |
| Gemi tamamen dağılır | Enkaz koordinatı ve kargo paylaşımı kaydedilir | Başlangıç gövdesi yeniden basılır |
| Pip’in taşıma kolu | Toplama durur, paket işaretlenir | Hasarlı hücreleri iskelede yenile |
| Radar kulesi | Yeni uzak sinyaller alınmaz | Bilinen adresler ve son rota korunur |
| Depo kanadı | Yerel transfer askıya alınır | Sahiplik kaydından erişimi geri kur |
| Haven tamamen yok olur | Kalıcı bir enkaz alanı kalır | Yeni bir acil iskele kiti çağır |
| Gate veya yıldız çekirdeği | Hat hizmeti ve yerel ışık değişir | Geçici kurtarma rotası ile çık |

### Üs kaybından sonra ilk kalkış
Menüdeki “Recover station” komutu kayıtlı mülkiyetten yeni bir omurga ve temel üretici kurar. Fiziksel bir yeniden doğma nesnesine ihtiyaç duymaz. Yeni omurga da kırılabilir. Ücretsiz kit satılamaz ve söküldüğünde ekonomik kaynak üretmez. Enerji, temel gemi ve çıkış rotası ücret veya bekleme gerektirmeden geri gelir.

### Yeniden inşa ekonomisi
Dekoratif küpler iskelede ücretsiz onarılır. İşlevini yitiren yükseltmenin araştırması ve seviyesi korunur. İlgili modül veya yapının son kademe ham maliyetinin tür başına %10’u yukarı yuvarlanarak tamir edilir. Aynı yapıdan çıkan hurda yalnızca ilgili tamir borcuna düşer. Hurda ile nakit veya sonsuz hammadde üretilemez. Zorunlu hizmetin acil sürümü ücretsizdir.

### Güvenli ilk deneyim
Pilot kendi istasyonunun son taşıyıcı bağlantısını hedeflediğinde sonuç açıkça gösterilir. İlk eğitimde dış saldırı yoktur. Kurulum önizlemesi henüz fiziksel bir yapı olmadığı için kırılmaz. Yerleştirildiği andan itibaren ortak kural geçerlidir.

## 17 · Kalıcı yıkımın teknik sınaması
**Oyuncu ekrandan uzaklaşsa da yaptığı değişiklik korunur. Mobil cihazın işi, o anda önemli olan küpleri işlemektir.**

### Uygulama ilkesi
Mevcut cosmic/src/vox.ts içindeki Body, dig ve split küçük kütlelerde başlangıç noktasıdır. Bir gezegeni tek dev hücre listesine dönüştürmekten kaçınılır. Her arazi bölümü kendi iç bağlantılarını ve altı komşu yüzündeki bağlantı kümelerini saklar. Büyük bir kopuş, değişen bölgelerin bağlantı grafiğinden çözülür. Yüklenmemiş sınır boş kabul edilmez.

Uzakta aynı malzemeden komşu yüzler birleştirilebilir. Düzenleme anında hücre bilgisi geri okunur. Büyük kütlelerde destek hesabı tamamlanana kadar çatlama uyarısı gösterilir. Uzak enkaz özet olarak saklanır. Yaklaşırken aynı kimlik, şekil, yön ve kalan rezervle geri yüklenir. Cihazın gücü azaldığında önce geçici toz ve eşzamanlı çizim azaltılır.

### Zorunlu üretim testleri
- Bir tüneli iki bölüm sınırından geçir. Gemiyi karşı tarafa uçur. Çıkıp gelince açıklık ve çarpışma aynı kalsın.
- Son bağlantı küpünü kır. İki yarının kalan hücreleri ve ayrılan parçalar toplamı önceki kütleyi açıklasın. Yeni cevher oluşmasın.
- Bir canlının hareketli parçasını ayır. Kopan bölüm ikinci kez kırılabilsin. Kayıt yüklemede eksik parça eski yerine dönmesin.
- Tek görev terminalini, bütün istasyonu ve son üretim gezegenini ayrı ayrı yok et. Üç durumda da kurtarma ve görev tamamlama yolu açık kalsın.

### Aynı damardan iki kez kazanmayı önleme
16 birimlik damar bölünsün. Sol parçada 7, sağda 5 birim bağlı kalsın. Serbest kalan 4 birimden 3’ünü topla, sonuncusunu kır. Kaydı açtığında 12 bağlı, 3 alınmış, 1 tüketilmiş birim olmalı. Drone aynı alımı tekrar bildirdiğinde toplam değişmemeli.

### Bir dünya bütünüyle tükenirse
Yeni kaynak eski gezegeni sessizce geri kurmaz. Uzak bir kuyrukluyıldız veya kurtarma konvoyu eşdeğer materyali aynı adresin çevresine getirir. Eksik hikâye sesi kara kutudan, o da yoksa arşiv sinyalinden alınır. Tükenmiş dünyanın adı, tarihi ve bıraktığı boşluk kalıcıdır. Her yeni yükün ayrı rezerv kimliği vardır.

## 18 · Yaşayan evren ve karşılaşmalar
**Her olayın önce görülebilen bir belirtisi, katılma kararı ve dünyada kalan bir sonucu var.**

| Olay | İlk belirti | Seçim ve sonuç |
|---|---|---|
| Kayıp kurye | Kesik telsiz ve dönen ışık | Yükü çıkar. Kurtulan pilot üsse yerleşir |
| Altın kuyrukluyıldız | Sarı bir kuyruk | İzle veya konumunu sonraya kaydet |
| Korsan baskını | Rotası bozulan ticaret gemisi | Yardım et, rota güveni artsın veya uzaklaş |
| Dev göç | Radarın iki ucunda aynı nabız | Uzakta kal, göç koridorunu katalogla |
| Eski yük gemisi | İçeriden gelen ritmik ses | Bir bölmeyi aç ve pilotun kaydını bul |
| Meteor akışı | Ufukta paralel izler | Sığın veya geçiş sonrasındaki minerali topla |

### Olay yöneticisi
Açık uçuşta ilk 45 saniye korumalıdır. Sonrasında 45–90 saniye arayla bir çevre ipucu önerilir. Büyük olaylar arası en az 180 saniye, aynı olay ailesi için 12 aktif dakika beklenir. Aynı anda tek acil çağrı. Tam kargoyla dönüşte ve ilk eğitim sırasında zorunlu çatışma yok.

### Canlıların davranışları
Genesis’te iki Honeycore türü ve diğer üç dünyada birer tür bulunur. Her türün gezinme, oyuncuyu fark etme, kaçınma ve geri dönme hali vardır. Türün davranışını görmek katalog ilerlemesi sağlar. Bir canlıyı ortadan kaldırmak hiçbir inşaatın koşulu değildir.

### Queen Honey karşılaşması
Üç yankı kaydıyla oyuncu çağrıyı kendisi başlatır. İlk aşamada üç rezonans düğümünü ayırt eder. İkinci aşamada titreşen kemerlerden geçip sıkışmış sürüyü serbest bırakır. Son aşamada iki çatlağı tek döngüde açar. Kaçış mümkündür. Başarısızlık yalnızca son aşamayı tekrarlar. İkinci tamamlamada ilk ödül yeniden verilmez.

## 19 · Haven istasyonunun büyümesi
**Bina tamamlanınca oyuncu onu hem uzaktan görebilmeli hem de yaklaşınca kullanabilmeli.**

### İskele planı
Merkezde serbest bir iniş alanı ve sabit bir enerji omurgası var. Sol kanat üretime, sağ kanat gemi bakımına, üst halka taramaya ayrılır. İlk altı inşa alanı sabit. Sonraki halkalarda oyuncu boş bir yuva seçer. Gemi yaklaşma konisi içine bina yerleştirilemez.

| Yapı | Koşul ve tarif | Fiziksel ve işlevsel karşılığı |
|---|---|---|
| Power | Başlangıç · 8 I | İki ışık şeridi yanar. Kargo kasası ve terminal açılır |
| Refinery | Power · 8 I | Sol kola ergitme haznesi gelir. P üretimi açılır |
| Radar | Refinery · 1 P + 2 G | Anten yükselir. İlk dört hedef ve L üretimi açılır |
| Hangar | Radar · 2 P + 1 L | Sağ kanat açılır. İlk üç gemi modülü ve T üretimi |
| Lab | Hangar · 3 P + 2 L + 1 T | Cam kubbe ve analiz masası. Shield, Cooler, Drill, X |
| Foundry | Lab · 2 P + 3 L + 2 T + 1 X | Dış vinç, Drive, Bay ve drone montajı |

### Yapı deneyimi
Oyuncu uzaydayken bir projeyi sabitler. İstasyona yaklaşınca kılavuz ışıklar belirir. İnişte “Unload 48 cubes” ile transfer onaylanır. Önizlemede eksik kaynaklar ve kapladığı yuva görünür. Yerleştirme tamamlandığında 3–6 saniyelik atlanabilir bir kurulum oynar. İlk kullanımda işlev gösterilir.

### Depo ve güvenlik
Haven’ın ham madde kasası sınırsızdır. Gemi yük sınırı yol boyunca geçerlidir. İlk boşaltma enerji gerektirmez. Yeterli kaynak varsa alt bileşenler aynı işlemde üretilir. Bir yapı siparişi girdileri tükettikten sonra kesinti olursa tekrar açılışta yapı hazır görünür.

## 20 · Karakoldan medeniyete
**Her yeni yerleşim oyuncunun hangi yönde daha fazla zaman geçireceğini değiştirir.**

| Proje | Tarif | Açılan imkân |
|---|---|---|
| Pip | 3 P + 2 L + 1 X | Yakındaki açık ganimeti toplayan ilk drone |
| Relay | 6 P + 4 L + 2 T + 2 X | İşaretli rotada sinyal ve kargo kaybı takibi |
| Gate | 12 P + 8 L + 6 T + 4 X | Birinci halka ve ikinci derinliğe geçiş |
| Outpost | 20 P + 14 L + 8 T + 6 X | Keşfedilmiş başka sistemde depo ve yerel dönüş |
| Convoy | 12 P + 10 L + 8 T + 8 X | İki kayıtlı depo arasında ilk yük hattı |
| Archive | 16 P + 14 L + 10 T + 12 X | Dış halka sinyallerini okuma |
| Beacon | 24 P + 18 L + 12 T + 16 X | İlk yüz saatin ortak yayın projesi |
| Habitat | 10 I + 12 G + 8 K + 9 A + 6 C + 6 M + 6 N + 2 Q | Bir yaşam ünitesi ve dört yerleşimci yeri |

### Bağımlılıklar
Pip için Foundry ve Bay I, ilk Relay için Foundry, Gate için bir Relay ve dört Cloudfall numunesi gerekir. Outpost için Gate ve aday sistemde iki gezegen araştırması tamamlanır. Convoy iki yerleşim ve iki Relay gerektirir. Archive için Gate ve dört farklı aileye ait kayıt, Beacon için Archive ve sekiz aile kaydı gerekir. Habitat projeleri isteğe bağlıdır.

### Sınırsız genişleme
Her dört Habitat bir sokak, her dört sokak bir mahalle oluşturur. İlk 16 ünite yeni bir iskele silueti açar. Sonrasında oyuncu bahçe, pazar veya gözlemevi görünümünü seçer. 42 ünite 168 kişilik kapasite sağlar. Uzak mahalleler tek birleşik modelle temsil edilir. Depo ve nüfus verileri ayrı tutulur.

### Lojistik
Karakol stoğu yereldir. Konvoy ilk aşamada 40 küp taşır. Çıkışta yük kaynaktan düşer, varışta hedefe bir kez eklenir. Üretim projelerine katkı iki depoda ayrı ayrı yapılabilir. Yolda aynı stok iki kez kullanılamaz.

## 21 · Geminin sekiz gelişim hattı
**Başlangıç gemisi tüm zorunlu içeriklere ulaşabilir. Gövde seçimi oyuncunun tarzını değiştirir.**

| Modül | I. seviye tarifi | n seviyesinde etki |
|---|---|---|
| Cargo | 1 P + 2 G | 80 + 10n yük. Seviye V’te 130 |
| Scanner | 1 L + 2 I | Yerel tarama yarıçapı başlangıcın 1 + 0,12n katı |
| Magnet | 1 L + 1 P | Çekim alanı 12 + 2n metre. Süre 7 sn |
| Shield | 1 P + 1 T | Kalkan 100 + 15n. Hasarsız 6 sn sonra dolar |
| Drill | 2 P + 1 L | Sertlik işleme hızı 1 + 0,25n katı |
| Cooler | 2 T + 1 P | Isı kazanımı 1 / (1 + 0,25n) katı |
| Drive | 2 P + 1 L + 1 X | Seyir çarpanı 1 + 0,45n / (n + 4) |
| Bay | 1 P + 1 L + 1 X | I’de bir, III’te iki, V’te üç aktif drone |

### Seviye bedeli
Yeni seviyenin numarası tarifi çarpar. Örneğin Drill III tek başına 6 P ve 3 L ister. I’den III’e kadar toplam 12 P ve 6 L, yani 48 I, 12 G, 18 K ve 6 A gerekir. Kayıtta her modül düzeyi bağımsızdır. Bir sonraki kademe satın alınmadan önce eski ve yeni değerler yan yana görünür.

### Sonsuz gelişim, sınırlı fizik
İlk beş seviye yukarıdaki formüllerle işler. VI ve sonrasında Cargo, Scanner, Magnet, Shield ve Drill için etkide n yerine 5 + karekök(n−5) kullanılır. Cargo ve Shield tam sayıya aşağı yuvarlanır. Scanner ve Magnet yalnızca yüklenmiş alanda fizik uygular. Uzak hedefler özet veri olarak görünür.

Drive ve Cooler formülleri korunur. Bay V’ten sonra ek her düzey bir kayıtlı drone görev sırası verir. Üç aktif drone sınırı korunur. Her beş seviyede bir gövde kaplaması veya motor izi seçimi açılır. Üst seviye tarifleri toplu üretim ve kademeli katkıyla ödenir.

## 22 · Uçuş, ekipman ve yardımcılar
**Bir oyuncu mağarada hassas hareketi, diğeri açık alanda hızlı toplama akışını seçebilmeli.**

### İki örnek düzen
- Mağara araştırmacısı. Scanner ve Cooler öncelikli. Pip yakında kalan ganimeti toplar. Oyuncu çatlak çizgisini görebilmek için kısa atımlar yapar. Daha düşük kargo kapasitesi nedeniyle ikinci odaya girip girmemeyi seçer.
- Konvoy kurucusu. Cargo, Magnet ve Shield öncelikli. İki bölgeden toplar, taşınacak kasaları etiketler ve üsse tek yükle döner. Uzaktaki cismi incelemek için ayrı bir sefer planlar.

| Yardımcı | Davranış | Güvenlik kuralı |
|---|---|---|
| Pip | 22 m içinde açık yükleri toplar | Kilitli veya dolu kargoda bekler |
| Pick | İşaretlenmiş küçük damarı işler | Ödül aynı rezervden düşer |
| Echo | Tarama menzilindeki gizli yolu işaretler | Uzaktaki dünyayı kendiliğinden keşfetmez |
| Patch | Hasarsızken kalkanın yenilenmesini destekler | Çatışma sırasında çalışmaz |
| Haul | Üs yakınında teslimata eşlik eder | Teslim kimliği olmadan stok yazmaz |

### Gövde ve ekipman
İlk aşamada Pip kullanılabilir. Diğer yardımcılar Gate sonrasında isteğe bağlı uzmanlaşma ödülleridir ve örnek bütçenin dışındadır. Mevcut gemi görünümleri korunur. Modüller pilotun araştırma kaydına aittir. Gövde değiştirmek için tekrar satın alınmaz.

Dört ekipman yuvası Drill, Reactor, Tractor ve Barrier. Aynı yuvaya tek nesne takılır. Özellik karşılaştırması ve kilit korunur. 24 parça dolduğunda ilk seçenek etiketli bir kasa bırakmaktır. Otomatik geri dönüşüm kullanıcı tarafından açılır. Takılı veya kilitli parça hiçbir toplu işlemde kaybolmaz.

### Uçuş hissi
Serbest dönüş, küçük yön düzeltmeleri ve kısa kaçış hamlesi ana becerilerdir. Birincil atışlar görünür, aralıklı küplerdir. Menzil, saçılma ve vuruş tepkisi siluet ve sesle ayrılır. Kamera hızlanırken gövdeyi kadrajda tutar.

## 23 · Kaynak sözlüğü ve üretim
**Tek bir stok defteri tutulur. Her toplanabilir küpün türü, sahibi ve bulunduğu yer bellidir.**

| Kod | Oyunda | İlk güvenli kaynak | Referans kredi | Kullanım |
|---|---|---|---|---|
| I | Iron | Hurda kuşağı | 2 | Omurga ve plaka |
| G | Gold | Kuşak, Honeycore | 5 | İletken bağlantı |
| K | Crystal | Honeycore, Reef | 6 | Mercek |
| A | Amethyst | Honeycore | 8 | Odak ve arşiv |
| C | Cryonite | Prism Reef | 7 | Soğutma |
| M | Magma | Lava Core | 10 | Reaktör |
| N | Nova | Frost Nova | 14 | İtki hücresi |
| Q | Quantum | Lava Core | 22 | Sıçrama altyapısı |

### Dört ara ürün
| Kod | Bileşen | Girdi | Girdi değeri | Üretim yeri |
|---|---|---|---|---|
| P | Plate | 4 I + 1 G | 13 | Refinery |
| L | Lens | 3 K + 1 A | 26 | Radar |
| T | Thermal Gel | 3 C + 1 I | 23 | Hangar |
| X | Flux Cell | 2 M + 1 N + 1 Q | 56 | Lab |

### İşlem örneği
Bir Relay için 6 P, 4 L, 2 T ve 2 X gerekir. Bütün ara ürünler sıfırsa 26 I, 6 G, 12 K, 4 A, 6 C, 4 M, 2 N, 2 Q kullanılır. Toplam 62 küp. Hazır 2 P varsa yalnızca 4 P üretilir ve 2 P stoktan düşülür. Bir adım eksik kalırsa hiçbir girdi tüketilmez.

Önceki sürümde malzeme dönüşümü toplam küp sayısından ilave demir ve altın üretebiliyordu. Universe’te bir küp yalnız bir ham türdür. Para kazanmak için ayrıca satış gerekir. Katalog bulguları ve renk desenleri yük yuvası kullanmaz.

## 24 · Sefer verimi ve ticaret
**Her gezegen, bir hedefi şansa bağlı bırakmadan tamamlayacak kadar kaynak sunar.**

| Tam görev paketi | I | G | K | A | C | M | N | Q |
|---|---|---|---|---|---|---|---|---|
| Kuşak | 24 | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| Honey | 24 | 12 | 8 | 4 | 0 | 0 | 0 | 0 |
| Reef | 10 | 6 | 16 | 8 | 8 | 0 | 0 | 0 |
| Frost | 12 | 6 | 6 | 4 | 16 | 0 | 4 | 0 |
| Lava | 10 | 6 | 4 | 4 | 4 | 12 | 6 | 2 |
| Veil | 12 | 5 | 6 | 4 | 4 | 6 | 6 | 5 |
| Grove | 12 | 6 | 8 | 8 | 6 | 4 | 2 | 2 |
| Ruins | 14 | 6 | 4 | 6 | 4 | 4 | 4 | 6 |
| Storm | 10 | 6 | 4 | 4 | 6 | 8 | 6 | 4 |

### Rezerv ve tekrar
Standart gezegen paketinde üç ayrı 16 küplük saha bulunur. Terk edilen sahada kalan rezerv kaydedilir. Önceki paket teslim edilince yeni görev başka bir koordinatta başlar. Yarım paket bırakılırsa yalnız kalan miktar yeni işarete aktarılır. Boşaltılan mağara boş kalır. Erişilebilir yeni saha kalmazsa yörüngeden yeni bir kaya gelir ve olay günlüğüne yazılır. Tek kullanımlık tarihî eserler geri doğmaz.

### Pazar
İlk güvenlik siparişleri tamamlanana kadar görev için ayrılan malzemeler satış dışıdır. Radar sonrası normal hammaddeleri satma fiyatı referansın %80’i aşağı yuvarlanmış, satın alma fiyatı %125’i yukarı yuvarlanmıştır. Örneğin K satışı 4 kredi, alışı 8 kredi. Bileşenler doğrudan satılamaz.

Yalnızca numunesi teslim edilmiş kaynaklar alınabilir. Bir tür için sabit stok her 60 aktif dakikada 6 birime tamamlanır. Fiyat işlem öncesinde sabitlenir. Görevler ek kredi verir. Satış maliyeti karşılanmış projenin parasını ikinci kez üretmez. Temel rotada ticaret geliri varsayılmadı.

## 25 · İlk üç saatin muhasebesi
**Beş teslimatla enerji, altı yapı ve altı gemi modülü çalışır hale gelir. Bu, rotadan sapmayan örnek oyuncudur.**

| Dönüş | Üsse giren yük | Tamamlanan sipariş | Harcanan | Kalan |
|---|---|---|---|---|
| 00.05 | 28 | Power, Refinery, Radar | 23 | 5 |
| 00.35 | 48 | Hangar, Cargo I | 21 | 32 |
| 01.15 | 48 | Lab, Scanner I, Magnet I | 42 | 38 |
| 02.03 | 48 | Shield I, Cooler I | 22 | 64 |
| 03.00 | 48 | Foundry, Bay I | 47 | 65 |

### Geriye kalan gerçek stok
| Zaman | I | G | K | A | C | M | N | Q |
|---|---|---|---|---|---|---|---|---|
| 00.05 | 4 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| 00.35 | 16 | 8 | 5 | 3 | 0 | 0 | 0 | 0 |
| 01.15 | 7 | 10 | 9 | 7 | 5 | 0 | 0 | 0 |
| 02.03 | 8 | 14 | 15 | 11 | 12 | 0 | 4 | 0 |
| 03.00 | 4 | 17 | 7 | 11 | 10 | 8 | 8 | 0 |

### Oyuncu farklı davranırsa
İlk seferde 20 I ve 3 G enerji, rafineri ve radar için yeterlidir. Artanı toplamadan ayrılabilir. Sonraki aşamada gereken demir azalırsa kuşağa kısa bir dönüş önerilir. Ekran miktarı açıkça söyler. “Need 4 Iron · Salvage belt · 30 s”.

Örnek oyuncunun üçüncü saatte Q rezervi sıfırdır. Bu kasıtlı bir tercih noktasıdır. Drive için Lava’ya yeniden gidebilir veya Q gerektirmeyen Drill ile Honeycore’a dönebilir. İlk teslimatın iki Q’su rastgele düşüş tablosuna alınmaz.

## 26 · Kayıp, kurtarma ve kalıcılık
**Başarısızlık yeni bir sefer fırsatı yaratır. Oyuncu neden geri döndüğünü ve neyi kurtarabileceğini bilir.**

### Hasar zinciri
Kalkan bittiğinde gövde hasar alır. Gövde %25’e düştüğünde dönüş işareti görünür. Bu oran ana omurganın bağlı ve sağlam kalan hücrelerinden hesaplanır. Sıfırda uçuş durur. Kalan parçalar da kırılabilir. Kurtarma ekranı sebebi, elde kalan kargoyu, enkaz adresini ve iki açık eylemi gösterir. “Return to Haven” ve “Mark wreck”. Karar onayı olmadan oyuncu başka sahneye taşınmaz.

| Durum | Korunan | Enkazda kalan |
|---|---|---|
| İlk eğitim veya ilk gezegen dönüşü | Kargonun tamamı | Kaynak vermeyen kırılabilir enkaz |
| Normal sefer | Her türün en az %75’i | Her tür için aşağı yuvarlanmış %25 |
| İsteğe bağlı yüksek risk sözleşmesi | Her türün en az %60’ı | Her tür için aşağı yuvarlanmış %40 |
| Uygulama kapanması | Son güvenli kayıt ve işlem günlüğü | Yeni kayıp yok |

### Örnek
Normal bir Lava paketiyle kurtarılmada 2 I, 1 G, 1 K, 1 A, 1 C, 3 M, 1 N ve 0 Q enkazda kalır. Toplam 10 kayıp, 38 korunan. Hikâye kanıtları, modüller, kilitli eşyalar ve üs stoğu hiçbir zaman enkaza girmez.

### Kurtarma rotası
Enkazların süresi dolmaz. Aynı bölgede birden fazla enkaz varsa tek işaret açılır ve içeride ayrı listelenir. Ambar dolarsa kısmi transfer yapılır. Enkaz bölgesi erişilemezse aynı kimlik en yakın güvenli yörüngeye taşınır. Yardım çağrısı veya menüden kurtarma, ödeme yaptırmadan aynı kuralları uygular. Böyle bir dönüş gezegen keşfi ve uçuş ödülü yazmaz.

## 27 · İlk beş dakika
**İlk kontrol anından itibaren ufukta görülen tek büyük yapı oyuncunun kendi evidir.**

| Süre | Sahne ve oyuncu eylemi | Ekrandaki kısa metin |
|---|---|---|
| 0.00–0.20 | Hasarlı istasyon açılır. Kamera geminin arkasına geçer | “Restore power · 0/8 Iron” |
| 0.20–0.50 | Oyuncu 30 saniyelik kuşağa çıkar | “Follow the amber trail” |
| 0.50–1.30 | İlk duvarı deler, ilk sekiz demir görünür | “Hold fire to break the seam” |
| 1.30–2.20 | Mıknatısla kalan parçaları toplar | “Power ready · Radar needs 3 Gold” |
| 2.20–3.05 | İkinci altın damarından 28’lik paketi tamamlar | “Return to Haven” |
| 3.05–3.35 | Kılavuz ışıklarla iskeleye yaklaşır | “Dock · Unload 28 cubes” |
| 3.35–4.35 | Enerji, rafineri ve anteni kurar | “Power online” |
| 4.35–5.00 | Dört gezegenin izleri belirir. Oyuncu ilk hedefi seçer | “Honeycore · 5 min · Gold” |

### Yardım sırası
8 saniye ilerleme yoksa hedefin ince dış çizgisi parıldar. 20 saniyede kullanılan cihaza ait tek bir tuş gösterilir. 45 saniyede “Align ship” çıkar. Yardım oyuncunun yönünü izinsiz değiştirmez. İlk isabette hareket açıklaması yerine toplama açıklaması gelir.

### Erken dönme veya uzaklaşma
Oyuncu sekiz demirle dönerse yalnızca Power tamamlanır. İkinci tur kalan stoğu gösterir. İlk kuşağı atlayan oyuncu yönünü kaybetmez. Pusulada istasyon mesafesi ve “Track first repair” kalır. İlk görev sırasında düşman ve zaman sınırı yoktur.

## 28 · İlk akşam / 5–180 dakika
**Bir sonraki seferin amacı bir önceki dönüşte verilen karardan doğar.**

| Hedef | Gidiş | Yüzey | Dönüş | Üs | Toplam |
|---|---|---|---|---|---|
| Honeycore | 5 | 16 | 5 | 4 | 30 dk |
| Prism Reef | 8 | 20 | 8 | 4 | 40 dk |
| Frost Nova | 12 | 20 | 12 | 4 | 48 dk |
| Lava Core | 18 | 17 | 18 | 4 | 57 dk |

### 00.05–00.35 / İlk büyük kopuş
Oyuncu bir kayanın içinden uçar. İki duvar arasındaki altın ışığı ilk defa kendi açtığı geçitten görür. Haven’a dönerken uzaktan yanan anteni seçer. Hangar’ı kurar, gövdenin iki tarafına Cargo I podları eklenir. İlk 30 dakika hedefi numuneyi alıp dönüşe geçmektir.

### 00.35–01.15 / İkinci dünya başka davranır
Mercanları izleyen oyuncu üçüncü odacığın yerini bulur. Cryonite ve Crystal ile Lab açılır. Scanner artık bir sonraki dünyanın görünmeyen boşluklarını gösterecektir. Oyuncu bu noktada seferi kaydedip çıkarsa devam kartında “Probe the frozen lake” görünür.

### 01.15–02.03 / Hazırlık
Buz altındaki terminalden gelen yayın, istasyonun eski adını söyler. Sıcaklık göstergesini öğrenen oyuncu ileri gitmek için uygun modülünü seçer. Geri dönüşte kalkan ve soğutucu ayrı görsel değişimler yaratır.

### 02.03–03.00 / İlk büyük tercih
Gemi, siyah sırtlar arasında güvenli anı bekler. İkinci Quantum’u bulur. Dönüşte ilk drone yuvası belirir. “Build Pip” için gerekenlerin listesi açılır. Sonraki hedef oyuncuya bırakılır.

Dört tam ziyaret ritim hedefidir. Sadece geçiş yapan pilotun beşinci bir yere gitmesi engellenmez. İşaret görmek, yüzey araştırmasını tamamlamak ve yük getirmek üç ayrı kayıttır.

## 29 · 3–25 saat / İlk filo
**İlk on saatte bir yardımcı edinilir. Yirmi beşinci saate doğru yıldızlar arasındaki ilk yol açılır.**

| Zaman | Somut hedef | Dünyadaki karşılığı |
|---|---|---|
| 3.00–3.42 | Honeycore’da seçici kırılma, Drill I | Daha sert dış kabuklar işlenebilir |
| 3.42–4.34 | Lava’ya ikinci dönüş, Drive I | Uzun seyir göstergesi kısalır |
| 4.34–5.21 | Honeycore’dan Pip için parça getir | İskelede küçük bir drone uyanır |
| 5.21–7.42 | Üç ek sefer ve ilk Relay | Kuşağın arkasında sabit bir işaret yanar |
| 7.42–10.00 | Cargo II ve Scanner II | Derin yarıkların ikincil odaları işaretlenir |
| 10.00–15.00 | Altı sefer, Drive II ve Magnet II | Uzun mesafeli toplama düzeni |
| 15.00–20.00 | Altı sefer, Shield II, Cooler II, Bay II, Drill II | Queen Honey için güvenli deneme |
| 20.00–25.00 | Altı sefer, dört numune, Gate kurulumu | A2, B1 ve H1 rotaları görünür |

### Tekrarı kırma
İkinci Honeycore seferinde ilk yarık hâlâ açıktır. Yeni uydudan düşen kayayı işlerken oyuncu kendi tünelini kestirme olarak kullanır. Üçüncü ziyarette bir göç olayı eski girişi değiştirir. Aynı kaynak türü için mağara, yörünge enkazı veya konvoy yardımı seçenekleri vardır.

### Oyuncu kendi yolunu seçerse
Gate için bütün ekipmanların II olması gerekmez. Bir gezgin kaynaklarını erken Gate’e yatırabilir. Bir kurucu ise Cloudfall içinde kalıp yaşam ünitelerini büyütebilir. Buradaki zamanlar satın alma izni veren sayaçlar değildir. Sefer modelinde 3–10 saat aralığında dokuz seferin süreleri sırasıyla 42, 52, 47, 47, 47, 47, 46, 46 ve 46 dakikadır. Sonraki 18 dönüş 50’şer dakikadır.

## 30 · 25–50 saat / Evden uzakta
**Bir gün oyuncu ilk kez yükünü Haven’a taşımamaya karar verir. Yeni karakol bu ihtiyacın cevabıdır.**

### İlk dış rota
37. seferde A2-4 için 55 dakika, 38. seferde B1-1 için 45 dakika ayrıldı. Bu evredeki diğer seferler 50 dakikadır. A1’de Gate tamamlanınca A2 Dawn Selene’ye geçilir. A2-1 Lava, A2-2 Veil, A2-3 Grove, A2-4 Ruins ailesindendir. Aynı kol üzerindeki bir sonraki sistemde bile üç farklı ekosistem görünür. H1-1 ise en yakın Storm adayıdır. Bu iki rota, iç sistemle birlikte sekiz aile kaydına erişim sağlar.

| Dönem | Hedef ve oynanış | Önerilen yatırım |
|---|---|---|
| 25–30 sa | Veil’de sahte yankı, Grove’da hareketli kök, Ruins’te kayıp arşiv | Cargo III, Scanner III |
| 30–35 sa | H1’e göç koridorunu izle. Bir konvoyun acil kargosunu geri getir | Drive III, Magnet III |
| 35–40 sa | İki aday sistemde tam araştırma. Kuruluş sahası seçimi | Shield III, Cooler III |
| 40–45 sa | Kazı ekibini ve yardımcıları yeni konum için hazırla | Bay III, Drill III |
| 45–50 sa | İlk kalıcı uzak iskeleyi aç ve yerleşim taleplerini karşıla | Outpost ve 16 Habitat |

### Yer seçimi
A2, dış sistem malzemelerine hızlı erişim verir. H1 fırtına gözlemi ve ticaret için avantajlıdır. Hedef ekranı iki adayın son üç seferde kazandırabileceği dönüş süresini ve en sık taşınan iki malzemeyi gösterir. Karakol inşa edilmeden önce yer ücretsiz değişir. Sonrasında söküm malzemenin %80’ini tür başına aşağı yuvarlayarak iade eder. İçeride kargo veya aktif hat varsa önce taşıma istenir.

### İlk uzak gece
Outpost merkez işaretine yerleştirilir. İki yan ışık ve bir depo açılır. Oyuncu bir sonraki kalkış noktasını seçer. İlk gece uzaktan gelen dört sesli işaret, eski bir araştırma gemisinin Beacon kaydına bağlanır.

## 31 · 50–100 saat / Bağlantıyı kurmak
**İkinci yarının konusu, oyuncu başka yerdeyken işleyebilen bir ağ kurmaktır.**

| Zaman | Karar | Örnek rotada sonuç |
|---|---|---|
| 50–55 | İkinci röleyi hangi hatta kurmalıyım? | İki istasyon sinyal paylaşır |
| 55–65 | Hacim mi, hız mı? | Cargo, Scanner, Drive ve Magnet IV |
| 65–75 | Koruma ve üretim açığını kapat | Kalan dört modül IV, Convoy, Archive, 14 Habitat |
| 75–80 | İlk otomatik teslimatı izle ve derinliği artır | Cargo ve Scanner V |
| 80–85 | Storm gözüne kargo taşı | Drive ve Magnet V |
| 85–90 | Kuşağın dışındaki kalıntıdan son sıcaklık kaydını al | Shield ve Cooler V |
| 90–95 | Eski sondaları yeniden bağla | Bay ve Drill V |
| 95–100 | İki istasyondan yayına katkı gönder | Beacon ve 12 Habitat |

### Beacon’ın açılışı
Sekiz aileden taşınan numunelerin her biri ayrı bir ışık bandı oluşturur. Oyuncu yayın sırasını belirlemek için daha önce kaydettiği üç sinyalin yönünü eşleştirir. İsterse kayıt günlüğü doğru sırayı gösterir. Son bandı açınca Haven’ın ilk günkü çağrısı geri döner. Sinyal, oyuncunun kurduğu ikmal rotaları boyunca görünür.

### Hikâye sonucu
Kayıp filo, Aurora’nın dışından gelen bir işareti takip ederken istasyonlarını tahliye etmiş. Oyuncunun Beacon’ı onlara kalıcı bir dönüş yolu verir. Limana ilk araştırma gemisi yanaşır. Oyuncu sinyali izleyebilir, kendi kolunu büyütebilir veya çözülmemiş yerel olaylara dönebilir.

Yüzüncü saat tasarımda ilk uzun yayın hikâyesinin bitişidir. Kayıt devam eder. Prestij sıfırlaması, zorunlu yeni evren veya mevcut üsleri silen bir seçim yoktur.

## 32 · 100 saatlik denge defteri
**Referans rota 6.000 aktif dakika ve 122 teslimattır. Bir teslimat yeni bir gezegen demek değildir.**

| Saat | Teslimat | Toplam giriş | Toplam harcama | Stok | Stok değeri |
|---|---|---|---|---|---|
| 3 | 5 | 220 | 155 | 65 | 485 |
| 10 | 14 | 652 | 302 | 350 | 2.264 |
| 25 | 32 | 1.516 | 586 | 930 | 6.028 |
| 50 | 62 | 2.956 | 2.009 | 947 | 6.281 |
| 75 | 92 | 4.396 | 3.641 | 755 | 5.234 |
| 100 | 122 | 5.836 | 5.098 | 738 | 5.515 |

### Sonuç nasıl okunmalı?
Son stok 170 I, 99 G, 63 K, 69 A, 120 C, 118 M, 56 N ve 43 Q. Stok değeri referans fiyatlarla hesaplanan karşılıktır. Cüzdan bakiyesi değildir. Sekiz modül V, altı ana yapı, Pip, iki Relay, Gate, Outpost, Convoy, Archive, Beacon ve 42 Habitat karşılanır. Habitat başına 59 ham birim gider. İsteğe bağlı bu hat toplam 2.478 birim tüketir.

### Modelin sınırı
Süreler bütçedir. Daha uzun uçuş, arazi becerisi, olaylar ve hata oranı gerçek oynayışta değişir. Hesap, bütün seferlerin tam paket döndüğünü ve her siparişin teslimat anında topluca ödendiğini varsayar. Konutlar tek tek katkı aldıkça görsel olarak büyür. Tabloda faz sonunda gruplanır.

Kayıp, ticaret, arazi dışı ek yük, drone geliri, bonus ganimet ve çevrimdışı kazanç sıfır alınır. Tüm girdiler Haven’a getirilebilir. Defter yerel stok taşıma süresini veya görev tamamlama koşullarını simüle etmez. 100 saatin gerçekten eğlenceli olduğu yalnızca oyuncu testiyle anlaşılır.

### Uçuş bütçesi
Model 58 ayrı gezegene gider. Gate sonrasında erişilebilir ilk iki derinlikten önce az ziyaret edilen, eşitlikte yakın olan rota seçilir. Başlangıçtaki A2 ve H1 keşifleri sabittir. 100 saatin yaklaşık 46,4 saati uçuşa, 45,5 saati sahaya, 8,1 saati istasyona ayrılır. Hiçbir gezegen ziyaretinde saha bütçesi sekiz dakikanın altına düşmez.

### Erken uyarı
Üçüncü saatte sıfır Q, onuncu saatte yalnız iki Q kalıyor. Kritik kaynağı satan oyuncuya eksik tarif ve en yakın garantili damar gösterilmeli. 25. saatte birikmiş stok yüksek. Habitat taslağı ve parça katkıları Gate öncesinde görünür hale gelmeli.

## 33 · Dengeyi zorlayan oyuncu davranışları
**Referans rota oyunun tek doğru yolu olamaz. Aşağıdaki denemeler farklı pilotların sıkışacağı yerleri araştırır.**

| Senaryo | Beklenen etki | Tasarım cevabı |
|---|---|---|
| Yalnızca 10 dakika oynar | Uzak görev tek oturuma sığmaz | 2–5 dakikalık kuşak işi ve rotada kayıt |
| İlk Honeycore yükünün yarısıyla döner | Hangar için bir tür eksilebilir | Geri uçmadan önce 12 I, 5 G, 3 K, 1 A toplam ihtiyacını göster |
| İlk Q’yu satar | İki X aynı anda kurulamaz | Proje ayırma, geri alım veya Lava görev işareti |
| Sürekli savaş arar | Sakin çıkarma sıkıcı gelebilir | Yardım çağrısı aynı girdiye alternatif rota olur |
| Hiç savaşmaz | Hikâyede kilitlenme riski | Tarama, kurtarma ve araştırma ile tüm ana girdilere erişim |
| Hiç konut yapmaz | 100. saatte 3.216 küp kalır | Depo taşmaz. Yeni ileri üs ve uzmanlık harcaması sunulur |
| İki gezegeni tek seferde gezer | İki paket 96 küp | Cargo I kapasitesi 90, Cargo II kapasitesi 100 |

### Süre hassasiyeti
İlk beş dakika ve üs başına 4 dakika sabit tutulursa dört gezegen toplam 86 dakika seyir, 73 dakika yüzey ve 16 dakika üs işidir. Yüzey araştırması %25 uzadığında son dönüş 198 dakika 15 saniyeye kayar. Bu durumda ilk üç saatte üç tam gezegen beklenir. Uçuşa ek bekleme koymaya gerek yoktur.

### İlk 25 saatin riski
İlk dört hedef 31 gezegen seferini taşıyor. Ziyaret başına aynı üç sahayı tekrarlamak bu tasarımın en büyük riski. Beşinci ziyarette yeni keşif bulamayan pilot için Gate tarifini erken göstermek ve alternatif yüzey işleri sunmak ilk deneydir. Gerekirse ikinci sisteme erişim öne alınır.

### Önce neyi değiştiririz?
İlk dönüş sıkıcıysa uzaklığı büyütmeden önce yol üzerindeki kararların kalitesine bakılır. Kargo sürekli boş dönüyorsa ilk damarların görünürlüğü ve toplama mesafesi ölçülür. Fazla stok varsa bütün fiyatları tek çarpanla artırmak yerine oyuncunun hangi projeyi gereksiz bulduğu incelenir.

## 34 · Ekranlar ve kontrol dili
**Her ekranda tek ana karar. Oyun sırasında pilot, gemi ve yaklaşan tehlike okunabilir kalır.**

| Yüzey | Birincil eylem | İkincil bilgi |
|---|---|---|
| Açılış | Start in Aurora / Continue | Son konum, yük ve son proje |
| Uçuş | Hedefe yönel veya madeni işle | Üstte kalkan ve yük, merkezde tek nişangâh |
| Radar | Bir rotayı işaretle | Süre, bilinen tehlike, kaynak ve son ziyaret |
| İskele | Unload / Build | Önce ve sonra stok farkı |
| Hangar | Tak veya yükselt | Bir sonraki kademe ile sayısal karşılaştırma |
| Kayıt günlüğü | Yarım işi sürdür | Son üç değişiklik ve nedenleri |

### Temel kontrol düzeni
Sağ el yön tuşları. Yukarıya kısa basış yükselme hamlesi, basılı tutma burnu kaldırır. Sol el Q ve E ile kaçış, W ile turbo, A ile mıknatıs, S ile tarama, D ile araç değişimi yapar. Space ateş, T seyir kademesi, M harita, B üs bilgisi, Tab yük, F1 etkin tuş rehberi. B uzak konumdan anında teslimat yapmaz.

Mobilde sol çubuk ve sağ ateş alanı korunur. Çift dokunma kaçışının yanında erişilebilir alternatif bulunur. Tablet dikeyde envanter ve haritayı açar. Oyun kolu takılınca düğme ipuçları değişir. Bir kontrol profilini değiştirmek dünya kaydını değiştirmez.

### Bildirim bütçesi
Tek hedef, tek tehlike uyarısı, tek toplanan kaynak satırı. Aynı anda gelen 12 ödül 0,7 saniyelik gruplar halinde toplanır. Kritik tehlike diğer duyuruyu kuyruğa alır. Metin taşıyorsa ikonun yanında kısa değer korunur. Zaman kısıtlı eylemlerde bilgi yalnız ses veya renkle verilmez.

## 35 · Sanat, ses ve kamera
**Bir ekran görüntüsünde gezegenin kimliği, geminin yönü ve toplanabilir nesne ilk bakışta seçilmeli.**

### Voxel sahne dili
Gemi parlak kırmızı ve beyaz gövde, mavi cam, iki ayrı turkuaz motor ve altın uçlarla tanınır. Birleşen küpler uzak planda bile basit bir siluet oluşturur. Orta planda sınırlı kenar ışığı ve köşe gölgeleri yüzeyi ayrıştırır. Yakında kristal yansıması ve kırık iç yüzey görünür. Kayalar dış kabuk, damar, iç boşluk ve çekirdek katmanlarıyla üretilir.

| Sahne | Baskın ışık | Hareket ve ses |
|---|---|---|
| Haven | Soğuk zemin, sıcak pencere | Açılan her kanat istasyon akoruna bir katman ekler |
| Honeycore | Sarı çekirdek, mor gölge | Kopuşla alçak vuruş ve kısa kristal sesi |
| Prism Reef | Turkuaz yansıma, pembe dal uçları | Mercanın atımıyla gecikmeli iki nota |
| Frost Nova | Buz mavisi ve beyaz kontur | İnce çatlama, uzak canlı yankısı |
| Lava Core | Turuncu taban ve koyu siluet | Taşkından önce yükselen ritmik işaret |

### Kamera kuralları
Takipte gemi ekran genişliğinin yaklaşık %18–26’sını kaplar. 4:3 ve ultra geniş oranlarda nişangâh ile hedef aynı doğrultuda kalır. Duvar yaklaşınca kamera mesafesi kısalır veya aradaki kaya geçici olarak kesilir. Sağlam gemi dış kamerada her zaman görünür. Azaltılmış harekette sarsıntı, hız bulanıklığı ve ani görüş açısı değişimi kapanır.

### Ses kontrolü
Motor, çevre, efekt ve müzik düzeyleri bağımsızdır. Diyalog sırasında müzik hafifçe çekilir. Arka plana geçerken ses yumuşak kapanır. Dönüşte kaçırılan ritimler yığılmaz. Saha kabulü için iPhone Safari, kurulu PWA, Bluetooth çıkışı ve ses kesintisi sonrası devam ayrı denenir. Oyuncunun cihaz ses tercihlerine müdahale edilmez.

## 36 · Dünya ve simülasyon mimarisi
**Galaksi konumu kalıcı, çizilen sahne geçicidir. Gemi bir çizim bölgesinden çıkınca kazdığı tünel kaybolmaz.**

### Var olan yapıyla bağ
604a48a sürümünde cosmic/src/colony.ts beş galaksi ve dokuz sektör düzeni kullanıyor. bridge.ts yolculuğu tetikliyor. main.ts içindeki travel yeni Game ve Universe kuruyor. universe.ts yakın alanı tazeliyor. Bunlar V40 için başlangıç noktası. Yeni harita ve yolculuk modeli aynı kayıt üzerinde çalışmalı.

| Katman | Sahibi olduğu veri | Karar |
|---|---|---|
| Galaksi kataloğu | A1-1 gibi kimlik, tohum, aile ve rota | Sürümle dondurulmuş salt okunur atlas |
| Kayıt dünyası | Konum, tarama, görev, değişen bölgeler | Yerel kalıcı veri |
| Uçuş simülasyonu | Gemi hareketi, temas, çıkarma ve yük | 60 Hz sabit adım |
| Yakın sahne | Görünür kaya, ışık ve efekt | Yeniden oluşturulabilir |
| Ekonomi | Stok, tarif, kargo, proje ve işlem kimliği | Tek yetkili işlem defteri |
| Arayüz | Seçim, gösterge, kamera tercihi | Durumu okur, komut gönderir |

### Yüzeye geçiş
Harita koordinatı ile yakın sahne koordinatı ayrı tutulur. Uzakta yalnız gezegen silueti ve yörünge nesneleri çizilir. Yaklaşırken bölge ağı ve kaba çarpışma yüklenir. Yüzeyde küçük ayrıntılar oyuncunun yönüne göre hazırlanır. Kamera etrafında yerel koordinat başlangıcı yenilenirken gemi, hareketli parçalar ve hedefler aynı miktarda taşınır.

### Performans sınırı
Başlangıç denemesinde 16 × 16 × 16 voxel bölümleri, oyuncunun önünde iki halka ön yükleme ve kare başına en fazla 2 ms ana iş parçacığı yükleme bütçesi önerilir. Mesafe ile yükleme gecikmesi birlikte ölçülür. Hazır olmayan zemine girişte yavaşlatma ve görünür yaklaşma uyarısı kullanılır. Boşluğa düşme kabul edilmez.

## 37 · Kayıt, geçiş ve arıza kurtarma
**Oyuncu uygulamayı kapattığında son anlamlı kararına geri dönebilmeli.**

### Veri sözleşmesi
- SaveHeader. Kayıt kimliği, şema sürümü, atlas sürümü, son doğrulanmış işlem ve oyun zamanı.
- Pilot. Gemi, modüller, aktif kontrol profili, kargo, yön, hız ve son güvenli konum.
- RegionDelta. Sistem, gezegen, bölüm, üretim sürümü, silinen hücreler, kopan parça kimlikleri, tükenen gövdeler, eklenen yapılar ve kalan rezervler.
- Station. Bina kimliği, yuva, depo, ayrılan girdiler ve projeler. Transferlerde kaynak ve hedef depo ayrı yazılır.
- Journal. İşlem kimliği, önceki sıra, tür, miktar ve durum. Aynı kimlik ikinci kez ödül vermez.

### Kayıt zamanlaması
Hareket için beş saniyelik kontrol noktası. Alım, inşa, transfer, görev ödülü ve keşif için onayla birlikte kalıcı işlem. Sekme arka plana geçerken ek kayıt denenir. Kalıcı yazım başarısızsa yeni ekonomik işlemler durur, son doğrulanmış kayıt korunur ve kullanıcıya tekrar deneme veya dışa aktarma sunulur. İki açık sekmede tek yazıcı kullanılır.

### Eski pilotun ilk açılışı
Mevcut localStorage içindeki cosmic kaydı önce değiştirilmeden saklanır. Yeni IndexedDB kaydı ayrı kimlikte hazırlanır. Iron, Gold, Crystal, Amethyst, Magma, Nova, Quantum adlarıyla eşlenir. Eski ambardaki Amber G, Aqua K, Pink A ve Nova N olur. Ek otomatik demir yazılmaz.

Sahip olunan gövdeler, ayarlar, kontrol atamaları ve kilitler korunur. Eski yapı ve modül eşlemesi kesinleşmeden geri alınamaz dönüşüm yapılmaz. Doğrudan karşılığı olmayan güçler ve hikâye başarıları arşivde saklanır. Eski malzemeler tekrar ilerleme ödülü üretmez. Yeni oyuncu ekonomisi eski hesaplardan ayrı test edilir.

### Kesinti testi
48 küp boşaltırken uygulamayı kapat. Açılışta ya gemide 48 ve depoda sıfır ya da gemide sıfır ve depoda 48 olmalı. Aynı deneyi çok parçalı tarif, kısmi enkaz, konvoy ve kayıt aktarımı üzerinde tekrarla.

## 38 · Genesis üretim sırası
**İlk yatırım, Haven’dan ayrılıp Honeycore’da delik açmak ve geri dönüp ilk hangarı inşa etmek.**

| Aşama | Üretilecek deneyim | Sonraki aşamaya geçiş |
|---|---|---|
| 0 · Koruma | Mevcut kaydın kopyası, ayrı test dünyası, uçuş ölçümü | Eski kayıt açılır ve değişmeden kalır |
| 1 · İlk beş dakika | Haven, kuşak, üç tamir ve navigasyon | Yeni oyuncu yardım almadan anteni açar |
| 2 · İlk tam sefer | Honeycore, 5 dk uçuş, üç saha, küp canlı, Hangar ve Cargo | Tünel, ayrılmış kütle ve canlının eksik parçası kayıtta korunur |
| 3 · Dört dünya | Reef, Frost, Lava, çevre etkileri ve beş canlı | Temel rota şans veya ek satın alma gerektirmez |
| 4 · V40 Genesis | Altı bina, sekiz modül, Pip, kayıt ve serbest sefer | İlk üç saat oynanabilir, kayıpsız ve anlaşılır |
| 5 · Genişleme | Relay, Gate, önce A2 ve H1, ardından diğerleri | Farklı ailelerle ikinci akşam geri dönüş testi geçer |
| 6 · Yerleşim ağı | Outpost, Convoy, Archive, Beacon ve mahalleler | 100 saatlik hedefler yeni kayıtlarla test edilir |

### Önce hangi parçalar korunacak?
Gemi geometrisi, renk dili, voxel kırılması, giriş profilleri ve ses altyapısı yeniden kullanılabilir. Mod seçimi, otomatik sektör sıçraması ve birbirinden ayrı ilerleme yolları ana akıştan çıkarılır. Eski içerik dönüşümü tamamlanıncaya kadar mevcut canlı sürüm ayrı tutulur.

### Kapsam kararı
İlk üretim önerisi yalnızca 0–2 arasını kapsar. Dört gezegenin ilkine ulaşmak için tüm galaksiyi üretmeyi beklemeyiz. Bu plan bir geliştirme tahmini veya yayın taahhüdü değildir.

## 39 · Kabul testleri ve kararlar
**İlk ölçüm sorusu, oyuncunun aynı akşam bir kez daha kendi isteğiyle kalkış yapıp yapmadığıdır.**

| Deney | Başlangıç hedefi | Başarısızsa ilk müdahale |
|---|---|---|
| Yardımsız ilk kalkış | 10 yeni oyuncudan 8’i 90 sn içinde ilk kaynağı alır | Hedef işaretini ve ilk damarı sadeleştir |
| İlk dönüş | En az 8’i 8 dk içinde Radar kurar | İniş ve eksik kaynak mesajını ayır |
| İkinci tercih | En az 7’si sonraki hedefini kendi söyler | Proje ile hedefi tek kartta birleştir |
| Mesafe | Beş dakikalık uçuşta 60 sn’den uzun kararsız boşluk yok | Yeni sapak ve görünür rota seçimi dene |
| Küp fiziği | Her sınıf son küpe kadar ayrılır, ödül çoğalmaz | Kırılmayan nesneyi ve rezerv bağını düzelt |
| Kalıcılık | 100 kesinti denemesinde sıfır kopya, sıfır kayıp | Genişlemeyi durdur, işlem sırasını düzelt |
| Performans | 20 dk uçuşta p95 kare süresi PC’de 20 ms, hedef telefonda 36 ms altında | Önce uzak detay ve efekt sayısını düşür |
| Uzun oyun | İkinci oturumun başında oyuncu yarım projesini bulur | Devam kartına konum ve eksik girdiyi ekle |

### Ölçülecek olaylar
İlk kontrol, ilk isabet, ilk ganimet, ilk dönüş, ilk bina, rota değişimi, yüzeye iniş, kargo kaybı, bilinçli çıkış ve geri dönüş. Test oturumunda bu sıra ve süreler yerel olarak tutulur. Kullanıcı kimliği gerekmez. Bir pilotun kısa oturumla yetinmesi tek başına başarısızlık sayılmaz.

### İlk testten sonra alınacak üç karar
- Beş dakikalık ilk uçuş boyunca oyuncu çevreyle etkileşiyor mu? Gerekirse ilk rota üzerindeki isteğe bağlı işlerin yerini değiştir.
- Kargo kaybı kurtarma isteği yaratıyor mu? Yeni oyuncu geri dönmüyorsa koruma süresini ilk üç ziyarete uzat.
- Bir bölgede kalmak isteyene yeterli çeşit var mı? Yeni sistem üretiminden önce ikinci ziyaret içeriklerini doğrula.

## 40 · Tasarım ekleri ve karar kaydı
**Sürüm 1.1, birlikte sınanacak sayısal varsayımları sabitler. Değişiklik sonrasında yeni bir denge çıktısı üretilir.**

### Dosya rehberi
| Dosya | İçerik |
|---|---|
| WreckSpace-Universe-GDD.md | Tasarımın düzenlenebilir ana metni |
| WreckSpace-Universe-GDD.pdf | Haritalı okuma ve sunum sürümü |
| aurora.csv | 256 gezegen adresi, koordinatı ve tohumu |
| economy-100h.csv | 122 teslimatın ayrı giriş, harcama ve bakiye kayıtları |
| model.py | Atlası ve denge tablosunu yeniden üreten Python 3.9+ modeli |

### Nasıl okunur?
CSV dosyalarında ayraç virgül, kodlama UTF-8. Atlasın x, y, z değerleri sistem içi koordinatlardır. Risk 1 sakin, 2 çevresel, 3 yoğun trafik, 4 tehlikeli, 5 özel hazırlık isteyen bölgedir. primary o ailenin imza kaynağıdır. seed sıralı kimlikten üretilen değişmez başlangıç değeridir.

Sefer dosyasında destination adres, jumps_one_way tek yöndeki geçit sayısıdır. flight_sec toplam seyri, base_sec üs işini, field_sec ise sahada kalan zamanı saniye olarak verir. min süreyi, elapsed toplam aktif dakikayı, order tamamlanan yapıları, capacity o sefer başındaki gemi sınırını gösterir. in_ ile başlayan sütunlar giren yükü, paid_ harcanan hammaddeleri, bank_ kalanları tutar. credits_equivalent son stoğun referans değeridir. Para geliri olarak kullanılmaz.

### Modeli yeniden çalıştırma
Belge klasöründe python3 model.py komutu iki CSV’yi yeniden yazar. Kopya üzerinde çalış. Tohum ve ad benzersizliği, gezegen aralığı, yük sınırı, eksi bakiye, son modül seviyeleri ve toplam süre denetlenir. Oyuncu davranışı ve kare hızları bu betikten ölçülemez.

### Açık ürün kararları
İlk öneri tek kişilik yerel dünya, yaya moda geçmeden gemiyle yüzey keşfi ve kişisel üslerdir. Hesaplar arası eşzamanlama, ortak galaksi ve eski yapıların ayrıntılı dönüşüm oranları sonraki karar toplantısına aittir. Bunlar 35 dakikalık ilk prototipin önünü kesmez.
