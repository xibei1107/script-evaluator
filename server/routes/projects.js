const express = require('express');
const router = express.Router({ mergeParams: true });
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db/connection');
const upload = require('../middleware/upload');
const path = require('path');
const { config } = require('../config');
const { parseFile } = require('../services/fileParser');

// List all projects
router.get('/', (req, res, next) => {
  try {
    const db = getDB();
    const projects = db.prepare(`
      SELECT p.*, er.overall_score, er.conclusion
      FROM projects p
      LEFT JOIN evaluation_reports er ON er.project_id = p.id
      ORDER BY p.created_at DESC
    `).all();
    res.json({ projects });
  } catch (err) { next(err); }
});

// Create project with file upload
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    const db = getDB();
    const id = uuidv4();
    let scriptContent = '';
    let scriptFilename = '';

    if (req.file) {
      // Fix multer Latin-1 encoding for Chinese filenames
      scriptFilename = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
      scriptContent = await parseFile(req.file.path, scriptFilename);
    } else if (req.body.content) {
      scriptContent = req.body.content;
    }

    const wordCount = scriptContent.length;

    // Auto-detect title
    let title = req.body.title || '';
    if (!title && scriptFilename) {
      title = path.parse(scriptFilename).name;
    }
    if (!title) {
      title = extractTitle(scriptContent);
    }

    // Auto-detect genre
    const genre = detectGenre(scriptContent);

    // Detect script type
    const scriptType = detectScriptType(scriptContent);

    db.prepare(`
      INSERT INTO projects (id, title, genre, script_type, script_content, script_filename, word_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, genre, scriptType, scriptContent, scriptFilename, wordCount);

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    res.status(201).json({ project });
  } catch (err) { next(err); }
});

// Get single project
router.get('/:id', (req, res, next) => {
  try {
    const db = getDB();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: '项目不存在' });
    res.json({ project });
  } catch (err) { next(err); }
});

// Delete project
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDB();
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    db.prepare('DELETE FROM evaluation_reports WHERE project_id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

// Update project content (re-parse)
router.put('/:id', async (req, res, next) => {
  try {
    const db = getDB();
    const scriptContent = req.body.content || '';
    const scriptType = detectScriptType(scriptContent);
    db.prepare(`
      UPDATE projects SET script_content = ?, script_type = ?, word_count = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(scriptContent, scriptType, scriptContent.length, req.params.id);

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    res.json({ project });
  } catch (err) { next(err); }
});

// Extract first meaningful line as title
function extractTitle(text) {
  if (!text) return '未命名剧本';
  // Try markdown heading first
  const hMatch = text.match(/^#+\s*(.+)$/m);
  if (hMatch) return hMatch[1].trim().substring(0, 80);
  // Then try first non-empty line
  const firstLine = text.split('\n').find(l => l.trim().length > 0);
  if (firstLine) {
    const cleaned = firstLine.replace(/^[\s#*\-–—]+/, '').trim();
    if (cleaned.length >= 2) return cleaned.substring(0, 80);
  }
  return '未命名剧本';
}

// Auto-detect story genres (composite: returns multiple matching labels)
function detectGenre(text) {
  if (!text) return '';
  const content = text.substring(0, 3000);

  const genrePatterns = [
    { genre: '民国', keywords: ['民国', '军阀', '租界', '姨太太', '少帅', '司令', '大帅', '洋行', '百乐门', '上海滩', '旗袍', '黄包车'] },
    { genre: '古装', keywords: ['王爷', '王妃', '太子', '公主', '皇帝', '皇后', '丞相', '将军', '江湖', '武林', '仙侠', '修仙', '凡人', '灵根', '宗门', '师门', '宫斗', '后宫', '嫡女', '庶女', '架空', '朝代'] },
    { genre: '都市', keywords: ['总裁', '豪门', '都市', '公司', 'CEO', '办公室', '职场', '集团', '上市', '董事'] },
    { genre: '爱情', keywords: ['爱情', '恋人', '恋爱', '相爱', '喜欢', '心动', '告白', '求婚', '结婚', '婚礼', '新郎', '新娘', '深情', '爱', '情'] },
    { genre: '甜宠', keywords: ['甜宠', '宠妻', '宠溺', '独宠', '爆宠', '娇妻', '蜜恋', '甜妻', '撒娇', '宠爱'] },
    { genre: '重生穿越', keywords: ['重生', '穿越', '穿越到', '回到过去', '前世', '转世', '投胎', '醒来发现'] },
    { genre: '悬疑', keywords: ['悬疑', '凶杀', '命案', '侦探', '推理', '密室', '失踪', '刑警', '破案', '真相', '谜团', '阴谋'] },
    { genre: '科幻', keywords: ['科幻', 'AI', '人工智能', '太空', '星球', '外星', '机甲', '末世', '末日', '丧尸', '机器人'] },
    { genre: '奇幻', keywords: ['魔法', '异能', '吸血鬼', '狼人', '精灵', '魔兽', '异世界', '异界', '法术'] },
    { genre: '乡村', keywords: ['乡村', '农村', '田园', '种田', '农家', '土地', '农庄', '山村'] },
    { genre: '校园', keywords: ['校园', '学校', '班长', '学霸', '学渣', '校花', '校草', '老师', '学生', '教室'] },
    { genre: '复仇', keywords: ['复仇', '报仇', '血债', '灭门', '血海深仇', '讨回公道'] },
    { genre: '逆袭', keywords: ['逆袭', '翻身', '崛起', '逆天', '逆风翻盘', '咸鱼翻身', '废柴逆袭'] },
    { genre: '霸总', keywords: ['霸总', '霸道总裁', '冷面总裁', '冰山', '偏执', '占有欲'] },
    { genre: '战神', keywords: ['战神', '兵王', '退伍', '特种兵', '雇佣兵', '归来'] },
    { genre: '医疗', keywords: ['医生', '医院', '手术', '护士', '患者', '救治', '神医'] },
    { genre: '商战', keywords: ['商战', '收购', '竞标', '股市', '商业', '商场', '垄断'] },
  ];

  const matched = [];
  for (const pattern of genrePatterns) {
    let score = 0;
    for (const kw of pattern.keywords) {
      if (content.includes(kw)) score++;
    }
    if (score >= 2) matched.push(pattern.genre);
  }

  return matched.join(' ');
}

// Auto-detect script type
function detectScriptType(text) {
  const wordCount = text.length;
  const hasDialogues = /[「『""].*?[」』""]/.test(text);
  const hasSceneHeaders = /第[一二三四五六七八九十\d]+[场幕集]/.test(text);

  let score = 0;
  if (wordCount < 3000) score++;
  if (!hasDialogues) score++;
  if (!hasSceneHeaders) score++;

  return score >= 2 ? 'outline' : 'fullscript';
}

module.exports = router;
