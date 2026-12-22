import Icon from './Icon';

export default function Pagination({ pagination, onPage }) {
  const { page, pages, total } = pagination;
  if (!total) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <div className="pager">
      <span className="small muted">{total} result{total === 1 ? '' : 's'} · page {page} of {pages}</span>
      <div className="pager-btns">
        <button className="icon-btn sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><Icon name="left" size={15} /></button>
        {nums.map((n, i) => (
          <span key={n} style={{ display: 'contents' }}>
            {i > 0 && n - nums[i - 1] > 1 && <span className="muted">…</span>}
            <button className={`pg ${n === page ? 'on' : ''}`} onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined}>{n}</button>
          </span>
        ))}
        <button className="icon-btn sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><Icon name="right" size={15} /></button>
      </div>
    </div>
  );
}
