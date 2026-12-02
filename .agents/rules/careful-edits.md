# Careful Edits Rule

Bu projede dosya düzenlerken hiçbir zaman kestirme tek-satırlık regex (`[\s\S]*?` vb.) veya kör toplu değiştirme scriptleri kullanmayacağım; ne kadar uzun sürerse sürsün her zaman en güvenli, en açık ve adım adım yolu seçerek hedef satırları önce `read_file` ile okuyup `edit_file` ile tek tek ve nokta atışı düzenleyeceğim, ardından sadece `tsc --noEmit` ile yetinmeyip etkilenen satır sayısını veya `git diff --stat` çıktısını da kontrol ederek istem dışı hiçbir verinin silinmediğini doğrulayacağım.
