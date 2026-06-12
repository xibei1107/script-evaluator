const fs = require('fs');
const path = require('path');

async function parseFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  try {
    switch (ext) {
      case '.txt':
      case '.md':
        return fs.readFileSync(filePath, 'utf-8');

      case '.docx': {
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ path: filePath });
        return result.value;
      }

      case '.pdf': {
        const pdfParse = require('pdf-parse');
        const buffer = fs.readFileSync(filePath);
        const data = await pdfParse(buffer);
        return data.text;
      }

      default:
        throw new Error(`不支持的文件格式: ${ext}`);
    }
  } catch (err) {
    throw new Error(`文档解析失败: ${err.message}`);
  }
}

module.exports = { parseFile };
