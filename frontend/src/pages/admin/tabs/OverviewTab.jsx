import React from 'react';
import { BarChart3, BookOpen, Layers, Users } from 'lucide-react';
import { Panel, SimpleList, StatCard, TopViewList } from '../components/index.js';

export default function OverviewTab({
  stats,
  viewSummary,
  viewStats,
  maxDailyViews,
  topViewedMangas,
  topViewedChapters,
  topGrowthMangas,
  dashboard,
  formatNumber,
  getRoleLabel,
}) {
  return (
    <section className="admin-section">
      <div className="admin-stat-grid">
        <StatCard icon={<BookOpen />} label="Tổng truyện" value={stats.totalMangas || 0} />
        <StatCard icon={<Layers />} label="Tổng chương" value={stats.totalChapters || 0} />
        <StatCard icon={<Users />} label="Người dùng" value={stats.totalUsers || 0} />
        <StatCard icon={<BarChart3 />} label="Bình luận" value={stats.totalComments || 0} />
      </div>

      <div className="admin-stat-grid admin-view-summary">
        <StatCard icon={<BarChart3 />} label="Tổng lượt xem" value={formatNumber(stats.totalSystemViews)} />
        <StatCard icon={<BookOpen />} label="View truyện" value={formatNumber(stats.totalMangaViews)} />
        <StatCard icon={<Layers />} label="View chapter" value={formatNumber(stats.totalChapterViews)} />
        <StatCard icon={<BarChart3 />} label="View hôm nay" value={formatNumber(viewSummary.today?.total)} />
      </div>

      <div className="admin-view-metrics">
        <div>
          <strong>{formatNumber(viewSummary.last7Days?.total)}</strong>
          <span>7 ngày gần nhất</span>
          <small>Truyện {formatNumber(viewSummary.last7Days?.manga)} / Chapter {formatNumber(viewSummary.last7Days?.chapter)}</small>
        </div>
        <div>
          <strong>{formatNumber(viewSummary.last30Days?.total)}</strong>
          <span>30 ngày gần nhất</span>
          <small>Truyện {formatNumber(viewSummary.last30Days?.manga)} / Chapter {formatNumber(viewSummary.last30Days?.chapter)}</small>
        </div>
        <div>
          <strong>{viewSummary.ratio?.manga || 0}% / {viewSummary.ratio?.chapter || 0}%</strong>
          <span>Tỷ lệ view truyện/chapter</span>
          <div className="admin-view-ratio">
            <span style={{ width: `${viewSummary.ratio?.manga || 0}%` }} />
          </div>
        </div>
      </div>

      <Panel title="Lượt xem 7 ngày gần nhất">
        <div className="admin-view-chart">
          {viewStats.map(item => {
            const height = Math.max(8, Math.round(((item.total || 0) / maxDailyViews) * 140));
            return (
              <div className="admin-view-day" key={item.date}>
                <div className="admin-view-bars" title={`${item.total || 0} lượt xem`}>
                  <span className="admin-view-count">{item.total || 0}</span>
                  <span className="admin-view-bar" style={{ height }} />
                </div>
                <strong>{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(new Date(item.date))}</strong>
                <small>Truyện {item.manga || 0} / Chương {item.chapter || 0}</small>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="admin-three-col">
        <Panel title="Top truyện nhiều view">
          <TopViewList
            items={topViewedMangas}
            emptyText="Chưa có lượt xem truyện."
            renderTitle={item => item.title}
            renderMeta={item => `${item.author || 'Chưa rõ tác giả'} - ${formatNumber(item.view_count)} lượt xem`}
          />
        </Panel>
        <Panel title="Top chapter nhiều view">
          <TopViewList
            items={topViewedChapters}
            emptyText="Chưa có lượt xem chapter."
            renderTitle={item => `${item.Manga?.title || 'Truyện'} - ${item.title || 'Chương'}`}
            renderMeta={item => `${item.title || 'Không tiêu đề'} - ${formatNumber(item.view_count)} lượt xem`}
          />
        </Panel>
        <Panel title="Tăng view nhanh 7 ngày">
          <TopViewList
            items={topGrowthMangas}
            emptyText="Chưa có dữ liệu tăng trưởng."
            renderTitle={item => item.title}
            renderMeta={item => `${formatNumber(item.recent_views)} view mới / tổng ${formatNumber(item.view_count)}`}
          />
        </Panel>
      </div>

      <div className="admin-two-col">
        <Panel title="Truyện mới">
          <SimpleList
            items={dashboard?.latestMangas || []}
            renderItem={item => (
              <>
                <strong>{item.title}</strong>
                <span>{item.author || 'Chưa rõ tác giả'} - {item.status === 'ongoing' ? 'Đang ra' : 'Hoàn thành'}</span>
              </>
            )}
          />
        </Panel>
        <Panel title="Người dùng mới">
          <SimpleList
            items={dashboard?.latestUsers || []}
            renderItem={item => (
              <>
                <strong>{item.username}</strong>
                <span>{item.email} - {getRoleLabel(item.role_id)}</span>
              </>
            )}
          />
        </Panel>
      </div>
    </section>
  );
}
