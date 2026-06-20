import React, { useEffect, useMemo, useState } from "react";
import { Bookmark, ChevronDown, Eye, Grid3X3, List } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import MainLayout from "../components/MainLayout.jsx";
import SiteHeader from "../components/SiteHeader.jsx";
import api, { isOk } from "../api/client.js";
import { getLatestChapterTitle } from "../utils/chapter.js";

const PLACEHOLDER_COVER = "/logo-gao-20260611.png";
const PAGE_SIZE = 35;

const SORT_OPTIONS = [
  { key: "createdDesc", label: "Ngày đăng giảm dần" },
  { key: "createdAsc", label: "Ngày đăng tăng dần" },
  { key: "updatedDesc", label: "Ngày cập nhật giảm dần" },
  { key: "updatedAsc", label: "Ngày cập nhật tăng dần" },
  { key: "viewsDesc", label: "Lượt xem giảm dần" },
  { key: "viewsAsc", label: "Lượt xem tăng dần" },
];

const RANK_OPTIONS = [
  { key: "all", label: "Tất cả" },
  { key: "topDay", label: "Top ngày" },
  { key: "topWeek", label: "Top tuần" },
  { key: "topMonth", label: "Top tháng" },
  { key: "favorite", label: "Yêu thích" },
  { key: "latestUpdate", label: "Mới cập nhật" },
  { key: "newStory", label: "Truyện mới" },
  { key: "fullStory", label: "Truyện full" },
  { key: "random", label: "Truyện ngẫu nhiên" },
];

function getMangaCategories(manga) {
  if (Array.isArray(manga.categories)) return manga.categories;
  if (Array.isArray(manga.Categories)) return manga.Categories.map((category) => category.name);
  return [];
}

function getSortedChapters(manga) {
  const chapters = Array.isArray(manga.Chapters) ? manga.Chapters : [];
  return [...chapters].sort((a, b) => Number(b.chapter_number || 0) - Number(a.chapter_number || 0));
}

function getMangaCountry(manga) {
  return (
    manga.country ||
    manga.origin_country ||
    manga.nation ||
    manga.region ||
    manga.Country?.name ||
    manga.country_name ||
    ""
  );
}

function enrichManga(manga, index) {
  const chapters = getSortedChapters(manga);
  const views = Number(manga.view_count || manga.views || 0);

  return {
    ...manga,
    id: manga.id || index + 1,
    title: manga.title || "Truyện chưa đặt tên",
    author: manga.author || "Đang cập nhật",
    status: manga.status || "ongoing",
    categories: getMangaCategories(manga),
    country: String(getMangaCountry(manga) || "").trim(),
    cover: manga.cover_image || manga.coverImage || PLACEHOLDER_COVER,
    latestChapter: getLatestChapterTitle({ Chapters: chapters }),
    views,
    followers: Number(manga.followers || manga.followers_count || 0),
    createdAt: manga.created_at || manga.createdAt || "",
    updatedAt: manga.updated_at || manga.updatedAt || "",
  };
}

function shuffleItems(items) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function CategoryCard({ manga, onOpen }) {
  return (
    <article
      className="category-card category-card-centered"
      onClick={() => onOpen?.(manga)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen?.(manga);
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="category-cover">
        <img src={manga.cover} alt={manga.title} />
        <div className="category-cover-meta">
          <span>
            <Eye size={14} />
            {new Intl.NumberFormat("vi-VN").format(manga.views || 0)}
          </span>
          <span>
            <Bookmark size={14} />
            {new Intl.NumberFormat("vi-VN").format(manga.followers || 0)}
          </span>
        </div>
      </div>
      <h3>{manga.title}</h3>
      <p className="category-card-chapter">{manga.latestChapter}</p>
    </article>
  );
}

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="category-pagination">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} type="button">
        Trước
      </button>
      <div>
        {pages.map((item) => (
          <button
            className={item === page ? "active" : ""}
            key={item}
            onClick={() => onChange(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)} type="button">
        Sau
      </button>
    </div>
  );
}

export default function Categories({
  user,
  theme,
  variant = "categories",
  onGoHome,
  onGoAuth,
  onGoAdmin,
  onGoMangaList,
  onGoCategories,
  onGoReadingHistory,
  onGoFollowing,
  onGoDetail,
  onSearchSubmit,
  onLogout,
  onToggleTheme,
}) {
  const [searchParams] = useSearchParams();
  const requestedCategory = searchParams.get("category") || "Tất cả";
  const requestedRank = searchParams.get("rank") || "all";
  const requestedStatus = searchParams.get("status") || "all";
  const requestedSort = searchParams.get("sort") || "updatedDesc";
  const requestedCountry = searchParams.get("country") || "Tất cả";

  const [mangas, setMangas] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(requestedStatus);
  const [activeCategory, setActiveCategory] = useState(requestedCategory);
  const [countryFilter, setCountryFilter] = useState(requestedCountry);
  const [rankFilter, setRankFilter] = useState(requestedRank);
  const [activeSort, setActiveSort] = useState(requestedSort);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isListPage = variant === "list";
  const activeHeaderPage = isListPage ? "mangas" : "categories";
  const breadcrumbLabel = isListPage ? "Truyện" : "Thể loại";
  const pageTitle = isListPage ? "Danh sách truyện" : "Tất cả thể loại truyện";

  useEffect(() => {
    async function loadPageData() {
      setLoading(true);
      setError("");

      try {
        const [mangaResponse, categoryResponse] = await Promise.all([
          api.get("/mangas"),
          api.get("/categories"),
        ]);

        if (!isOk(mangaResponse)) throw new Error("Không tải được danh sách truyện.");
        if (!isOk(categoryResponse)) throw new Error("Không tải được danh sách thể loại.");

        setMangas(Array.isArray(mangaResponse.data) ? mangaResponse.data : []);
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
      } catch (loadError) {
        setMangas([]);
        setCategories([]);
        setError(loadError.message || "Không tải được dữ liệu từ server.");
      } finally {
        setLoading(false);
      }
    }

    loadPageData();
  }, []);

  const novels = useMemo(() => mangas.map((manga, index) => enrichManga(manga, index)), [mangas]);

  const categoryNames = useMemo(() => {
    const backendNames = categories.map((category) => String(category.name || "").trim()).filter(Boolean);
    return ["Tất cả", ...new Set(backendNames)];
  }, [categories]);

  const countryNames = useMemo(() => {
    const names = novels.map((novel) => String(novel.country || "").trim()).filter(Boolean);
    return ["Tất cả", ...new Set(names)];
  }, [novels]);

  useEffect(() => {
    setActiveCategory(categoryNames.includes(requestedCategory) ? requestedCategory : "Tất cả");
    setStatusFilter(["all", "ongoing", "completed"].includes(requestedStatus) ? requestedStatus : "all");
    setRankFilter(RANK_OPTIONS.some((option) => option.key === requestedRank) ? requestedRank : "all");
    setActiveSort(SORT_OPTIONS.some((option) => option.key === requestedSort) ? requestedSort : "updatedDesc");
    setCountryFilter(countryNames.includes(requestedCountry) ? requestedCountry : "Tất cả");
  }, [categoryNames, countryNames, requestedCategory, requestedCountry, requestedRank, requestedSort, requestedStatus]);

  const filteredNovels = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const getTime = (value) => {
      const time = value ? new Date(value).getTime() : 0;
      return Number.isFinite(time) ? time : 0;
    };

    let filtered = novels.filter((novel) => {
      const matchSearch =
        !keyword ||
        novel.title.toLowerCase().includes(keyword) ||
        novel.author.toLowerCase().includes(keyword) ||
        novel.categories.some((category) => category.toLowerCase().includes(keyword));

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "completed" && novel.status === "completed") ||
        (statusFilter === "ongoing" && novel.status === "ongoing");

      const matchCategory = activeCategory === "Tất cả" || novel.categories.includes(activeCategory);
      const matchCountry = countryFilter === "Tất cả" || String(novel.country || "").trim() === countryFilter;

      return matchSearch && matchStatus && matchCategory && matchCountry;
    });

    if (rankFilter === "fullStory") {
      filtered = filtered.filter((novel) => novel.status === "completed");
    }

    if (rankFilter === "favorite") return [...filtered].sort((a, b) => b.followers - a.followers);
    if (rankFilter === "latestUpdate") return [...filtered].sort((a, b) => getTime(b.updatedAt) - getTime(a.updatedAt));
    if (rankFilter === "newStory") return [...filtered].sort((a, b) => getTime(b.createdAt) - getTime(a.createdAt));
    if (rankFilter === "topDay" || rankFilter === "topWeek" || rankFilter === "topMonth") {
      return [...filtered].sort((a, b) => b.views - a.views);
    }
    if (rankFilter === "random") return shuffleItems(filtered);

    if (activeSort === "createdDesc") return [...filtered].sort((a, b) => getTime(b.createdAt) - getTime(a.createdAt));
    if (activeSort === "createdAsc") return [...filtered].sort((a, b) => getTime(a.createdAt) - getTime(b.createdAt));
    if (activeSort === "updatedAsc") return [...filtered].sort((a, b) => getTime(a.updatedAt) - getTime(b.updatedAt));
    if (activeSort === "viewsDesc") return [...filtered].sort((a, b) => b.views - a.views);
    if (activeSort === "viewsAsc") return [...filtered].sort((a, b) => a.views - b.views);
    return [...filtered].sort((a, b) => getTime(b.updatedAt) - getTime(a.updatedAt));
  }, [activeCategory, activeSort, countryFilter, novels, rankFilter, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, activeSort, countryFilter, rankFilter, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredNovels.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedNovels = filteredNovels.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <MainLayout className="category-page">
      <SiteHeader
        activePage={activeHeaderPage}
        user={user}
        theme={theme}
        onGoHome={onGoHome}
        onGoAuth={onGoAuth}
        onGoAdmin={onGoAdmin}
        onGoMangaList={onGoMangaList}
        onGoCategories={onGoCategories}
        onGoReadingHistory={onGoReadingHistory}
        onGoFollowing={onGoFollowing}
        onGoDetail={onGoDetail}
        onSearchSubmit={onSearchSubmit}
        onLogout={onLogout}
        onToggleTheme={onToggleTheme}
        search={search}
        setSearch={setSearch}
      />

      <main className="category-shell">
        <div className="breadcrumb">
          <button onClick={onGoHome} type="button">
            Trang chủ
          </button>
          <span>›</span>
          <strong>{breadcrumbLabel}</strong>
        </div>

        <div className="category-layout category-layout-with-sidebar">
          <aside className="category-filter-sidebar">
            <div className="category-filter-panel">
              <div className="category-filter-title">
                <List size={18} />
                <h2>Bộ lọc truyện</h2>
              </div>

              <div className="category-filter-group">
                <label className="category-filter-label" htmlFor="category-filter-category">
                  Thể loại truyện
                </label>
                <div className="category-select-wrap">
                  <select
                    id="category-filter-category"
                    className="category-filter-select"
                    value={activeCategory}
                    onChange={(event) => setActiveCategory(event.target.value)}
                  >
                    {categoryNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className="category-filter-group">
                <label className="category-filter-label" htmlFor="category-filter-status">
                  Tình trạng
                </label>
                <div className="category-select-wrap">
                  <select
                    id="category-filter-status"
                    className="category-filter-select"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                  >
                    <option value="all">Tất cả</option>
                    <option value="ongoing">Đang cập nhật</option>
                    <option value="completed">Hoàn thành</option>
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className="category-filter-group">
                <label className="category-filter-label" htmlFor="category-filter-country">
                  Quốc gia
                </label>
                <div className="category-select-wrap">
                  <select
                    id="category-filter-country"
                    className="category-filter-select"
                    value={countryFilter}
                    onChange={(event) => setCountryFilter(event.target.value)}
                  >
                    {countryNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className="category-filter-group">
                <label className="category-filter-label" htmlFor="category-filter-rank">
                  Xếp hạng
                </label>
                <div className="category-select-wrap">
                  <select
                    id="category-filter-rank"
                    className="category-filter-select"
                    value={rankFilter}
                    onChange={(event) => setRankFilter(event.target.value)}
                  >
                    {RANK_OPTIONS.map(({ key, label }) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>

              <div className="category-filter-group">
                <label className="category-filter-label" htmlFor="category-filter-sort">
                  Sắp xếp
                </label>
                <div className="category-select-wrap">
                  <select
                    id="category-filter-sort"
                    className="category-filter-select"
                    value={activeSort}
                    onChange={(event) => setActiveSort(event.target.value)}
                  >
                    {SORT_OPTIONS.map(({ key, label }) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>
          </aside>

          <section className="category-content">
            <div className="category-title-row">
              <Grid3X3 size={26} />
              <h1>{pageTitle}</h1>
            </div>

            {loading ? (
              <div className="empty-state">Đang tải danh sách truyện...</div>
            ) : error ? (
              <div className="empty-state">{error}</div>
            ) : paginatedNovels.length ? (
              <>
                <div className="category-grid">
                  {paginatedNovels.map((manga) => (
                    <CategoryCard key={manga.id} manga={manga} onOpen={onGoDetail} />
                  ))}
                </div>
                <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
              </>
            ) : (
              <div className="empty-state">Không có dữ liệu.</div>
            )}
          </section>
        </div>
      </main>
    </MainLayout>
  );
}
