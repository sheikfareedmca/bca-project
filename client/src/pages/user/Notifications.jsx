import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import EmptyState from '../../components/EmptyState.jsx';
import { Spinner } from '../../components/Loader.jsx';
import { notificationService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { formatDateTime } from '../../utils/format';

const iconFor = (type) =>
  ({
    booking: 'bi-calendar-check',
    prebooking: 'bi-bookmark-star',
    payment: 'bi-credit-card',
    account: 'bi-person-badge',
    system: 'bi-bell',
  }[type] || 'bi-bell');

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    notificationService
      .mine()
      .then(({ data }) => {
        setNotifications(data.notifications || []);
        setUnread(data.unread || 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (notice) => {
    if (notice.isRead) return;
    try {
      await notificationService.markRead(notice._id);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const markAll = async () => {
    try {
      await notificationService.markAllRead();
      toast.success('All notifications marked as read.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (notice) => {
    try {
      await notificationService.remove(notice._id);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <Spinner label="Loading notifications" />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="dash-title">Notifications</h2>
          <p className="dash-sub">
            {unread ? `${unread} unread update${unread > 1 ? 's' : ''}` : 'You are all caught up.'}
          </p>
        </div>
        {unread ? (
          <button type="button" className="btn btn-sm btn-outline-ink" onClick={markAll}>
            <i className="bi bi-check2-all" /> Mark all as read
          </button>
        ) : null}
      </div>

      <div className="panel">
        {notifications.length ? (
          <div className="panel-body py-2">
            {notifications.map((notice) => (
              <div className={`notice-item ${notice.isRead ? '' : 'unread'}`} key={notice._id}>
                <div className="notice-icon">
                  <i className={`bi ${iconFor(notice.type)}`} />
                </div>
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between gap-2 flex-wrap">
                    <h6>{notice.title}</h6>
                    <span className="notice-time">{formatDateTime(notice.createdAt)}</span>
                  </div>
                  <p>{notice.message}</p>
                  <div className="d-flex gap-3 mt-2">
                    {notice.link ? (
                      <Link to={notice.link} className="small text-gold fw-semibold">
                        Open
                      </Link>
                    ) : null}
                    {!notice.isRead ? (
                      <button type="button" className="btn p-0 border-0 bg-transparent small text-muted" onClick={() => markRead(notice)}>
                        Mark as read
                      </button>
                    ) : null}
                    <button type="button" className="btn p-0 border-0 bg-transparent small text-muted" onClick={() => remove(notice)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="bi-bell-slash" title="No notifications" message="Booking approvals, payments and pre-booking updates will appear here." />
        )}
      </div>
    </div>
  );
}
