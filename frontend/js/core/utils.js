function escHtml(str) {
  if (typeof str !== 'string') str = String(str ?? '');
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function itemSummary(content) {
  if (!content) return '';
  if (typeof content === 'string') return content.slice(0, 60);
  return (content.text || content.prompt || content.instruction || content.question || JSON.stringify(content)).slice(0, 60);
}

function getReviewLevelLabel(level) {
  const labels = {
    first_review: '初审',
    second_review: '复审',
    final_review: '终审'
  };
  return labels[level] || level || '初审';
}

function getReviewModeLabel(mode) {
  return REVIEW_MODE_LABELS[mode] || '快速审核';
}
