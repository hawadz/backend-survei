require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const app = express();

// IZIN AKSES & LIMIT DATA: 
// Karena React mengirim foto dari kamera (Base64), kita perbesar limit datanya ke 50mb
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Buka folder 'uploads' agar fotonya bisa diakses dari link website nanti
app.use('/foto', express.static(path.join(__dirname, 'uploads')));

// KONFIGURASI DATABASE (Nanti disesuaikan dengan MySQL di Arenhost)
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// ==========================================
// API ENDPOINT: MENERIMA DATA DARI REACT
// ==========================================
app.post('/api/simpan-survei', async (req, res) => {
  try {
    // Menangkap paket data dari React
    const { identitas, dataKerusakan } = req.body;

    /*
      TODO DATABASE:
      1. Insert identitas.namaBangunan, dll ke tabel 'gedung'
      2. Dapatkan ID gedung tersebut (insertId)
    */
    console.log("Menerima data gedung:", identitas.namaBangunan);

    // 3. Proses perulangan setiap baris kerusakan yang diinput Surveyor
    for (const item of dataKerusakan) {
      let namaFileFoto = null;

      // Jika Surveyor memotret foto, kita proses gambarnya
      if (item.foto) {
        // Membuang teks awalan base64 dari React ("data:image/jpeg;base64,...")
        const base64Data = item.foto.replace(/^data:image\/\w+;base64,/, "");
        
        // Membuat nama file unik (contoh: kerusakan_17012345_847.jpg)
        namaFileFoto = `kerusakan_${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`;
        
        // Menyimpan file fisik ke folder 'uploads'
        const uploadPath = path.join(__dirname, 'uploads', namaFileFoto);
        fs.writeFileSync(uploadPath, base64Data, 'base64');
      }

      /* TODO DATABASE:
        4. Insert ke tabel 'kerusakan'
        await pool.query(
          'INSERT INTO kerusakan (komponen, jenis, volume_total, volume_rusak, satuan, foto) VALUES (?, ?, ?, ?, ?, ?)', 
          [item.komponen, item.jenis, item.volumeTotal, item.volumeKerusakan, item.satuan, namaFileFoto]
        );
      */
      console.log(`- Menyimpan kerusakan: ${item.komponen} (${namaFileFoto ? 'Ada foto' : 'Tanpa foto'})`);
    }

    // Kirim surat balasan ke React bahwa proses sukses
    res.status(200).json({ 
      status: 'sukses', 
      pesan: 'Data survei dan foto berhasil disimpan di server!' 
    });

  } catch (error) {
    console.error("Terjadi error:", error);
    res.status(500).json({ 
      status: 'error', 
      pesan: 'Terjadi kesalahan pada server Backend.' 
    });
  }
});

// JALANKAN SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Backend Dapur sudah menyala di: http://localhost:${PORT}`);
  console.log(`📂 Folder penyimpanan siap menerima foto survei.`);
});