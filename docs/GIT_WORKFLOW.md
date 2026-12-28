# Git ve GitHub İş Akışı

1. GitHub'da private depo oluştur.
2. İlk commit: proje iskeleti, dokümantasyon ve env örneği.
3. Her faz için `phase/NN-kisa-ad` branch'i aç.
4. Değişiklikleri küçük commit'lere böl: `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`.
5. Faz sonunda `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` komutlarını çalıştır.
6. Başarısız test varsa merge etme; hatayı düzelt ve tekrar çalıştır.
7. Pull Request'e test çıktısı, ekran görüntüsü (gerekiyorsa) ve güvenlik kontrolü ekle.
8. CI başarılı olduktan sonra merge et.
9. Ana branch'e doğrudan ve test edilmemiş commit gönderme.

## Asla commit etme
- `.env.local`, `.env.production` veya gerçek secret içeren dosyalar
- Supabase `service_role` anahtarı
- Kullanıcı/öğrenci kişisel verileri
- `node_modules`, `.next`, test çıktısı içinde sırlar

## İlk kurulum
```bash
git init
git add .
git commit -m "chore: initialize KampusFix project"
git branch -M main
git remote add origin <PRIVATE_GITHUB_REPOSITORY_URL>
git push -u origin main
```
`<PRIVATE_GITHUB_REPOSITORY_URL>` yer tutucusunu kendi GitHub depo adresinle değiştir.
