const fs = require('fs');
const path = require('path');
const os = require('os');

// Bundled rules (read-only in packaged app)
const BUNDLED_DIR = path.join(__dirname, '..', '..', 'prompts');

// User-writable rules directory — survives app updates
const USER_RULES_DIR = path.join(os.homedir(), '.script-evaluator', 'prompts');

// In-memory rule cache
let rulesCache = {
  policy: '',
  platform: '',
  market: '',
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Copy a single default rule to user dir if missing
function seedUserRule(filename) {
  const userPath = path.join(USER_RULES_DIR, filename);
  if (!fs.existsSync(userPath)) {
    const bundledPath = path.join(BUNDLED_DIR, filename);
    if (fs.existsSync(bundledPath)) {
      fs.copyFileSync(bundledPath, userPath);
    }
  }
}

// Ensure user rules exist — seed from bundled if missing
function ensureUserRules() {
  ensureDir(USER_RULES_DIR);
  const files = ['rules-policy.md', 'rules-platform.md', 'rules-market.md'];
  for (const f of files) {
    seedUserRule(f);
  }
}

// Load all rules from markdown files into memory
// User dir takes priority; falls back to bundled
function loadRules() {
  ensureDir(BUNDLED_DIR);
  ensureUserRules();

  const files = {
    policy: 'rules-policy.md',
    platform: 'rules-platform.md',
    market: 'rules-market.md',
  };

  for (const [key, filename] of Object.entries(files)) {
    const userPath = path.join(USER_RULES_DIR, filename);
    const bundledPath = path.join(BUNDLED_DIR, filename);

    if (fs.existsSync(userPath)) {
      rulesCache[key] = fs.readFileSync(userPath, 'utf-8');
    } else if (fs.existsSync(bundledPath)) {
      rulesCache[key] = fs.readFileSync(bundledPath, 'utf-8');
    }
  }

  return rulesCache;
}

// Reload rules (called after file changes)
function reloadRules() {
  rulesCache = { policy: '', platform: '', market: '' };
  return loadRules();
}

// Initialize on first import
ensureDir(BUNDLED_DIR);
ensureUserRules();
try { loadRules(); } catch (e) { /* ignore */ }

module.exports = { loadRules, reloadRules, USER_RULES_DIR, BUNDLED_DIR };
