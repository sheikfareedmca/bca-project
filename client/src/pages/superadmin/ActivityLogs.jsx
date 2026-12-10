import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { TableSkeleton } from '../../components/Loader.jsx';
import { superAdminService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDateTime } from '../../utils/format';

const roles = ['', 'user', 'admin', 'superadmin'];

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ q: '', role: '', action: '' });

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 20 };
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    superAdminService
      .activityLogs(params)
      .then(({ data }) => {
        setLogs(data.logs || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Activity logs</h2>
          <p className="dash-sub">{total} recorded actions · logins, approvals, fleet changes and settings updates</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <input className="form-control form-control-sm" placeholder="Search action or person" style={{ width: 210 }} value={filters.q} onChange={(event) => { setFilters({ ...filters, q: event.target.value }); setPage(1); }} />
          <select className="form-select form-select-sm" style={{ width: 150 }} value={filters.role} onChange={(event) => { setFilters({ ...filters, role: event.target.value }); setPage(1); }}>
            {roles.map((role) => (
              <option key={role || 'all'} value={role}>
                {role ? role : 'All roles'}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-sm btn-outline-ink" onClick={load}>
            <i className="bi bi-arrow-clockwise" /> Refresh
          </button>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={10} />
        ) : logs.length ? (
          <>
            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Actor</th>
                    <th>Role</th>
                    <th>Action</th>
                    <th>Description</th>
                    <th>Entity</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td className="small text-muted" style={{ whiteSpace: 'nowrap' }}>
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="small">{log.actorName}</td>
                      <td>
                        <span className={`badge-soft ${log.role === 'superadmin' ? 'primary' : log.role === 'admin' ? 'info' : 'secondary'}`}>{log.role}</span>
                      </td>
                      <td className="small fw-semibold">{log.action}</td>
                      <td className="small text-muted">{log.description}</td>
                      <td className="small text-muted">{log.entity || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-3">
              <Pagination page={page} pages={pages} onChange={setPage} />
            </div>
          </>
        ) : (
          <EmptyState icon="bi-clock-history" title="No activity recorded" message="Actions by admins and super admins will be logged here." />
        )}
      </div>
    </div>
  );
}
