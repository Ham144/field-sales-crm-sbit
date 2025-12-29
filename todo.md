start: 15-sept-2025
[x] add: tabel customer dan koordinasi

[x] add: bulk upload data customer untuk update koordinasi
[x] add: generate QRcode terenkripsi
[x] add: clock in
[x] add: clock out
[x] add: fitur pencarian customer dengan qrcode
[x] add: bisa progress berkala sebelum clock-out[x] add: melanjutkan kunjungan dari HOME(unfinished request) dan mencegah kunjungan baru jika masih ada belum clockout (unfinished request)
[x] add: masuk dengan otp whatsapp
[x] add: konfigurasi whatsapp otp

#fitur dari bizom
[x] tampilkan customer di area sekitar
[x] rekoordinat titik jika salah

//15-09-25
[x] kompress tiap upload image jadi 70%
[x] pilihan complete tanpa clock-out (simpan & selesai)
[x] customer detail
[x] setup PROD .25

#fitur dari bizom
[x] highlight status kunjungan 5 bulan terakhir

#16-09-25
[x] add: percantik print QR code dan sudah bisa di print thermal
#yuli
[x] add: fitur agenda untuk ngarahin SMD [customer,product tawaran, product wajib, todo, note, attachments] (bisa di assign multi-SMD)
[x] add: produk rekomendasi tuk customer berdasarkan pembelian 90 hari terakhir
[x] add: target jumlah kunjungan hari ini ((agenda.tanggal == today).length)
[x] add: buat tipe put order untuk membuat SO dan jika completed maka jadi SO
[x] add: tidak bisa mendatangi customer yang sama pada satu hari oleh SMD manapun
[x] add: ganti catatan tambahan Clock-in menjadi planning (wajib)
[x] add: fitur approve masal untuk hasil kunjungan dan konfirmasi put order
[x] add: semua SMD tidak bisa mengunjungi customer sama dalam hari sama

[x] fix: tambahkan searchKey tugas anda (home)
[x] fix: add fitur flow auto approve (untuk bisa di assign ke user.description == kao) artinya hanya request saja
[x] modify: lengkapi customer-detail untuk menunjukan histori kunjungan, barang yang telah ada ditoko dan qty, brand2 apa saja di customer tersebut.
[x] add: SMD sama tidak bisa kunjungi toko sama dalam {config} weeks kecuali minta izin
[x] fix: foto tidak muncul karena ambil langsung dari be yg masih http
[x] add: fitur target individu
[50%] add: kirim csv ke email untuk rangkuman target kunjungan tiap SMD, yang berisikan [DurationStamp satu hari, data clock-in, jumlah kunjungan tercapai dan target kunjungan, produk yang SO qty jika ada]
[x] add: whatsapp otp login
[x] add: fitur print QR customer massal pakai thermal pos sj
[tunda] add: fitur promo hanya untuk di apply dan tampil contekan, tidak mempengaruhi apa apa
[x] add: fitur myCustomer untuk menentukan aturan customer yang perlu didatangi dalam periode waktu x
[x] fix: bug login app gagal mempertahankan sesi
[tunda] add: lengkapi menu customer detail untuk menampilkan sku:qty
[x] add: hapus kunjungan karena batal
[x] mod: perbaiki tampilan di mobile
[x] fix: filter brand product kurang pas

#22-10-2025
[x] fix: bug gagal hapus temporary SO
[x] fix: entitas "departement saya" ganti jadi "SMD saya" sehingga filtering decription ADMIN vendor berlaku

#ambil fitur dari midcsi lama
[x] add: semua UI config sudah dipindahkan
[x] add: SO page langsung & history
[x] add: check stock page
[x] add: overdue page
[x] add: 2fa activation, input otp page dll
[x] komplit (semua fitur&page midcsi sudah ada di sini)

[x] 5d terakhir harusnya 7d (all cust)
[x] bisa booking: tanggal yg sama hanya 3 book/visit /customer bukan 1 perhari
[x] page booking dengan klik row "mycustomer" untuk mencegah rebutan customer
[99%] import csv agenda
[x] import csv target my customer
[x] import csv target individu
[x] tampilkan visit due today customer hasil book
[x] perbaiki view page absen mobile

[x]-gallery toko
[x]-jam buka, tutup (tambah field)
[x]-bisa buat Laporan Kondisi toko custom
[x]-redirect google maps

14/11/2025
[x] fix: kunjungan harini ini hanya muncul satu toko
[x] mod: radius diperluas
[x] mod: pop up auto hide
[x] add: jika sudah book my customer kasih tanda
[x] fix: plan kunjungan salah logic tgl
[x] fix: today to visit harusnya hilang jika sudah di kunjungi
[x] mod: SMD di hide credit limit, balance due (buat SO langsung)

15/11/2025
[x] fix: account management list tidak muncul (IT only)
[x] mod: search bisa dengna kata tengah
[x] mod: stock dan qty dimunculkan saja
[x] fatal: refresh_token, otp, \_2faSecret, keluar di api so/api/auth/getAllAccount (IT only)
[x] add: tambah filter untuk approve partial
[80%] add: buat SO langsung tambah layer approval oleh PROCUREMENT

24/11/2025
[x] fix: filter SO langsung isPending gagal muncul di home dan di request saya
[x] add: search input di my customer
[x] fix: approve & reject kunjugan
[x] fix: approve SO langsung
[x] add: pagination so langsung agar tidak berat
[x] fix: filter proses All it only & SMD admin perlu di perbaiki

25/11/2025
[x] fix: modal scroll
[x] fix: SO langsung return value harusnya SMD
[x] fix: SO kunjungan return value harusnya SMD
[x] fix: Ext doc seharusnya nama requestor bukan approval
[x] fix: SO kunjungan keterangan dan RDD tidak sampai
[x] fix: image clock in/out tidak terlihat di production
[x] fix: SO langsung exc doc
[x] fix: So langsung yang pending preview nya di /so-terkirim tab pending SO
[x] mod: userId di my customer sudah username
[x] fix: bisa edit book jika masih belum dikunjungi
[x] fix: jam < 7 my visit today tidak keliatan

//fast fix
[x] fix: so langsung pending tidak muncul dihome akun procurement
[x] fix: approve jika tidak ada putOrder nya gagal
[x] add: filter by username my-task
[x] mod: PROCUREMENT juga bisa melihat semua SO
[x] add: jika tidak ada koordinasi toko, akun pertama absen sebagai setter-nya

//02-12-2025
[x] fix: filter kunjungan saja / semua tugas
[x] mod: page process defaultnya completed untuk procuremnt
[x] mod: page SO terkirim munculin hanya SMD untuk procurement
[x] fix: filter select multi account gagal untuk SO langsung
[x] add: SO langsung sekarang bisa di tolak procurement
[x] add: procurement bisa edit/hapus extraorder saat memeriksa kunjungan

fast fix :
[x] kunjungan bisa bentrok dalem waktu yg deket
[x] nominal desimal di harga, di detail check stock
[x] SO pending filternya masih belum muncul

fix 08/12/2025
[x] fix: user clock in pertama sebagai setter belum berhasil
[x] mod: benar benar cegah dari awal jika gps masih tidak izin
[x] fix: today visit tidak terlihat jam 5 pagi
[x] fix: frontend customer.location == user.location jika tidak pertama kali visit

[x] check status SO NAV
[x] SO caching optimized
[x] hapus & , \* - + dari keterangan

//13-12-2025
[x] fix: filter bulan untuk download SO
[x] add: filtering dengan No (so terkirim / process midcsi)
[x] add: tampilkan data lebih lengkap di pop up (so terkirim / process midcsi)

[] add: auto save draft kunjungan offline
[] add: history 3 bulan terakhir minta ambil dari nav (konfirmasi pak jasa)

[x] mod: pendekin judul defaul kunjungan
[x] mod: SO bisa search by customer.name
[x] mod: perbaiki display dialog popup detail SO

[x] add: fitur whitelist customer untuk pengecualian rule kunjungan (temukan di organizatio setting > app preference > white list customer)

[x] add: freetext quantity
[x] fix: recap csv kunjungan kurang lengkap
[x] fix: karakter Nav perlu dihilangkan
[x] Menentukan interval hari pencegahan untuk kunjungan pada customer sama oleh akun yang tidak melakukan booking. Contoh: 28 hari berarti user A forbidden karena tidak booking dan mencoba mengunjungi toko R lagi dalam 28 hari ke depan (rule ini tidak berlaku untuk user yang booking)

//berikut format kolom tiap sheet :
//- account name (fixed)
//- Customer
//- instanceTitle
//- flow Template
//- waktu clock-in
//- photo Clock-in link
//- todo yang dikerjakan
//- customer dan barang-barang apa saja dan qty

    //overview:
    //- jumlah kunjungan hari ini
    //- total waktu kunjungan DurationStamp
    //- progress target individu
