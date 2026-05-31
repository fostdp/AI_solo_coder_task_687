const express = require('express');
const cors = require('cors');
const path = require('path');
const initSqlJs = require('sql.js');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'winnowing.db');

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let db;

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_FILE, buffer);
}

function migrateDatabase() {
  try {
    const migrations = {
      operations: {
        total_chaff: 'ALTER TABLE operations ADD COLUMN total_chaff INTEGER DEFAULT 0',
        chaff_in_grains: 'ALTER TABLE operations ADD COLUMN chaff_in_grains INTEGER DEFAULT 0',
        purity: 'ALTER TABLE operations ADD COLUMN purity REAL',
        blockage_level: 'ALTER TABLE operations ADD COLUMN blockage_level REAL',
        peak_wind_speed: 'ALTER TABLE operations ADD COLUMN peak_wind_speed REAL DEFAULT 0',
        effective_wind_speed: 'ALTER TABLE operations ADD COLUMN effective_wind_speed REAL DEFAULT 0',
        winnowing_rate: 'ALTER TABLE operations ADD COLUMN winnowing_rate REAL DEFAULT 0',
        theoretical_loss_rate: 'ALTER TABLE operations ADD COLUMN theoretical_loss_rate REAL DEFAULT 0',
        optimal_fan_speed: 'ALTER TABLE operations ADD COLUMN optimal_fan_speed INTEGER DEFAULT 55'
      },
      snapshots: {
        total_grains: 'ALTER TABLE snapshots ADD COLUMN total_grains INTEGER DEFAULT 0',
        total_chaff: 'ALTER TABLE snapshots ADD COLUMN total_chaff INTEGER DEFAULT 0',
        clean_grains: 'ALTER TABLE snapshots ADD COLUMN clean_grains INTEGER DEFAULT 0',
        lost_grains: 'ALTER TABLE snapshots ADD COLUMN lost_grains INTEGER DEFAULT 0',
        chaff_removed: 'ALTER TABLE snapshots ADD COLUMN chaff_removed INTEGER DEFAULT 0',
        chaff_in_grains: 'ALTER TABLE snapshots ADD COLUMN chaff_in_grains INTEGER DEFAULT 0',
        purity: 'ALTER TABLE snapshots ADD COLUMN purity REAL',
        blockage_level: 'ALTER TABLE snapshots ADD COLUMN blockage_level REAL',
        peak_wind_speed: 'ALTER TABLE snapshots ADD COLUMN peak_wind_speed REAL DEFAULT 0',
        effective_wind_speed: 'ALTER TABLE snapshots ADD COLUMN effective_wind_speed REAL DEFAULT 0',
        winnowing_rate: 'ALTER TABLE snapshots ADD COLUMN winnowing_rate REAL DEFAULT 0',
        theoretical_loss_rate: 'ALTER TABLE snapshots ADD COLUMN theoretical_loss_rate REAL DEFAULT 0',
        optimal_fan_speed: 'ALTER TABLE snapshots ADD COLUMN optimal_fan_speed INTEGER DEFAULT 55',
        active_particles: 'ALTER TABLE snapshots ADD COLUMN active_particles INTEGER DEFAULT 0'
      }
    };

    for (const [table, columns] of Object.entries(migrations)) {
      const result = db.exec(`PRAGMA table_info(${table})`);
      const existingCols = result.length > 0 ? result[0].values.map(c => c[1]) : [];
      for (const [col, sql] of Object.entries(columns)) {
        if (!existingCols.includes(col)) {
          db.run(sql);
        }
      }
    }
    console.log('数据库迁移完成');
  } catch (err) {
    console.warn('数据库迁移警告:', err.message);
  }
}

function loadDatabase(SQL) {
  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
    console.log('从文件加载数据库成功');
  } else {
    db = new SQL.Database();
    console.log('创建新数据库');
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS operations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fan_speed REAL NOT NULL,
      feed_rate REAL NOT NULL,
      efficiency REAL,
      loss_rate REAL,
      total_grains INTEGER,
      total_chaff INTEGER DEFAULT 0,
      clean_grains INTEGER,
      lost_grains INTEGER,
      chaff_removed INTEGER,
      chaff_in_grains INTEGER DEFAULT 0,
      purity REAL,
      blockage_level REAL,
      peak_wind_speed REAL DEFAULT 0,
      effective_wind_speed REAL DEFAULT 0,
      winnowing_rate REAL DEFAULT 0,
      theoretical_loss_rate REAL DEFAULT 0,
      optimal_fan_speed INTEGER DEFAULT 55,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      operation_id INTEGER,
      frame_data TEXT NOT NULL,
      fan_speed REAL NOT NULL,
      feed_rate REAL NOT NULL,
      efficiency REAL,
      loss_rate REAL,
      total_grains INTEGER DEFAULT 0,
      total_chaff INTEGER DEFAULT 0,
      clean_grains INTEGER DEFAULT 0,
      lost_grains INTEGER DEFAULT 0,
      chaff_removed INTEGER DEFAULT 0,
      chaff_in_grains INTEGER DEFAULT 0,
      purity REAL,
      blockage_level REAL,
      peak_wind_speed REAL DEFAULT 0,
      effective_wind_speed REAL DEFAULT 0,
      winnowing_rate REAL DEFAULT 0,
      theoretical_loss_rate REAL DEFAULT 0,
      optimal_fan_speed INTEGER DEFAULT 55,
      active_particles INTEGER DEFAULT 0,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (operation_id) REFERENCES operations(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS ancient_tools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      era TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      efficiency_range TEXT,
      wind_speed_range TEXT,
      grain_types TEXT,
      reference TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const toolCount = db.exec('SELECT COUNT(*) FROM ancient_tools');
  if (toolCount.length === 0 || toolCount[0].values[0][0] === 0) {
    const tools = [
      ['木风扇车', '西汉', '清选', '利用手摇风扇产生气流分离谷物与糠皮的机械装置，是古代最重要的粮食清选工具之一', '60-85%', '2-5 m/s', '稻、麦、粟', '王祯《农书》'],
      ['扬扇', '先秦', '清选', '以竹编成，利用自然风力扬场清选谷物的简易工具', '30-50%', '1-3 m/s', '稻、麦', '《齐民要术》'],
      ['簸箕', '远古', '清选', '利用人力颠簸产生重力分离的竹编器具，操作简单但效率较低', '20-40%', '0.5-1.5 m/s', '各类谷物', '《诗经》'],
      ['风柜', '明清', '清选', '在木风扇车基础上改进的大型风选装置，增加了多级分选功能', '70-90%', '3-6 m/s', '稻、麦、豆', '《天工开物》'],
      ['连机水碓', '东汉', '加工', '利用水力驱动的捣米装置，可同时驱动多个碓头', '50-70%', 'N/A', '稻', '《农政全书》'],
      ['石磨', '春秋', '加工', '利用畜力或水力转动的石质研磨工具，用于谷物制粉', '40-60%', 'N/A', '麦、豆', '《农书》']
    ];
    const stmt = db.prepare(
      'INSERT INTO ancient_tools (name, era, category, description, efficiency_range, wind_speed_range, grain_types, reference) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    tools.forEach(t => stmt.run(t));
  }

  migrateDatabase();
  saveDatabase();
}

const OPERATION_FIELDS = [
  'fan_speed', 'feed_rate', 'efficiency', 'loss_rate',
  'total_grains', 'total_chaff', 'clean_grains', 'lost_grains',
  'chaff_removed', 'chaff_in_grains', 'purity', 'blockage_level',
  'peak_wind_speed', 'effective_wind_speed',
  'winnowing_rate', 'theoretical_loss_rate', 'optimal_fan_speed'
];

const SNAPSHOT_FIELDS = [
  'operation_id', 'frame_data', 'fan_speed', 'feed_rate',
  'efficiency', 'loss_rate', 'total_grains', 'total_chaff',
  'clean_grains', 'lost_grains', 'chaff_removed', 'chaff_in_grains',
  'purity', 'blockage_level',
  'peak_wind_speed', 'effective_wind_speed',
  'winnowing_rate', 'theoretical_loss_rate', 'optimal_fan_speed',
  'active_particles'
];

app.post('/api/operations', (req, res) => {
  try {
    const placeholders = OPERATION_FIELDS.map(() => '?').join(', ');
    const stmt = db.prepare(
      `INSERT INTO operations (${OPERATION_FIELDS.join(', ')}) VALUES (${placeholders})`
    );
    const values = OPERATION_FIELDS.map(f => req.body[f] ?? 0);
    stmt.run(values);

    const id = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
    saveDatabase();
    res.json({ id, success: true });
  } catch (err) {
    console.error('Error saving operation:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/snapshots', (req, res) => {
  try {
    const placeholders = SNAPSHOT_FIELDS.map(() => '?').join(', ');
    const stmt = db.prepare(
      `INSERT INTO snapshots (${SNAPSHOT_FIELDS.join(', ')}) VALUES (${placeholders})`
    );
    const values = SNAPSHOT_FIELDS.map(f => req.body[f] ?? 0);
    stmt.run(values);

    const id = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
    saveDatabase();
    res.json({ id, success: true });
  } catch (err) {
    console.error('Error saving snapshot:', err);
    res.status(500).json({ error: err.message });
  }
});

function rowsFromExec(result) {
  if (result.length === 0) return [];
  const columns = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

app.get('/api/operations', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const result = db.exec(`SELECT * FROM operations ORDER BY timestamp DESC LIMIT ${limit}`);
    res.json(rowsFromExec(result));
  } catch (err) {
    console.error('Error fetching operations:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/snapshots/:operationId', (req, res) => {
  try {
    const { operationId } = req.params;
    const stmt = db.prepare(`SELECT * FROM snapshots WHERE operation_id = ? ORDER BY timestamp ASC`);
    stmt.bind([operationId]);
    const rows = [];
    while (stmt.step()) { rows.push(stmt.getAsObject()); }
    stmt.free();
    res.json(rows);
  } catch (err) {
    console.error('Error fetching snapshots:', err);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/operations/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.run('DELETE FROM snapshots WHERE operation_id = ?', [id]);
    db.run('DELETE FROM operations WHERE id = ?', [id]);
    saveDatabase();
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting operation:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stats', (req, res) => {
  try {
    const result = db.exec(`
      SELECT
        COUNT(*) as total_operations,
        AVG(efficiency) as avg_efficiency,
        AVG(loss_rate) as avg_loss_rate,
        AVG(fan_speed) as avg_fan_speed,
        AVG(feed_rate) as avg_feed_rate,
        AVG(winnowing_rate) as avg_winnowing_rate,
        AVG(theoretical_loss_rate) as avg_theoretical_loss_rate,
        AVG(effective_wind_speed) as avg_effective_wind_speed
      FROM operations
    `);
    res.json(rowsFromExec(result)[0] || {});
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/tools', (req, res) => {
  try {
    const category = req.query.category;
    let result;
    if (category) {
      result = db.exec(`SELECT * FROM ancient_tools WHERE category = '${category}' ORDER BY era ASC`);
    } else {
      result = db.exec('SELECT * FROM ancient_tools ORDER BY era ASC');
    }
    res.json(rowsFromExec(result));
  } catch (err) {
    console.error('Error fetching tools:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/tools/:id', (req, res) => {
  try {
    const result = db.exec(`SELECT * FROM ancient_tools WHERE id = ${req.params.id}`);
    res.json(rowsFromExec(result)[0] || null);
  } catch (err) {
    console.error('Error fetching tool:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analysis/efficiency', (req, res) => {
  try {
    const byFanSpeed = db.exec(`
      SELECT
        ROUND(fan_speed / 10) * 10 as speed_bucket,
        COUNT(*) as count,
        AVG(efficiency) as avg_efficiency,
        AVG(loss_rate) as avg_loss_rate,
        AVG(winnowing_rate) as avg_winnowing_rate,
        AVG(theoretical_loss_rate) as avg_theoretical_loss_rate
      FROM operations
      GROUP BY ROUND(fan_speed / 10)
      ORDER BY speed_bucket ASC
    `);

    const byFeedRate = db.exec(`
      SELECT
        feed_rate,
        COUNT(*) as count,
        AVG(efficiency) as avg_efficiency,
        AVG(loss_rate) as avg_loss_rate,
        AVG(blockage_level) as avg_blockage
      FROM operations
      GROUP BY feed_rate
      ORDER BY feed_rate ASC
    `);

    const overall = db.exec(`
      SELECT
        COUNT(*) as total_runs,
        AVG(efficiency) as overall_efficiency,
        AVG(loss_rate) as overall_loss,
        MAX(efficiency) as best_efficiency,
        MIN(loss_rate) as min_loss,
        AVG(CASE WHEN efficiency > 60 THEN 1 ELSE 0 END) * 100 as success_rate
      FROM operations
      WHERE total_grains > 0
    `);

    res.json({
      byFanSpeed: rowsFromExec(byFanSpeed),
      byFeedRate: rowsFromExec(byFeedRate),
      overall: rowsFromExec(overall)[0] || {}
    });
  } catch (err) {
    console.error('Error in efficiency analysis:', err);
    res.status(500).json({ error: err.message });
  }
});

initSqlJs().then(SQL => {
  loadDatabase(SQL);
  app.listen(PORT, () => {
    console.log(`🏺 古代木风扇车模拟器服务器运行在 http://localhost:${PORT}`);
    console.log(`📦 数据库文件: ${DB_FILE}`);
  });
}).catch(err => {
  console.error('数据库初始化失败:', err);
});
