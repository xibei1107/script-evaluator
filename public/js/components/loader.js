// Loading overlay
function showLoader(text = '加载中...') {
  const el = document.getElementById('loader');
  if (el) {
    el.classList.remove('hidden');
    document.getElementById('loader-text').textContent = text;
  }
}

function hideLoader() {
  const el = document.getElementById('loader');
  if (el) el.classList.add('hidden');
}
