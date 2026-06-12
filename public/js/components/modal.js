// Modal component
function showModal(title, content, actions = []) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  const modal = document.createElement('div');
  modal.className = 'modal';

  modal.innerHTML = `
    <h3>${title}</h3>
    <div class="modal-body">${content}</div>
    <div class="modal-actions"></div>
  `;

  const actionsContainer = modal.querySelector('.modal-actions');
  for (const action of actions) {
    const btn = document.createElement('button');
    btn.className = `btn ${action.cls || 'btn-outline'}`;
    btn.textContent = action.label;
    btn.onclick = () => {
      if (action.onClick) action.onClick();
      overlay.remove();
    };
    actionsContainer.appendChild(btn);
  }

  overlay.appendChild(modal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
  document.body.appendChild(overlay);
}
