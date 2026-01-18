// ============================================
// BRAINROT FINDER API - VERSION COMPLETA
// ============================================

const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// ========== BASE DE DATOS ==========
let brainrotDatabase = [];
const EXPIRATION_TIME = 4 * 60 * 1000; // 4 minutos

// ========== FUNCIONES ==========
function cleanExpired() {
    const now = Date.now();
    const before = brainrotDatabase.length;
    brainrotDatabase = brainrotDatabase.filter(b => (now - b.received_at) < EXPIRATION_TIME);
    if (before !== brainrotDatabase.length) {
        console.log(`🧹 Limpiados ${before - brainrotDatabase.length} brainrots viejos`);
    }
}

function sortBrainrots() {
    brainrotDatabase.sort((a, b) => b.money_value - a.money_value);
}

// ========== ENDPOINTS ==========

// 1. RECIBIR BRAINROTS DEL SCANNER
app.post('/api/report', (req, res) => {
    const data = req.body;
    
    console.log("\n" + "=".repeat(50));
    console.log("🎯 NUEVO BRAINROT:");
    console.log(`   📛 Nombre: ${data.brainrot_name}`);
    console.log(`   💰 Dinero: ${data.money}`);
    console.log(`   🔢 Valor: $${data.money_value || 0}M/s`);
    console.log(`   🆔 Job ID: ${data.job_id.substring(0, 8)}...`);
    console.log(`   👥 Jugadores: ${data.players || "1/8"}`);
    
    if (!data.brainrot_name || !data.job_id) {
        return res.json({ error: 'Faltan datos' });
    }
    
    const newBrainrot = {
        brainrot_name: data.brainrot_name,
        money: data.money,
        money_value: data.money_value || 0,
        job_id: data.job_id,
        place_id: data.place_id || 17742161403,
        players: data.players || "1/8",
        join_script: `game:GetService("TeleportService"):TeleportToPlaceInstance(${data.place_id || 17742161403}, "${data.job_id}")`,
        scanner_id: data.scanner_id || "BT_FINDER",
        received_at: Date.now(),
        timestamp: new Date().toISOString(),
        unique_id: `${data.brainrot_name}_${data.job_id}`
    };
    
    // Eliminar si ya existe
    brainrotDatabase = brainrotDatabase.filter(b => b.unique_id !== newBrainrot.unique_id);
    
    // Agregar nuevo
    brainrotDatabase.push(newBrainrot);
    
    // Ordenar y limpiar
    cleanExpired();
    sortBrainrots();
    
    // Limitar a 50
    if (brainrotDatabase.length > 50) {
        brainrotDatabase = brainrotDatabase.slice(0, 50);
    }
    
    console.log(`   ✅ Guardado | Total: ${brainrotDatabase.length}`);
    console.log("=".repeat(50));
    
    res.json({ 
        success: true, 
        message: 'Brainrot guardado',
        count: brainrotDatabase.length 
    });
});

// 2. OBTENER BRAINROTS PARA LA GUI
app.get('/api/brainrots', (req, res) => {
    cleanExpired();
    sortBrainrots();
    
    const minValue = parseFloat(req.query.min) || 0;
    const filtered = brainrotDatabase.filter(b => b.money_value >= minValue);
    
    console.log(`📤 Enviando ${filtered.length} brainrots a GUI`);
    
    res.json({
        success: true,
        servers: filtered,
        count: filtered.length,
        total: brainrotDatabase.length,
        last_update: new Date().toISOString()
    });
});

// 3. ESTADÍSTICAS
app.get('/api/stats', (req, res) => {
    cleanExpired();
    
    res.json({
        status: "🟢 EN LINEA",
        brainrots_count: brainrotDatabase.length,
        last_update: brainrotDatabase[0]?.timestamp || "Ninguno",
        uptime: Math.floor(process.uptime() / 60) + " minutos",
        note: "Los brainrots expiran a los 4 minutos"
    });
});

// 4. PING (para probar)
app.get('/api/ping', (req, res) => {
    res.json({ 
        message: "✅ Brainrot API funcionando", 
        time: new Date().toISOString() 
    });
});

// ========== INICIAR SERVIDOR ==========
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("\n" + "=".repeat(60));
    console.log("🚀 BRAINROT API INICIADA");
    console.log("=".repeat(60));
    console.log(`📡 URL: http://localhost:${PORT}`);
    console.log(`🔗 API: http://localhost:${PORT}/api/brainrots`);
    console.log("");
    console.log("🎯 CARACTERÍSTICAS:");
    console.log("   • Guarda Job ID de cada servidor");
    console.log("   • Ordena de MEJOR A PEOR automáticamente");
    console.log("   • Expiración: 4 minutos");
    console.log("   • Soporta múltiples scanners");
    console.log("=".repeat(60));
});