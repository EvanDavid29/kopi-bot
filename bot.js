// =============================
// KOPI MANTAP JIWA BOT ☕
// Telegram Bot Version (Fix Pesan)
// =============================

require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token, { polling: true });

// =============================
// Data Menu Kopi
// =============================
const menu = {
  "Kopi Hitam": 10000,
  "Cappuccino": 15000,
  "Latte": 18000,
  "Es Kopi Susu": 16000,
  "Roti Bakar": 12000
};

// =============================
// Inline Keyboard Menu Utama
// =============================
const mainMenu = {
  reply_markup: {
    inline_keyboard: [
      [{ text: "☕ Lihat Menu", callback_data: "lihat_menu" }],
      [{ text: "🛒 Pesan Kopi", callback_data: "pesan_kopi" }],
      [{ text: "📍 Info Lokasi & Jam Buka", callback_data: "info_lokasi" }],
      [{ text: "📞 Hubungi Barista", callback_data: "hubungi_admin" }]
    ]
  }
};

// =============================
// COMMAND /START
// =============================
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `
☕ Selamat datang di *Kopi Mantap Jiwa!*  
Saya *KopiBot*, siap bantu kamu pesan kopi hangat dan camilan nikmat 😋

Silakan pilih menu di bawah ini:
  `, { parse_mode: 'Markdown', ...mainMenu });
});

// =============================
// COMMAND TAMBAHAN
// =============================
bot.onText(/\/menu/, (msg) => showMenu(msg.chat.id));
bot.onText(/\/pesan/, (msg) => handleOrder(msg));
bot.onText(/\/info/, (msg) => infoLokasi(msg.chat.id));
bot.onText(/\/admin/, (msg) => hubungiAdmin(msg.chat.id));

// =============================
// CALLBACK BUTTON HANDLER
// =============================
bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const action = query.data;

  switch (action) {
    case 'lihat_menu':
      showMenu(chatId);
      break;
    case 'pesan_kopi':
      await bot.sendMessage(chatId, `
Silakan ketik pesanan kamu dengan format:  
*Pesan Kopi Hitam 1, Roti Bakar 1*
      `, { parse_mode: 'Markdown' });
      break;
    case 'info_lokasi':
      infoLokasi(chatId);
      break;
    case 'hubungi_admin':
      hubungiAdmin(chatId);
      break;
    default:
      fallback(chatId);
  }

  bot.answerCallbackQuery(query.id);
});

// =============================
// Listener untuk menangkap pesan yang mengandung kata "pesan"
// =============================
bot.onText(/pesan/i, (msg) => {
  handleOrder(msg);
});

// =============================
// FUNGSI UTAMA
// =============================
function showMenu(chatId) {
  bot.sendMessage(chatId, `
☕ *Menu Hari Ini:*

🔥 Kopi Hitam – Rp10.000  
🥤 Cappuccino – Rp15.000  
🥛 Latte – Rp18.000  
❄️ Es Kopi Susu – Rp16.000  
🍞 Roti Bakar – Rp12.000  

Ketik *pesan* untuk lanjut order.
  `, { parse_mode: 'Markdown' });
}

function infoLokasi(chatId) {
  bot.sendMessage(chatId, `
🕒 Kami buka setiap hari pukul *08.00–22.00 WIB*  
📍 Alamat: *Jl. Kopi No. 45, Jakarta Selatan*  
📌 Google Maps: [bit.ly/kopi-mantapjiwa](https://bit.ly/kopi-mantapjiwa)
  `, { parse_mode: 'Markdown', ...mainMenu });
}

function hubungiAdmin(chatId) {
  bot.sendMessage(chatId, `
Untuk pertanyaan atau pesanan banyak:
📞 *0812-1234-5678*  
📧 *kopimantapjiwa@gmail.com*

Kami siap melayani dengan sepenuh hati! ☕
  `, { parse_mode: 'Markdown', ...mainMenu });
}

// =============================
// PROSES PESAN KOPI
// =============================
function handleOrder(msg) {
  const chatId = msg.chat.id;
  const orderText = msg.text;
  const items = parseOrder(orderText);
  const total = calculateTotal(items);

  if (total === 0) {
    bot.sendMessage(chatId, "Maaf, saya tidak mengenali pesanan kamu 😅", mainMenu);
    return;
  }

  const waktu = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
  bot.sendMessage(chatId, `
✅ Pesanan kamu: ${items.map(i => i.name).join(" + ")}  
💰 Total: Rp${total.toLocaleString('id-ID')}
🕒 Waktu Pesanan: ${waktu}

Ketik *ya* untuk konfirmasi, atau *tidak* untuk batal.
  `, { parse_mode: 'Markdown' });

  bot.once('message', (reply) => {
    if (reply.text.toLowerCase() === "ya") {
      bot.sendMessage(chatId, "Silakan kirim *nama dan nomor HP* kamu untuk konfirmasi pesanan.", { parse_mode: 'Markdown' });
      bot.once('message', (contact) => {
        const nama = contact.text.split(" ")[0];
        bot.sendMessage(chatId, `
Terima kasih ${nama}! 🙏  
Barista kami akan segera menghubungi kamu.

☕ *Terima kasih sudah ngopi di Kopi Mantap Jiwa!* 💚
        `, { parse_mode: 'Markdown', ...mainMenu });

        // Kirim notifikasi ke admin (opsional)
        const adminId = process.env.ADMIN_ID; // isi di .env
        if (adminId) {
          bot.sendMessage(adminId, `
📢 Pesanan Baru dari *${nama}*  
🛍️ ${items.map(i => i.name).join(", ")}  
💰 Total Rp${total.toLocaleString('id-ID')}
📅 ${waktu}
          `, { parse_mode: 'Markdown' });
        }
      });
    } else {
      bot.sendMessage(chatId, "Pesanan dibatalkan. Silakan pilih menu lain ya ☕", mainMenu);
    }
  });
}

// =============================
// Fungsi Parsing & Hitung Total
// =============================
function parseOrder(orderText) {
  const foundItems = [];
  for (let key in menu) {
    if (orderText.toLowerCase().includes(key.toLowerCase())) {
      foundItems.push({ name: key, price: menu[key] });
    }
  }
  return foundItems;
}

function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

// =============================
// Fallback
// =============================
function fallback(chatId) {
  bot.sendMessage(chatId, `
Saya belum paham maksud kamu 😅  
Silakan pilih salah satu menu:
1️⃣ Lihat Menu  
2️⃣ Pesan Kopi  
3️⃣ Info Lokasi  
4️⃣ Hubungi Admin
  `, mainMenu);
}

// =============================
// Error Handler
// =============================
bot.on("polling_error", (err) => console.error("Polling error:", err.message));
bot.on("error", (err) => console.error("General error:", err.message));

console.log("🤖 Kopi Mantap Jiwa Bot is running...");
