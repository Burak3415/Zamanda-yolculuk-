# Zamanda Yolculuk

**Zamanda Yolculuk**, tarayıcı üzerinde çalışan, hikâye odaklı ve interaktif bir zaman yolculuğu deneyimidir. Kullanıcı; geçmişten gelen bir paşanın rehberliğinde İstanbul'un fethine uzanan gizemli bir maceraya tanık olur, tarihsel bir göreve katılır ve günümüze döndüğünde rüya ile gerçek arasındaki ince çizgiyle yüzleşir.

> **Canlı Site (GitHub Pages):** https://burak3415.github.io/Zamanda-yolculuk-/  
> **GitHub Deposu & Rapor:** https://github.com/burak3415/Zamanda-yolculuk-

<!-- Ekran görüntülerini ekleyeceksen aşağıdaki satırın başındaki ve sonundaki yorum işaretlerini kaldırıp dosya adlarını güncelle -->
<!-- ![Zamanda Yolculuk Giriş Ekranı](resimler/anasayfa.png) -->

---

## 1. Proje Fikri ve Hikâye Akışı

Tarihsel bir atmosferi modern bir öğrencinin günlük hayatıyla harmanlayan, sürpriz finalli bir anlatı sunmayı hedefledim. Hikâye, rüya ve gerçeklik algısını sorgulatan şu aşamalardan oluşur:

1. **Zaman Yolculuğu ve Fetih Dönemi:** Geçmişten gelen bir paşa, ana karakteri İstanbul'un fethi dönemine götürür.
2. **Fatih Sultan Mehmet ile Karşılaşma:** Ana karakter, Fatih Sultan Mehmet'in huzuruna çıkar ve fethin seyrini etkileyecek gizli bir göreve dahil olur.
3. **Gizli Görev (Bizans Surları):** Bizans kılığına girilerek gizli bir kâğıdı ele geçirme konusunda Osmanlı tarafına yardım edilir.
4. **Günümüze Dönüş ve Okul Sunumu:** Kendi boyutuna geri dönen karakter, yaşadığı her şeyi bir rüya sanır. Bu rüyayı bir ders projesine dönüştürür, arabasına atlayıp okuluna gider ve sınıf önünde sunumunu gerçekleştirir.
5. **Sürpriz Final:** Sunumun ardından cebinden fetih sırasında ele geçirdiği o gizli kâğıt çıkar. Yaşadıklarının rüya değil gerçek olduğunu anlayan karakter şaşkınlıktan düşüp bayılır.

---

## 2. Görsel Dil

### Animasyon ve Karakter Tarzı
- **İzometrik (Isometric) Animasyon:** Sahneler, derinlik hissini ve mekânsal kurguyu net şekilde yansıtan **izometrik perspektif** anlayışıyla tasarlanmıştır.
- **CGI Motion Karakter Şekillendirme:** Karakterlerin hareketleri ve form dili **CGI Motion** tarzında kurgulanarak hem tarihsel hem modern sahnelerde akıcı bir görsel anlatım hedeflenmiştir.

### Renk Paleti ve Atmosfer
- **Tarihsel Sahneler (İstanbul'un Fethi):** Dönemin ruhunu yansıtan sıcak, dramatik ve kontrastı yüksek tonlar.
- **Modern Sahneler (Araba ve Okul Sunumu):** Günümüz atmosferine uygun daha temiz, dengeli ve net kontrastlı arayüz renkleri.

### Görsellerin Üretimi
Projede yer alan izometrik sahneler ve CGI Motion tarzındaki karakter görselleştirmeleri dışarıdan hazır stok fotoğraf olarak alınmamış, proje konseptine uygun şekilde dijital olarak üretilmiştir.

---

## 3. Kullanılan Teknolojiler ve Kütüphaneler

| Teknoloji / Araç | Tür | Kullanım Amacı |
| :--- | :--- | :--- |
| **HTML5** | Standart | Sayfa iskeleti, sahne kapsayıcıları ve medya entegrasyonu |
| **CSS3** | Standart | İzometrik yerleşim düzeni, görsel stiller ve animasyon geçişleri |
| **JavaScript (ES6+)** | Vanilla JS | Sahne akışı, hikâye geçişleri ve kullanıcı etkileşimleri |
| **Antigravity** | AI Destekli Geliştirme | Projenin kod mimarisi ve arayüz geliştirme süreci |

> **GitHub Pages Uyumluluğu:** Proje tamamen tarayıcıda çalışan statik dosyalardan (HTML, CSS, JavaScript ve medya dosyaları) oluştuğu için herhangi bir sunucu kurulumu gerektirmeden GitHub Pages üzerinde çalışmaktadır.

---

## 4. Dosya Yapısı

```text
Zamanda-yolculuk-/
├── index.html          # Ana sayfa ve sahne yapısı
├── style.css           # Görsel tasarım ve animasyon stilleri
├── script.js           # Etkileşim ve hikâye akışı mantığı
└── README.md           # Proje raporu
```
*(Not: Projenin gerçek dosya ve klasör isimleri farklıysa buradaki listeyi depondaki adlara göre güncelleyebilirsin.)*

---

## 5. Kaynaklar ve Lisanslar

- **Müzik / Sesler:** Projede dışarıdan alınan müzikler kullanılmıştır:
  - Tarkan — *"Dudu Dudu"*
  - Araba sahnesindeki radyo yayınında çalınan diğer parçalar
- **Not:** Bu müzikler yalnızca ders içi/eğitim amaçlı prototip gösteriminde atmosfer oluşturmak için kullanılmıştır; ticari bir amaç taşımamaktadır.

---

## 6. Yerel Çalıştırma

Proje kurulum gerektirmez. İki şekilde çalıştırılabilir:
1. `index.html` dosyasını doğrudan modern bir tarayıcıda (Chrome, Safari, Firefox, Edge) açarak, veya
2. Proje klasöründe basit bir yerel sunucu başlatarak:
   ```bash
   python3 -m http.server 8000
   ```
   Ardından tarayıcıda `http://localhost:8000` adresini açın.

---

## 7. Yapay Zekâ Kullanımı

Bu proje ders yönergesi doğrultusunda yapay zekâ (**Antigravity**) desteğiyle geliştirilmiştir. Projenin ana hikâyesi, İstanbul'un fethi kurgusu, izometrik/CGI Motion görsel yönelimi, müzik seçimleri ve sahne akışı tarafımdan belirlenmiş ve yönlendirilmiştir.