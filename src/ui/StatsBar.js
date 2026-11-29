// © 2026 김용현
export function renderStatsBar() {
  return `
    <div class="table-header">
      <p class="table-summary">
        전체 <strong id="totalCount" class="num">-</strong>문항 중
        <strong id="resultCount" class="num">0</strong>문항을 보고 있어요
      </p>
      <div id="pageSizeContainer"></div>
      <p class="tap-hint">문항을 누르면 문제를 볼 수 있어요</p>
    </div>
  `;
}

export function updateStats(stats) {
  document.getElementById('totalCount').textContent = stats.총문제수.toLocaleString();
}

export function updateResultCount(count) {
  document.getElementById('resultCount').textContent = count.toLocaleString();
}
