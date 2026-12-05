// Library gerakan. `imageId` = nama folder di database open-source free-exercise-db
// (gambar diambil dari internet saat app jalan). Kalau gambar tidak ditemukan,
// app otomatis menampilkan teks langkah-langkahnya saja.
export const IMAGE_BASE =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

export const GROUPS = {
  dada: 'Dada',
  punggung: 'Punggung',
  bahu: 'Bahu',
  bisep: 'Bisep',
  trisep: 'Trisep',
  kaki: 'Kaki',
  core: 'Core',
};

const e = (name, group, muscle, imageId, steps, tips) => ({ name, group, muscle, imageId, steps, tips });

export const EXERCISES = {
  // ---------- DADA ----------
  bench_press: e('Barbell Bench Press', 'dada', 'Dada, bahu depan, trisep', 'Barbell_Bench_Press_-_Medium_Grip', [
    'Berbaring di bangku, mata sejajar barbell. Kaki menapak kuat di lantai.',
    'Pegang barbell sedikit lebih lebar dari bahu. Rapatkan tulang belikat dan sedikit lengkungkan punggung bawah.',
    'Turunkan barbell perlahan sampai menyentuh dada tengah.',
    'Dorong ke atas sampai lengan hampir lurus. Hembuskan napas saat mendorong.',
  ], 'Siku sekitar 45-75 derajat dari badan. Pakai spotter untuk beban berat.'),
  incline_bench: e('Incline Barbell Bench Press', 'dada', 'Dada atas, bahu depan', 'Barbell_Incline_Bench_Press_-_Medium_Grip', [
    'Set bangku miring 30-45 derajat. Berbaring dan pegang barbell selebar bahu lebih sedikit.',
    'Turunkan barbell ke dada bagian atas.',
    'Dorong kembali ke atas sampai lengan hampir lurus.',
  ], 'Jangan terlalu curam, di atas 45 derajat bahu yang lebih banyak bekerja.'),
  incline_db_press: e('Incline Dumbbell Press', 'dada', 'Dada atas, bahu depan', 'Incline_Dumbbell_Press', [
    'Set bangku 30-45 derajat. Duduk dengan dumbbell di paha, lalu angkat ke setinggi dada.',
    'Dorong dumbbell ke atas sampai lengan hampir lurus.',
    'Turunkan perlahan sampai dumbbell sejajar dada, rasakan regangan di dada.',
  ], 'Kontrol turunnya sekitar 2-3 detik. Jangan benturkan dumbbell di atas.'),
  db_bench: e('Dumbbell Bench Press', 'dada', 'Dada, bahu depan, trisep', 'Dumbbell_Bench_Press', [
    'Berbaring di bangku datar, dumbbell setinggi dada, telapak menghadap ke depan.',
    'Dorong ke atas sampai lengan hampir lurus.',
    'Turunkan perlahan sampai dada terasa teregang.',
  ], 'Jangkauan gerak lebih luas dari barbell, jadi mulai dengan beban lebih ringan.'),
  chest_fly: e('Dumbbell Fly', 'dada', 'Dada', 'Dumbbell_Flyes', [
    'Berbaring di bangku datar, dumbbell di atas dada, siku sedikit ditekuk.',
    'Buka lengan ke samping dalam busur lebar sampai dada teregang.',
    'Peluk kembali dumbbell ke atas dada.',
  ], 'Siku tetap sedikit menekuk. Jangan turun terlalu dalam sampai bahu sakit.'),
  cable_crossover: e('Cable Crossover', 'dada', 'Dada (bagian dalam)', 'Cable_Crossover', [
    'Berdiri di tengah mesin cable dengan handle di posisi tinggi. Condong sedikit ke depan.',
    'Tarik kedua handle ke bawah dan bertemu di depan perut/dada bawah.',
    'Tahan sebentar, lalu kembalikan perlahan.',
  ], 'Fokus meremas dada di akhir gerakan.'),
  machine_chest_press: e('Machine Chest Press', 'dada', 'Dada, trisep', 'Machine_Bench_Press', [
    'Atur sandaran supaya handle sejajar dada tengah. Duduk dengan punggung menempel.',
    'Dorong handle ke depan sampai lengan hampir lurus.',
    'Kembalikan perlahan tanpa membiarkan beban menyentuh.',
  ], 'Pilihan aman untuk pemula, tidak perlu spotter.'),
  pushup: e('Push Up', 'dada', 'Dada, trisep, core', 'Pushups', [
    'Posisi plank dengan tangan sedikit lebih lebar dari bahu.',
    'Turunkan badan sampai dada hampir menyentuh lantai, badan tetap lurus.',
    'Dorong kembali ke atas.',
  ], 'Kalau terlalu berat, mulai dengan lutut menapak.'),
  chest_dip: e('Chest Dip', 'dada', 'Dada bawah, trisep', 'Dips_-_Chest_Version', [
    'Pegang bar paralel, angkat badan dengan lengan lurus. Condong ke depan sedikit.',
    'Turunkan badan sampai siku sekitar 90 derajat.',
    'Dorong kembali ke atas.',
  ], 'Hindari turun terlalu dalam kalau bahu terasa tidak nyaman.'),

  // ---------- PUNGGUNG ----------
  deadlift: e('Barbell Deadlift', 'punggung', 'Punggung bawah, hamstring, bokong', 'Barbell_Deadlift', [
    'Berdiri dengan kaki selebar pinggul, barbell di atas tengah telapak kaki.',
    'Tekuk pinggul dan lutut, pegang barbell, dada membusung, punggung lurus.',
    'Dorong lantai dengan kaki sambil menarik barbell dekat badan sampai berdiri tegak.',
    'Turunkan dengan mendorong pinggul ke belakang, barbell tetap dekat kaki.',
  ], 'Punggung tidak boleh membulat. Mulai dengan beban ringan dan pelajari form dulu.'),
  pullup: e('Pull Up', 'punggung', 'Lat, bisep', 'Pullups', [
    'Pegang bar dengan telapak menghadap ke depan, lebih lebar dari bahu. Gantung dengan lengan lurus.',
    'Tarik badan ke atas sampai dagu melewati bar.',
    'Turunkan perlahan sampai lengan lurus.',
  ], 'Belum kuat? Gunakan lat pulldown atau mesin assisted pull up.'),
  lat_pulldown: e('Lat Pulldown', 'punggung', 'Lat, bisep', 'Wide-Grip_Lat_Pulldown', [
    'Duduk, kunci paha di bawah bantalan. Pegang bar lebih lebar dari bahu.',
    'Condongkan badan sedikit ke belakang, dada membusung.',
    'Tarik bar ke dada atas dengan menarik siku ke bawah.',
    'Kembalikan perlahan sampai lengan lurus.',
  ], 'Bayangkan menarik dengan siku, bukan tangan. Jangan tarik di belakang leher.'),
  barbell_row: e('Barbell Row', 'punggung', 'Punggung tengah, lat, bisep', 'Bent_Over_Barbell_Row', [
    'Berdiri kaki selebar bahu, pegang barbell. Tekuk lutut sedikit dan condongkan badan sekitar 45 derajat.',
    'Tarik barbell ke arah perut bawah sambil menjepit tulang belikat.',
    'Turunkan perlahan sampai lengan lurus.',
  ], 'Punggung lurus. Kalau badan ikut mengayun, beban terlalu berat.'),
  db_row: e('One-Arm Dumbbell Row', 'punggung', 'Lat, punggung tengah', 'One-Arm_Dumbbell_Row', [
    'Tumpukan satu tangan dan lutut di bangku. Tangan lain memegang dumbbell, lengan lurus.',
    'Tarik dumbbell ke arah pinggang, siku dekat badan.',
    'Turunkan perlahan, lalu ulangi dan ganti sisi.',
  ], 'Jaga punggung rata, jangan memutar badan.'),
  seated_row: e('Seated Cable Row', 'punggung', 'Punggung tengah, bisep', 'Seated_Cable_Rows', [
    'Duduk di mesin, kaki di pijakan dengan lutut sedikit ditekuk. Pegang handle, punggung tegak.',
    'Tarik handle ke perut sambil menjepit tulang belikat.',
    'Tahan sebentar, kembalikan perlahan.',
  ], 'Jangan membungkuk atau mengayun badan.'),

  // ---------- BAHU ----------
  shoulder_press: e('Dumbbell Shoulder Press', 'bahu', 'Bahu, trisep', 'Dumbbell_Shoulder_Press', [
    'Duduk tegak dengan sandaran. Dumbbell setinggi bahu, telapak menghadap ke depan.',
    'Dorong dumbbell ke atas sampai lengan hampir lurus.',
    'Turunkan perlahan kembali ke setinggi telinga.',
  ], 'Jangan melengkungkan punggung berlebihan. Kencangkan perut.'),
  ohp: e('Barbell Overhead Press', 'bahu', 'Bahu, trisep, core', 'Standing_Military_Press', [
    'Berdiri, barbell di depan bahu, pegang selebar bahu.',
    'Kencangkan perut dan bokong, dorong barbell lurus ke atas.',
    'Turunkan perlahan ke depan bahu.',
  ], 'Kepala bergeser sedikit ke belakang saat barbell lewat, lalu maju lagi di atas.'),
  lateral_raise: e('Lateral Raise', 'bahu', 'Bahu samping', 'Side_Lateral_Raise', [
    'Berdiri, dumbbell di samping badan, siku sedikit menekuk.',
    'Angkat kedua lengan ke samping sampai setinggi bahu.',
    'Turunkan perlahan.',
  ], 'Pakai beban ringan dan jangan mengayun. Bahu samping kecil, tapi cepat lelah.'),
  rear_delt_fly: e('Reverse Fly (Bahu Belakang)', 'bahu', 'Bahu belakang, punggung atas', 'Reverse_Flyes', [
    'Condongkan badan ke depan sekitar 45-90 derajat dengan dumbbell menggantung.',
    'Angkat lengan ke samping sampai sejajar badan, jepit tulang belikat.',
    'Turunkan perlahan.',
  ], 'Beban ringan, fokus rasa di bahu belakang.'),
  face_pull: e('Face Pull', 'bahu', 'Bahu belakang, rotator cuff', 'Face_Pull', [
    'Atur cable setinggi wajah dengan tali. Pegang tali, mundur sampai beban terangkat.',
    'Tarik tali ke arah wajah sambil membuka siku ke samping.',
    'Kembalikan perlahan.',
  ], 'Bagus untuk kesehatan bahu dan postur.'),
  shrug: e('Barbell Shrug', 'bahu', 'Trapezius', 'Barbell_Shrug', [
    'Berdiri memegang barbell di depan paha.',
    'Angkat bahu setinggi mungkin ke arah telinga.',
    'Tahan sebentar, turunkan perlahan.',
  ], 'Jangan memutar bahu, cukup naik-turun lurus.'),

  // ---------- BISEP ----------
  barbell_curl: e('Barbell Curl', 'bisep', 'Bisep', 'Barbell_Curl', [
    'Berdiri tegak, pegang barbell dengan telapak ke atas, selebar bahu.',
    'Angkat barbell ke arah bahu, siku menempel di sisi badan.',
    'Turunkan perlahan sampai lengan lurus.',
  ], 'Jangan mengayun badan. Kalau perlu ayunan, beban terlalu berat.'),
  db_curl: e('Dumbbell Curl', 'bisep', 'Bisep', 'Dumbbell_Bicep_Curl', [
    'Berdiri, dumbbell di samping badan, telapak menghadap ke depan.',
    'Angkat dumbbell ke arah bahu, siku diam.',
    'Turunkan perlahan.',
  ], 'Boleh gantian kiri-kanan atau bersamaan.'),
  hammer_curl: e('Hammer Curl', 'bisep', 'Bisep, lengan bawah', 'Hammer_Curls', [
    'Berdiri, dumbbell di samping badan dengan telapak saling berhadapan.',
    'Angkat dumbbell ke arah bahu tanpa memutar pergelangan.',
    'Turunkan perlahan.',
  ], 'Melatih otot lengan bawah dan brachialis juga.'),
  preacher_curl: e('Preacher Curl', 'bisep', 'Bisep', 'Preacher_Curl', [
    'Duduk di preacher bench, letakkan lengan atas di bantalan.',
    'Angkat beban ke arah bahu.',
    'Turunkan perlahan sampai lengan hampir lurus.',
  ], 'Jangan turun sampai lengan terkunci lurus penuh dengan beban berat.'),

  // ---------- TRISEP ----------
  triceps_pushdown: e('Triceps Pushdown (Cable)', 'trisep', 'Trisep', 'Triceps_Pushdown', [
    'Berdiri di depan cable dengan handle di atas. Pegang handle, siku menempel di sisi badan.',
    'Dorong handle ke bawah sampai lengan lurus penuh.',
    'Naikkan perlahan sampai lengan bawah sejajar lantai.',
  ], 'Hanya lengan bawah yang bergerak. Jangan ayun badan.'),
  skullcrusher: e('Skull Crusher', 'trisep', 'Trisep', 'EZ-Bar_Skullcrusher', [
    'Berbaring di bangku, pegang EZ bar di atas dada dengan lengan lurus.',
    'Tekuk siku, turunkan bar ke arah dahi.',
    'Luruskan lengan kembali ke atas.',
  ], 'Siku jangan melebar. Pakai beban yang bisa dikontrol.'),
  overhead_triceps: e('Overhead Triceps Extension', 'trisep', 'Trisep (kepala panjang)', 'Standing_Dumbbell_Triceps_Extension', [
    'Berdiri/duduk, pegang satu dumbbell dengan dua tangan di atas kepala.',
    'Tekuk siku, turunkan dumbbell ke belakang kepala.',
    'Luruskan lengan kembali ke atas.',
  ], 'Siku tetap menghadap ke depan dan dekat kepala.'),
  close_grip_bench: e('Close-Grip Bench Press', 'trisep', 'Trisep, dada', 'Close-Grip_Barbell_Bench_Press', [
    'Berbaring di bangku, pegang barbell selebar bahu (tidak terlalu sempit).',
    'Turunkan ke dada bawah, siku dekat badan.',
    'Dorong ke atas.',
  ], 'Genggaman terlalu sempit membebani pergelangan tangan.'),
  bench_dip: e('Bench Dip', 'trisep', 'Trisep, bahu depan', 'Bench_Dips', [
    'Duduk di tepi bangku, tangan di samping pinggul. Geser badan ke depan.',
    'Turunkan badan dengan menekuk siku sampai sekitar 90 derajat.',
    'Dorong kembali ke atas.',
  ], 'Jangan turun terlalu dalam kalau bahu terasa tidak enak.'),

  // ---------- KAKI ----------
  squat: e('Barbell Back Squat', 'kaki', 'Paha depan, bokong, core', 'Barbell_Squat', [
    'Taruh barbell di punggung atas. Kaki selebar bahu, ujung kaki sedikit keluar.',
    'Kencangkan perut, tarik napas, turun dengan mendorong pinggul ke belakang dan menekuk lutut.',
    'Turun sampai paha minimal sejajar lantai, lutut searah ujung kaki.',
    'Dorong lantai dengan seluruh telapak kaki untuk berdiri.',
  ], 'Punggung lurus, tumit tidak terangkat. Pakai safety bar atau spotter.'),
  goblet_squat: e('Goblet Squat', 'kaki', 'Paha depan, bokong', 'Goblet_Squat', [
    'Pegang satu dumbbell di depan dada dengan dua tangan.',
    'Turun jongkok dengan punggung tegak, siku di antara lutut.',
    'Dorong kembali ke atas.',
  ], 'Pilihan bagus untuk belajar pola squat.'),
  leg_press: e('Leg Press', 'kaki', 'Paha depan, bokong', 'Leg_Press', [
    'Duduk di mesin, punggung dan bokong menempel. Kaki selebar bahu di platform.',
    'Lepas kunci pengaman, turunkan platform sampai lutut sekitar 90 derajat.',
    'Dorong kembali sampai kaki hampir lurus.',
  ], 'Jangan kunci lutut di atas dan jangan biarkan bokong terangkat.'),
  romanian_deadlift: e('Romanian Deadlift', 'kaki', 'Hamstring, bokong, punggung bawah', 'Romanian_Deadlift', [
    'Berdiri memegang barbell di depan paha, lutut sedikit ditekuk.',
    'Dorong pinggul ke belakang, turunkan barbell dekat paha sampai hamstring teregang.',
    'Dorong pinggul ke depan untuk berdiri.',
  ], 'Gerakannya di pinggul, bukan lutut. Barbell selalu dekat kaki.'),
  leg_curl: e('Leg Curl', 'kaki', 'Hamstring', 'Lying_Leg_Curls', [
    'Berbaring tengkurap di mesin, bantalan di atas tumit.',
    'Tekuk lutut, tarik bantalan ke arah bokong.',
    'Turunkan perlahan.',
  ], 'Jangan angkat pinggul dari bangku.'),
  leg_extension: e('Leg Extension', 'kaki', 'Paha depan', 'Leg_Extensions', [
    'Duduk di mesin, bantalan di atas pergelangan kaki.',
    'Luruskan lutut sampai kaki hampir lurus.',
    'Turunkan perlahan.',
  ], 'Jangan hentak. Tahan 1 detik di atas.'),
  lunge: e('Dumbbell Lunge', 'kaki', 'Paha, bokong', 'Dumbbell_Lunges', [
    'Berdiri memegang dumbbell di kedua sisi.',
    'Melangkah ke depan, turunkan badan sampai kedua lutut sekitar 90 derajat.',
    'Dorong kaki depan untuk kembali, ganti sisi.',
  ], 'Badan tegak, lutut depan tidak melewati ujung kaki berlebihan.'),
  bulgarian: e('Bulgarian Split Squat', 'kaki', 'Paha depan, bokong', 'Split_Squat_with_Dumbbells', [
    'Taruh kaki belakang di atas bangku, kaki depan melangkah ke depan.',
    'Turunkan badan dengan menekuk lutut depan.',
    'Dorong ke atas, selesaikan satu sisi lalu ganti.',
  ], 'Melelahkan tapi efektif. Mulai dengan berat badan saja.'),
  hip_thrust: e('Hip Thrust', 'kaki', 'Bokong, hamstring', 'Barbell_Hip_Thrust', [
    'Duduk di lantai, punggung atas bersandar di bangku, barbell di atas pinggul.',
    'Dorong pinggul ke atas sampai badan lurus dari bahu ke lutut.',
    'Remas bokong di atas, turunkan perlahan.',
  ], 'Pakai bantalan di barbell supaya nyaman.'),
  calf_raise: e('Standing Calf Raise', 'kaki', 'Betis', 'Standing_Calf_Raises', [
    'Berdiri dengan ujung kaki di tepi pijakan.',
    'Naik sejauh mungkin ke ujung jari.',
    'Turunkan perlahan sampai tumit lebih rendah dari pijakan.',
  ], 'Gerakan pelan dan jangkauan penuh, betis butuh repetisi lebih banyak.'),

  // ---------- CORE ----------
  plank: e('Plank', 'core', 'Core', 'Plank', [
    'Tumpu pada lengan bawah dan ujung kaki, siku tepat di bawah bahu.',
    'Badan lurus dari kepala sampai tumit. Kencangkan perut dan bokong.',
    'Tahan sambil bernapas normal.',
  ], 'Jangan biarkan pinggang turun. Untuk gerakan ini isi "reps" sebagai detik.'),
  crunch: e('Crunch', 'core', 'Perut atas', 'Crunches', [
    'Berbaring, lutut ditekuk, tangan di samping kepala.',
    'Angkat bahu dari lantai dengan mengerutkan perut.',
    'Turunkan perlahan.',
  ], 'Jangan tarik leher dengan tangan.'),
  hanging_leg_raise: e('Hanging Leg Raise', 'core', 'Perut bawah', 'Hanging_Leg_Raise', [
    'Gantung di bar dengan lengan lurus.',
    'Angkat kaki sampai sejajar pinggul atau lebih tinggi.',
    'Turunkan perlahan tanpa mengayun.',
  ], 'Terlalu berat? Tekuk lutut saat mengangkat.'),
  russian_twist: e('Russian Twist', 'core', 'Perut samping', 'Russian_Twist', [
    'Duduk, condong ke belakang sedikit, angkat kaki sedikit dari lantai.',
    'Putar badan ke kiri dan kanan sambil memegang beban di depan dada.',
    'Gerakan terkontrol, tanpa menghentak.',
  ], 'Hitung total putaran, bukan satu sisi.'),
};
